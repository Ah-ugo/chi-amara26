import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import { animate } from 'framer-motion';
import { WEDDING } from './data.js';

const FONT = '"Cormorant Garamond", Georgia, serif';

/* ---------- procedural paper materials (no network, no stock art) ---------- */
function grainTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = 150 + Math.random() * 105; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4); return t;
}
function cardTex() {
  const w = 1536, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#fbf6ee'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 14000; i++) { x.fillStyle = `rgba(120,95,70,${Math.random() * 0.05})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  x.strokeStyle = '#b8895a'; x.lineWidth = 4; x.strokeRect(46, 46, w - 92, h - 92); x.lineWidth = 1.5; x.strokeRect(64, 64, w - 128, h - 128);
  x.textAlign = 'center'; x.fillStyle = '#3b3e44';
  x.font = `italic 400 46px ${FONT}`; x.fillText('together with their families', w / 2, 230);
  x.font = `italic 400 168px ${FONT}`; x.fillText('Chinedu', w / 2, 410);
  x.fillStyle = '#b8895a'; x.font = `italic 400 100px ${FONT}`; x.fillText('&', w / 2, 520);
  x.fillStyle = '#3b3e44'; x.font = `italic 400 168px ${FONT}`; x.fillText('Amarachi', w / 2, 690);
  x.font = `600 56px ${FONT}`; x.fillText(WEDDING.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), w / 2, 810);
  x.font = '500 30px Jost, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '12px'; x.fillStyle = '#b8895a'; x.fillText('CHI-AMARA26', w / 2, 905);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function sealTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(100, 90, 10, 128, 128, 128); g.addColorStop(0, '#dcb98a'); g.addColorStop(1, '#8a5d34'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#6e4724'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 98, 0, 7); x.stroke();
  x.fillStyle = '#6e4724'; x.textAlign = 'center'; x.font = `italic 600 92px ${FONT}`; x.fillText('C·A', 128, 156);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.center.set(0.5, 0.5); t.rotation = Math.PI; return t;
}
const ext = (s, depth) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 3, curveSegments: 6 });
const poly = (pts) => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath(); return s; };

