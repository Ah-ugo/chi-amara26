import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from './api.js';
import { Refresh2, Flash } from 'iconsax-react';

const blob = (c, q = 0.9) => new Promise((r) => c.toBlob(r, 'image/jpeg', q));
function film(src, mode) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const n = (Math.random() - 0.5) * 30; let r = p[i], g = p[i + 1], b = p[i + 2]; const l = 0.3 * r + 0.59 * g + 0.11 * b;
    if (mode === 'mono') { r = g = b = (l - 128) * 1.25 + 128 + n; }
    else { r = l + (r - l) * 1.15 + 10 + n; g = l + (g - l) * 1.1 + 4 + n; b = l + (b - l) * 0.9 - 8 + n; }
    p[i] = r; p[i + 1] = g; p[i + 2] = b;
  }
  x.putImageData(d, 0, 0);
  const v = x.createRadialGradient(c.width / 2, c.height / 2, c.width * 0.35, c.width / 2, c.height / 2, c.width * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = v; x.fillRect(0, 0, c.width, c.height);
  const t = new Date(); const s = `${String(t.getDate()).padStart(2, '0')} ${String(t.getMonth() + 1).padStart(2, '0')} '${String(t.getFullYear()).slice(2)}`;
  x.font = `bold ${Math.round(c.width / 28)}px monospace`; x.fillStyle = mode === 'mono' ? '#eee' : '#ff9a2e'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 6; x.textAlign = 'right';
  x.fillText(s, c.width - c.width / 24, c.height - c.width / 24);
  return c;
}

export default function Camera() {
  const { code } = useParams(); const v = useRef(), track = useRef(null);
  const [info, setInfo] = useState(null), [err, setErr] = useState(''), [mode, setMode] = useState('color'), [face, setFace] = useState('environment'), [flash, setFlash] = useState(false), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [ready, setReady] = useState(false), [started, setStarted] = useState(false), [torch, setTorch] = useState(false);

  useEffect(() => { api('/camera/' + code).then(setInfo).catch((e) => setErr(e.message)); }, [code]);

  useEffect(() => {
    if (!info || started) return;
    const s = document.createElement('div'); s.className = 'cam-start';
    s.innerHTML = `<button class="btn">Start camera</button>`;
    document.body.appendChild(s);
    s.querySelector('button').onclick = async () => {
      document.body.removeChild(s);
      setStarted(true);
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser does not support camera access.');
        const m = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1920 } }, audio: false });
        track.current = m.getVideoTracks()[0];
        const caps = track.current.getCapabilities?.();
        if (caps && 'torch' in caps) { await track.current.applyConstraints({ advanced: [{ torch: true }] }); setTorch(true); }
        v.current.srcObject = m; v.current.play(); setReady(true);
      } catch (e) { setErr(e.message || 'Camera access was denied or unavailable.'); }
    };
    return () => { if (document.body.contains(s)) document.body.removeChild(s); };
  }, [info, started, face]);

  const toggleTorch = async () => {
    if (!track.current) return;
    try {
      await track.current.applyConstraints({ advanced: [{ torch: !torch }] });
      setTorch(!torch);
    } catch (e) { setErr('Torch not supported on this device.'); }
  };

  const stop = () => { track.current?.stop(); track.current = null; setReady(false); setStarted(false); v.current.srcObject = null; };
  useEffect(() => () => stop(), []);

  const shoot = async () => {
    if (busy || !ready || !info.remaining) return; setBusy(true); setFlash(true); setTimeout(() => setFlash(false), 150);
    try {
      const el = v.current; if (!el.videoWidth || !el.videoHeight) throw new Error('Camera not ready yet.');
      const w = Math.min(el.videoWidth, 1600), h = Math.round((w * el.videoHeight) / el.videoWidth);
      const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(el, 0, 0, w, h);
      const fd = new FormData(); fd.append('mode', mode);
      const ob = await blob(o, 0.92); const pb = await blob(film(o, mode));
      if (!ob || !pb) throw new Error('Could not capture frame.');
      fd.append('original', ob, 'o.jpg'); fd.append('processed', pb, 'p.jpg');
      const r = await api(`/camera/${code}/photo`, { method: 'POST', body: fd, form: true });
      setInfo((i) => ({ ...i, remaining: r.remaining })); setMsg('Saved to the album');
    } catch (e) { setMsg(e.message); }
    setBusy(false); setTimeout(() => setMsg(''), 2500);
  };
  if (err) return <div className="cam-err"><p>{err}</p></div>;
  if (!info) return <div className="cam-err"><p>Loading your camera…</p></div>;
  return (
    <div className={`cam ${mode}`}>
      <video ref={v} autoPlay playsInline muted />
      {flash && <div className="flash" />}
      <header><span>CHI-AMARA26 · {info.name}</span><b aria-label={`${info.remaining} shots left`}>{info.remaining}</b></header>
      {msg && <p className="cam-msg" role="status">{msg}</p>}
      {!ready && <div className="cam-msg">Tap “Start camera” to open your device camera.</div>}
      <footer>
        <div className="seg"><button className={mode === 'color' ? 'on' : ''} onClick={() => setMode('color')}>Colour</button><button className={mode === 'mono' ? 'on' : ''} onClick={() => setMode('mono')}>Mono</button></div>
        {ready && torch && <button className="flip" onClick={toggleTorch} aria-label={torch ? 'Turn torch off' : 'Turn torch on'}><Flash size={30} variant={torch ? 'Bold' : 'Linear'} /></button>}
        {ready && <button className="flip" onClick={() => setFace(face === 'user' ? 'environment' : 'user')} aria-label="Flip camera"><Refresh2 size={30} /></button>}
        <button className="shutter" onClick={shoot} disabled={busy || !ready || !info.remaining} aria-label="Take photo">{info.remaining ? '' : 'Full'}</button>
      </footer>
    </div>
  );
}
