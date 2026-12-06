import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import { animate } from 'framer-motion';
import { WEDDING } from './data.js';

const FONT = '"Cormorant Garamond", Georgia, serif';
const W = 3.4, H = 2.3, CW = 3.0, CH = 2.0, CAM_Z = 7;

/* ---------- procedural paper materials (no network, no stock art) ---------- */
function grainTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 150 + Math.random() * 105;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 4);
  return t;
}

function makeNoisePattern() {
  const p = document.createElement('canvas'); p.width = p.height = 96;
  const px = p.getContext('2d'), pd = px.createImageData(96, 96);
  for (let i = 0; i < pd.data.length; i += 4) {
    if (Math.random() < 0.28) {
      pd.data[i] = 120; pd.data[i + 1] = 95; pd.data[i + 2] = 70;
      pd.data[i + 3] = Math.floor(Math.random() * 14);
    }
  }
  px.putImageData(pd, 0, 0);
  return p;
}

function drawCard(c, noiseCanvas) {
  const w = c.width, h = c.height, x = c.getContext('2d');
  x.fillStyle = '#fbf6ee';
  x.fillRect(0, 0, w, h);
  if (noiseCanvas) {
    const pat = x.createPattern(noiseCanvas, 'repeat');
    if (pat) { x.fillStyle = pat; x.fillRect(0, 0, w, h); }
  }
  x.strokeStyle = '#b8895a'; x.lineWidth = 4; x.strokeRect(46, 46, w - 92, h - 92);
  x.lineWidth = 1.5; x.strokeRect(64, 64, w - 128, h - 128);
  x.textAlign = 'center'; x.fillStyle = '#3b3e44';
  x.font = `italic 400 46px ${FONT}`; x.fillText('together with their families', w / 2, 230);
  x.font = `italic 400 168px ${FONT}`; x.fillText('Chinedu', w / 2, 410);
  x.fillStyle = '#b8895a'; x.font = `italic 400 100px ${FONT}`; x.fillText('&', w / 2, 520);
  x.fillStyle = '#3b3e44'; x.font = `italic 400 168px ${FONT}`; x.fillText('Amarachi', w / 2, 690);
  x.font = `600 56px ${FONT}`;
  x.fillText(WEDDING.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), w / 2, 810);
  x.font = '500 30px Jost, sans-serif';
  if ('letterSpacing' in x) x.letterSpacing = '12px';
  x.fillStyle = '#b8895a';
  x.fillText('CHI-AMARA26', w / 2, 905);
}

function drawSeal(c) {
  const x = c.getContext('2d');
  const g = x.createRadialGradient(100, 90, 10, 128, 128, 128);
  g.addColorStop(0, '#dcb98a'); g.addColorStop(1, '#8a5d34');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#6e4724'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 98, 0, 7); x.stroke();
  x.fillStyle = '#6e4724'; x.textAlign = 'center'; x.font = `italic 600 92px ${FONT}`; x.fillText('C·A', 128, 156);
}

const ext = (s, depth) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1, curveSegments: 4 });
const poly = (pts) => { const s = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath(); return s; };