function Scene({ go, onDone, reduce, mobile }) {
  const { viewport } = useThree();
  const W = mobile ? 2.6 : 3.4, H = mobile ? 1.75 : 2.3, CW = mobile ? 2.3 : 3.0, CH = mobile ? 1.55 : 2.0, CAM_Z = mobile ? 5.2 : 7;
  const grain = useMemo(grainTex, []), face = useMemo(cardTex, []), seal = useMemo(sealTex, []);
  const geo = useMemo(() => {
    const flapShape = poly([[-W / 2, 0], [W / 2, 0], [0, -H * 0.6]]);
    return { back: ext(poly([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]), 0.02),
      front: ext(poly([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [0, H * 0.04], [-W / 2, H / 2]]), 0.02),
      flap: ext(flapShape, 0.012), liner: new THREE.ShapeGeometry(flapShape) };
  }, []);
  const S = useRef({ k: 1, flap: 0, lift: 0, rise: 0, fly: 0, seal: 1 });
  const g = useRef(), flap = useRef(), card = useRef(), sealM = useRef();
  const sc = Math.min(1.25, viewport.width / (W * 1.25), viewport.height / (H * 2.3));

  useEffect(() => {
    if (!go) return; let dead = false; const q = reduce ? 0.05 : 1;
    const T = (a, b, d, e, k) => animate(a, b, { duration: d * q, ease: e, onUpdate: (v) => (S.current[k] = v) });
    (async () => {
      T(1, 0, 1.2, 'easeInOut', 'k');
      await T(1, 0, 0.5, 'easeIn', 'seal');
      await Promise.all([T(0, 1, 1.5, [0.5, 0, 0.2, 1], 'flap'), T(0, 1, 1.7, 'easeInOut', 'lift')]);
      await T(0, 1, 1.4, [0.45, 0, 0.2, 1], 'rise');
      await T(0, 1, 1.8, [0.6, 0, 0.25, 1], 'fly');
      if (!dead) onDone();
    })();
    return () => { dead = true; };
  }, [go]);

  useFrame((st) => {
    const s = S.current, t = st.clock.elapsedTime, k = s.k;
    const gs = sc * (1 - 0.2 * s.lift), gy = -1.0 * s.lift * sc;
    g.current.scale.setScalar(gs); g.current.position.set(0, gy + 0.25 * k + Math.sin(t * 0.8) * 0.05 * k, 0);
    g.current.rotation.set(0.16 * k + Math.sin(t * 0.6) * 0.03 * k, (Math.sin(t * 0.45) * 0.14 + st.pointer.x * 0.22) * k, 0);
    flap.current.rotation.x = -(Math.PI + 0.22) * s.flap;
    sealM.current.scale.setScalar(Math.max(0.001, s.seal));
    // card: slide up out of the pocket, then fly to the lens
    const d = (CW * gs * 1.06) / (0.6307 * viewport.aspect), zEnd = (CAM_Z - d) / gs, yEnd = -gy / gs, f = s.fly;
    card.current.position.set(0, 2.4 * s.rise * (1 - f * f) + yEnd * f * f, 0.03 + (zEnd - 0.03) * f);
    card.current.rotation.z = Math.sin(f * Math.PI) * 0.04;
  });

  const paper = { roughness: 0.88, sheen: 1, sheenRoughness: 0.5, sheenColor: '#fff0dd', bumpMap: grain, bumpScale: 0.6 };
  return (
    <>
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={5} position={[-4, 4, 5]} scale={[7, 4, 1]} color="#fff1e0" onUpdate={(l) => l.lookAt(0, 0, 0)} />
        <Lightformer form="rect" intensity={2.4} position={[6, 1, 3]} scale={[3, 6, 1]} color="#ffd2a8" onUpdate={(l) => l.lookAt(0, 0, 0)} />
        <Lightformer form="rect" intensity={1.2} position={[0, -5, 3]} scale={[8, 2, 1]} color="#b9c6ff" onUpdate={(l) => l.lookAt(0, 0, 0)} />
      </Environment>
      <directionalLight position={[-3.5, 4.5, 5]} intensity={2.4} color="#fff0de" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
      <ambientLight intensity={0.25} />
      <mesh position={[0, 0, -1.4]} receiveShadow><planeGeometry args={[40, 30]} /><shadowMaterial opacity={0.5} /></mesh>
      <Sparkles count={mobile ? 20 : 50} scale={[9, 6, 3]} size={2.2} speed={0.25} opacity={0.5} color="#f1c9a0" />

      <group ref={g}
        onClick={(e) => { e.stopPropagation(); go || S.current.k < 1 || window.dispatchEvent(new Event('inv-open')); }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
        <mesh geometry={geo.back} castShadow receiveShadow position={[0, 0, -0.01]}><meshPhysicalMaterial color="#c99a72" {...paper} /></mesh>
        <mesh ref={card} castShadow receiveShadow position={[0, 0, 0.03]}>
          <boxGeometry args={[CW, CH, 0.012]} />
          {[0, 1, 2, 3].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#f3ebdf" roughness={0.9} />)}
          <meshPhysicalMaterial attach="material-4" map={face} roughness={0.8} sheen={0.6} sheenColor="#fff" bumpMap={grain} bumpScale={0.25} />
          <meshStandardMaterial attach="material-5" color="#f3ebdf" roughness={0.9} />
        </mesh>
        <mesh geometry={geo.front} castShadow receiveShadow position={[0, 0, 0.05]}><meshPhysicalMaterial color="#ecd2b6" {...paper} /></mesh>
        <group ref={flap} position={[0, H / 2, 0.078]}>
          <mesh geometry={geo.flap} castShadow receiveShadow><meshPhysicalMaterial color="#ecd2b6" {...paper} /></mesh>
          <mesh geometry={geo.liner} position={[0, 0, -0.008]} rotation={[0, Math.PI, 0]}><meshPhysicalMaterial color="#3b3e44" roughness={0.6} sheen={1} sheenColor="#8a8d94" bumpMap={grain} bumpScale={0.3} /></mesh>
          <mesh ref={sealM} position={[0, -H * 0.5, 0.045]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.27, 0.06, 48]} />
            <meshPhysicalMaterial attach="material-0" color="#8a5d34" roughness={0.35} clearcoat={1} clearcoatRoughness={0.25} />
            <meshPhysicalMaterial attach="material-1" map={seal} roughness={0.35} clearcoat={1} clearcoatRoughness={0.2} />
            <meshPhysicalMaterial attach="material-2" color="#8a5d34" roughness={0.4} />
          </mesh>
        </group>
      </group>
    </>
  );
}

function Loader() {
  const reduce = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  return (
    <div className="loader">
      <div className="loader-ring" style={{ animation: reduce ? 'none' : 'spin 1.1s linear infinite' }} />
      <div className="loader-mark">CA</div>
    </div>
  );
}

export default function Invitation({ onOpened, onStartMusic, done }) {
  const [ready, setReady] = useState(false), [go, setGo] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const reduce = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const mobile = useMemo(() => matchMedia('(max-width: 640px)').matches, []);
  const CAM_Z = mobile ? 5.2 : 7;
  const webgl = useMemo(() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }, []);
  useEffect(() => {
    const t1 = setTimeout(() => setReady(true), 700);
    document.fonts.load(`italic 80px ${FONT}`).then(() => { clearTimeout(t1); setReady(true); });
    return () => clearTimeout(t1);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setShowLoader(false), 1500);
    return () => clearTimeout(t);
  }, [ready]);
  const open = () => { if (go) return; setGo(true); onStartMusic?.(); if (!webgl) onOpened(); };
  useEffect(() => { window.addEventListener('inv-open', open); return () => window.removeEventListener('inv-open', open); });
  return (
    <div className={`inv ${done ? 'done' : ''}`}>
      {showLoader && <Loader />}
      {!showLoader && ready && webgl && (
        <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 0.2, CAM_Z], fov: 35 }} gl={{ antialias: true, alpha: true }} aria-hidden>
          <Scene go={go} onDone={onOpened} reduce={reduce} mobile={mobile} />
        </Canvas>
      )}
      {ready && !webgl && <div className="inv-load"><span>Chinedu &amp; Amarachi<br />26 December 2026</span></div>}
      {ready && !go && <div className="inv-ui"><p>You are invited</p><button className="btn" onClick={open}>Open the invitation</button></div>}
    </div>
  );
}