function Scene({ go, fontsReady, onDone, onOpen, onFirstFrame, reduce, compact }) {
  const { viewport, size, camera } = useThree();
  const grain = useMemo(grainTex, []);
  const noise = useMemo(makeNoisePattern, []);
  const faceObj = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1536; c.height = 1024;
    drawCard(c, noise);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas: c, tex };
  }, [noise]);
  const sealObj = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    drawSeal(c);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.center.set(0.5, 0.5);
    tex.rotation = Math.PI;
    return { canvas: c, tex };
  }, []);

  const geo = useMemo(() => {
    const flapShape = poly([[-W / 2, 0], [W / 2, 0], [0, -H * 0.6]]);
    return {
      back: ext(poly([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]), 0.02),
      front: ext(poly([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [0, H * 0.04], [-W / 2, H / 2]]), 0.02),
      flap: ext(flapShape, 0.012),
      liner: new THREE.ShapeGeometry(flapShape),
    };
  }, []);

  const mats = useMemo(() => {
    const paper = { roughness: 0.88, sheen: 1, sheenRoughness: 0.5, sheenColor: '#fff0dd', bumpMap: grain, bumpScale: 0.6 };
    const edge = new THREE.MeshStandardMaterial({ color: '#f3ebdf', roughness: 0.9 });
    const cardFront = new THREE.MeshPhysicalMaterial({ map: faceObj.tex, roughness: 0.8, sheen: 0.6, sheenColor: '#fff', bumpMap: grain, bumpScale: 0.25 });
    const envelopeCream = new THREE.MeshPhysicalMaterial({ color: '#ecd2b6', ...paper });
    const envelopeBack = new THREE.MeshPhysicalMaterial({ color: '#c99a72', ...paper });
    const liner = new THREE.MeshPhysicalMaterial({ color: '#3b3e44', roughness: 0.6, sheen: 1, sheenColor: '#8a8d94', bumpMap: grain, bumpScale: 0.3 });
    const sealRim = new THREE.MeshPhysicalMaterial({ color: '#8a5d34', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.25 });
    const sealFace = new THREE.MeshPhysicalMaterial({ map: sealObj.tex, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2 });
    return {
      back: envelopeBack,
      frontAndFlap: envelopeCream,
      liner,
      card: [edge, edge, edge, edge, cardFront, edge],
      seal: [sealRim, sealFace, sealRim],
    };
  }, [grain, faceObj.tex, sealObj.tex]);

  useEffect(() => () => {
    grain.dispose();
    faceObj.tex.dispose();
    sealObj.tex.dispose();
    Object.values(geo).forEach((x) => x.dispose());
    [mats.back, mats.frontAndFlap, mats.liner, mats.card[0], mats.card[4], mats.seal[0], mats.seal[1]].forEach((m) => m.dispose());
  }, [grain, faceObj.tex, sealObj.tex, geo, mats]);

  const S = useRef({ k: 1, flap: 0, lift: 0, rise: 0, fly: 0, seal: 1 });
  const g = useRef(), frontMesh = useRef(), flap = useRef(), card = useRef(), sealM = useRef();
  const signaled = useRef(false), fontDrawn = useRef(false), renderAfterFont = useRef(0), renderFrames = useRef(0);
  const proj = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!fontsReady) return;
    drawCard(faceObj.canvas, noise);
    faceObj.tex.needsUpdate = true;
    drawSeal(sealObj.canvas);
    sealObj.tex.needsUpdate = true;
    fontDrawn.current = true;
  }, [fontsReady, faceObj, sealObj, noise]);

  useEffect(() => {
    const m = sealM.current;
    if (!m) return;
    m.onAfterRender = (renderer) => {
      if (signaled.current) return;
      renderFrames.current += 1;
      if (fontDrawn.current) renderAfterFont.current += 1;
      if (!fontDrawn.current || renderFrames.current < 2 || renderAfterFont.current < 1 || !frontMesh.current) return;

      const ctx = renderer.getContext();
      const w = ctx.drawingBufferWidth;
      const h = ctx.drawingBufferHeight;
      if (w > 0 && h > 0) {
        proj.setFromMatrixPosition(frontMesh.current.matrixWorld).project(camera);
        const pxX = Math.min(w - 1, Math.max(0, Math.round((proj.x * 0.5 + 0.5) * w)));
        const pxY = Math.min(h - 1, Math.max(0, Math.round((proj.y * 0.5 + 0.5) * h)));
        const px = new Uint8Array(4);
        ctx.readPixels(pxX, pxY, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
        if (px[3] === 0) return;
      }

      signaled.current = true;
      m.onAfterRender = null;
      requestAnimationFrame(() => requestAnimationFrame(() => onFirstFrame?.()));
    };
    return () => { m.onAfterRender = null; };
  }, [camera, onFirstFrame, proj]);

  useEffect(() => {
    if (!go) return;
    let dead = false;
    let riseTimer;
    const ctrls = [];
    const q = reduce ? 0.05 : 1;
    const T = (a, b, d, e, k) => {
      const c = animate(a, b, { duration: d * q, ease: e, onUpdate: (v) => (S.current[k] = v) });
      ctrls.push(c);
      return c;
    };
    (async () => {
      T(1, 0, 0.75, 'easeInOut', 'k');
      T(1, 0, 0.32, 'easeIn', 'seal');
      await Promise.all([
        T(0, 1, 0.92, [0.4, 0, 0.2, 1], 'flap'),
        T(0, 1, 1.0, 'easeInOut', 'lift'),
        new Promise((res) => {
          riseTimer = setTimeout(() => {
            if (dead) return res();
            Promise.resolve(T(0, 1, 0.85, [0.45, 0, 0.2, 1], 'rise')).then(res);
          }, 380 * q);
        }),
      ]);
      if (!dead) await T(0, 1, 0.9, [0.5, 0, 0.2, 1], 'fly');
      if (!dead) onDone();
    })();
    return () => {
      dead = true;
      clearTimeout(riseTimer);
      ctrls.forEach((c) => c.stop?.());
    };
  }, [go, reduce, onDone]);

  useFrame((st) => {
    const s = S.current, t = st.clock.elapsedTime, k = s.k;
    const isShort = size.height < 520;
    const isNarrow = size.width < 640;
    const sc = Math.min(1.25, viewport.width / (W * 1.22), viewport.height / (H * (isShort ? 2.5 : 2.32)));
    const gs = sc * (1 - 0.2 * s.lift);
    const gy = -0.95 * s.lift * sc;
    const restY = isShort ? 0.34 : isNarrow ? 0.28 : 0.22;

    g.current.scale.setScalar(gs);
    g.current.position.set(0, gy + restY * k + Math.sin(t * 0.8) * 0.05 * k, 0);
    g.current.rotation.set(0.16 * k + Math.sin(t * 0.6) * 0.03 * k, (Math.sin(t * 0.45) * 0.14 + st.pointer.x * 0.22) * k, 0);
    flap.current.rotation.x = -(Math.PI + 0.22) * s.flap;
    sealM.current.scale.setScalar(Math.max(0.001, s.seal));

    // card: slide up out of the pocket, then fly to fit cleanly in any aspect ratio
    const dW = (CW * gs * 1.08) / (0.6306 * viewport.aspect);
    const dH = (CH * gs * 1.14) / 0.6306;
    const d = Math.max(dW, dH);
    const zEnd = (CAM_Z - d) / gs;
    const yEnd = -gy / gs;
    const f = s.fly;
    card.current.position.set(0, 2.35 * s.rise * (1 - f * f) + yEnd * f * f, 0.03 + (zEnd - 0.03) * f);
    card.current.rotation.z = Math.sin(f * Math.PI) * 0.04;
  });

  return (
    <>
      <Environment resolution={64}>
        <Lightformer form="rect" intensity={5} position={[-4, 4, 5]} scale={[7, 4, 1]} color="#fff1e0" onUpdate={(l) => l.lookAt(0, 0, 0)} />
        <Lightformer form="rect" intensity={2.4} position={[6, 1, 3]} scale={[3, 6, 1]} color="#ffd2a8" onUpdate={(l) => l.lookAt(0, 0, 0)} />
        <Lightformer form="rect" intensity={1.2} position={[0, -5, 3]} scale={[8, 2, 1]} color="#b9c6ff" onUpdate={(l) => l.lookAt(0, 0, 0)} />
      </Environment>
      <directionalLight position={[-3.5, 4.5, 5]} intensity={2.4} color="#fff0de" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} />
      <ambientLight intensity={0.25} />
      <mesh position={[0, 0, -1.4]} receiveShadow><planeGeometry args={[60, 40]} /><shadowMaterial opacity={0.5} /></mesh>
      <Sparkles count={compact ? 22 : 44} scale={[Math.max(9, viewport.width * 1.2), Math.max(6, viewport.height * 1.2), 3]} size={2.2} speed={0.25} opacity={0.5} color="#f1c9a0" />

      <group ref={g}
        onClick={(e) => { e.stopPropagation(); if (!go && S.current.k >= 1) onOpen(); }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}>
        <mesh geometry={geo.back} material={mats.back} castShadow receiveShadow position={[0, 0, -0.01]} />
        <mesh ref={card} material={mats.card} castShadow receiveShadow position={[0, 0, 0.03]}>
          <boxGeometry args={[CW, CH, 0.012]} />
        </mesh>
        <mesh ref={frontMesh} geometry={geo.front} material={mats.frontAndFlap} castShadow receiveShadow position={[0, 0, 0.05]} />
        <group ref={flap} position={[0, H / 2, 0.078]}>
          <mesh geometry={geo.flap} material={mats.frontAndFlap} castShadow receiveShadow />
          <mesh geometry={geo.liner} material={mats.liner} position={[0, 0, -0.008]} rotation={[0, Math.PI, 0]} />
          <mesh ref={sealM} material={mats.seal} position={[0, -H * 0.5, 0.045]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.27, 0.06, 40]} />
          </mesh>
        </group>
      </group>
    </>
  );
}

export default function Invitation({ onReady, onOpened, onStartMusic, done }) {
  const [fontsReady, setFontsReady] = useState(false);
  const [go, setGo] = useState(false);
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 640px)').matches);
  const [webglFailed, setWebglFailed] = useState(false);
  const reduce = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const webgl = useMemo(() => {
    if (webglFailed) return false;
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  }, [webglFailed]);

  const readySent = useRef(false);
  const notifyReady = useCallback(() => {
    if (readySent.current) return;
    readySent.current = true;
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    const mq = matchMedia('(max-width: 640px)');
    const update = () => setCompact(mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => { if (active) setFontsReady(true); }, 900);
    Promise.allSettled([
      document.fonts.load(`italic 400 80px ${FONT}`),
      document.fonts.load(`600 56px ${FONT}`),
      document.fonts.load(`italic 600 80px ${FONT}`),
      document.fonts.load('500 30px Jost'),
    ]).then(() => {
      if (!active) return;
      clearTimeout(t);
      setFontsReady(true);
    });
    return () => { active = false; clearTimeout(t); };
  }, []);

  useEffect(() => {
    if (!fontsReady) return;
    if (!webgl) {
      notifyReady();
      return;
    }
    const fallback = setTimeout(notifyReady, 12000);
    return () => clearTimeout(fallback);
  }, [fontsReady, webgl, notifyReady]);

  const open = useCallback(() => {
    if (go) return;
    setGo(true);
    onStartMusic?.();
    if (!webgl) onOpened();
  }, [go, webgl, onStartMusic, onOpened]);

  useEffect(() => {
    window.addEventListener('inv-open', open);
    return () => window.removeEventListener('inv-open', open);
  }, [open]);

  return (
    <div className={`inv ${done ? 'done' : ''}`}>
      {webgl && (
        <Canvas
          shadows
          dpr={compact ? [1, 1.5] : [1, 2]}
          camera={{ position: [0, 0, CAM_Z], fov: 35 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setWebglFailed(true);
            });
          }}
          aria-hidden
        >
          <Scene go={go} fontsReady={fontsReady} onDone={onOpened} onOpen={open} onFirstFrame={notifyReady} reduce={reduce} compact={compact} />
        </Canvas>
      )}
      {fontsReady && !webgl && (
        <div className="inv-load">
          <div className="inv-fallback-card">
            <span className="inv-fallback-brand">CHI-AMARA26</span>
            <h2>Chinedu <em>&amp;</em> Amarachi</h2>
            <p>26 December 2026 · Umuahia</p>
          </div>
        </div>
      )}
      {!go && (
        <div className="inv-ui">
          <p>You are invited</p>
          <button className="btn" onClick={open}>Open the invitation</button>
        </div>
      )}
    </div>
  );
}
