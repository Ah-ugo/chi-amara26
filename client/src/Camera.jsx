import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from './api.js';
import { Refresh2, Flash } from 'iconsax-react';

const blob = (c, q = 0.9) => new Promise((r) => c.toBlob(r, 'image/jpeg', q));
const waitForVideo = (video) => new Promise((resolve, reject) => {
  if (video.readyState >= 2 && video.videoWidth && video.videoHeight) return resolve();
  const finish = (error) => {
    clearTimeout(timer);
    video.removeEventListener('loadeddata', ready);
    video.removeEventListener('canplay', ready);
    video.removeEventListener('error', failed);
    error ? reject(error) : resolve();
  };
  const ready = () => { if (video.videoWidth && video.videoHeight) finish(); };
  const failed = () => finish(new Error('The camera preview could not be started. Please try again.'));
  const timer = setTimeout(() => finish(new Error('The camera preview is taking too long to start. Please try again.')), 10000);
  video.addEventListener('loadeddata', ready);
  video.addEventListener('canplay', ready);
  video.addEventListener('error', failed);
});
function cameraError(e, face) {
  if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') return 'Camera access was denied. Allow camera access in your browser settings, then try again.';
  if (e?.name === 'NotFoundError' || e?.name === 'DevicesNotFoundError') return 'No camera was found on this device.';
  if (e?.name === 'NotReadableError' || e?.name === 'TrackStartError') return 'The camera may be in use by another app. Close it and try again.';
  if (e?.name === 'OverconstrainedError' || e?.name === 'ConstraintNotSatisfiedError') return face === 'user' ? 'This device does not have an available selfie camera.' : 'This device does not have an available rear camera.';
  return e?.message || 'The camera could not be opened. Please try again.';
}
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
  const { code } = useParams(); const v = useRef(), streamRef = useRef(null), pendingStream = useRef(null), track = useRef(null), mounted = useRef(false), flashTimer = useRef(null), msgTimer = useRef(null);
  const [info, setInfo] = useState(null), [err, setErr] = useState(''), [cameraErr, setCameraErr] = useState(''), [mode, setMode] = useState('color'), [face, setFace] = useState('environment'), [flash, setFlash] = useState(false), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [ready, setReady] = useState(false), [started, setStarted] = useState(false), [torch, setTorch] = useState(false), [torchCap, setTorchCap] = useState(false), [switching, setSwitching] = useState(false);

  useEffect(() => { api('/camera/' + code).then(setInfo).catch((e) => setErr(e.message)); }, [code]);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null; track.current = null;
    if (v.current) v.current.srcObject = null;
  }, []);

  // Open a camera for `nextFace`. Opens the NEW stream first and only stops
  // the old one once the new one is live, so a failed flip keeps the current
  // camera working. Returns true on success.
  const openCamera = useCallback(async (nextFace) => {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Secure camera access is not available in this browser. Open the invitation over HTTPS and try again.');
    const previous = streamRef.current;
    let previousStopped = false, m;
    const request = () => navigator.mediaDevices.getUserMedia({
      video: { facingMode: { exact: nextFace }, width: { ideal: 1600 } },
      audio: false,
    });
    try { m = await request(); }
    catch (e) {
      if (!previous || !['NotReadableError', 'AbortError', 'TrackStartError'].includes(e?.name)) throw e;
      stopStream();
      previousStopped = true;
      setReady(false);
      await new Promise((resolve) => setTimeout(resolve, 150));
      try { m = await request(); }
      catch (retryError) {
        if (mounted.current) { setFace(nextFace); setStarted(false); setCameraErr(cameraError(retryError, nextFace)); }
        throw retryError;
      }
    }
    pendingStream.current = m;
    if (!mounted.current) {
      m.getTracks().forEach((t) => t.stop());
      pendingStream.current = null;
      return false;
    }
    const t = m.getVideoTracks()[0];
    if (!t) {
      m.getTracks().forEach((track) => track.stop());
      pendingStream.current = null;
      throw new Error('No camera feed was returned. Please try again.');
    }
    const actualFace = t.getSettings?.().facingMode;
    if (actualFace && actualFace !== nextFace) {
      m.getTracks().forEach((track) => track.stop());
      pendingStream.current = null;
      const e = new Error('The requested camera is unavailable.');
      e.name = 'OverconstrainedError';
      throw e;
    }
    try {
      if (v.current) {
        v.current.srcObject = m;
        await v.current.play();
        await waitForVideo(v.current);
      }
    } catch (e) {
      m.getTracks().forEach((track) => track.stop());
      pendingStream.current = null;
      if (v.current) {
        v.current.srcObject = previous && !previousStopped ? previous : null;
        if (previous && !previousStopped) v.current.play().catch(() => {});
      }
      if (previousStopped && mounted.current) {
        setFace(nextFace); setReady(false); setStarted(false); setCameraErr(cameraError(e, nextFace));
      }
      throw e;
    }
    if (!mounted.current) {
      m.getTracks().forEach((track) => track.stop());
      pendingStream.current = null;
      return false;
    }
    streamRef.current = m; pendingStream.current = null; track.current = t;
    previous?.getTracks().forEach((track) => track.stop());
    setFace(nextFace); setReady(true); setTorch(false);
    const caps = t.getCapabilities?.();
    const hasTorch = !!(caps && 'torch' in caps);
    setTorchCap(hasTorch);
    return true;
  }, [face, stopStream]);

  const start = async () => {
    setStarted(true);
    setCameraErr('');
    try { await openCamera(face); }
    catch (e) { if (mounted.current) { setStarted(false); setCameraErr(cameraError(e, face)); } }
  };

  const flip = async () => {
    if (switching || busy || !ready) return;
    const next = face === 'user' ? 'environment' : 'user';
    setSwitching(true); setMsg('');
    try { await openCamera(next); }
    catch (e) {
      if (mounted.current && streamRef.current) setMsg(`Could not switch camera. ${cameraError(e, next)}`);
      else if (mounted.current) { setFace(next); setStarted(false); setCameraErr(cameraError(e, next)); }
    }
    finally { if (mounted.current) setSwitching(false); }
  };

  const toggleTorch = async () => {
    if (!track.current || switching || busy) return;
    try {
      await track.current.applyConstraints({ advanced: [{ torch: !torch }] });
      if (mounted.current) setTorch(!torch);
    } catch { if (mounted.current) setMsg('Torch not supported on this device.'); }
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopStream();
      pendingStream.current?.getTracks().forEach((t) => t.stop());
      pendingStream.current = null;
      clearTimeout(flashTimer.current);
      clearTimeout(msgTimer.current);
    };
  }, [stopStream]);

  const shoot = async () => {
    if (busy || switching || !ready || !info.remaining) return;
    setBusy(true); setFlash(true);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => { if (mounted.current) setFlash(false); }, 150);
    try {
      const el = v.current; if (!el.videoWidth || !el.videoHeight) throw new Error('Camera not ready yet.');
      const scale = Math.min(1, 1600 / Math.max(el.videoWidth, el.videoHeight));
      const w = Math.round(el.videoWidth * scale), h = Math.round(el.videoHeight * scale);
      const o = document.createElement('canvas'); o.width = w; o.height = h;
      const context = o.getContext('2d', { alpha: false });
      if (!context) throw new Error('Could not prepare the photo. Please try again.');
      context.drawImage(el, 0, 0, w, h);
      const fd = new FormData(); fd.append('mode', mode);
      const ob = await blob(o, 0.92); const pb = await blob(film(o, mode));
      if (!ob || !pb) throw new Error('Could not capture frame.');
      fd.append('original', ob, 'o.jpg'); fd.append('processed', pb, 'p.jpg');
      const r = await api(`/camera/${code}/photo`, { method: 'POST', body: fd, form: true });
      if (mounted.current) {
        setInfo((i) => ({ ...i, remaining: r.remaining }));
        setMsg('Saved to the album');
      }
    } catch (e) { if (mounted.current) setMsg(e.message); }
    finally {
      if (mounted.current) setBusy(false);
      clearTimeout(msgTimer.current);
      msgTimer.current = setTimeout(() => { if (mounted.current) setMsg(''); }, 2500);
    }
  };
  if (err) return <div className="cam-err"><p>{err}</p></div>;
  if (!info) return <div className="cam-err"><p>Loading your camera…</p></div>;
  return (
    <div className={`cam ${mode} face-${face}`}>
      <video ref={v} autoPlay playsInline muted />
      {flash && <div className="flash" />}
      <header><span>CHI-AMARA26 · {info.name}</span><b aria-label={`${info.remaining} shots left`}>{info.remaining}</b></header>
      {msg && <p className="cam-msg" role="status">{msg}</p>}
      {!started && <div className="cam-start"><div><p>Ready to capture the day?</p>{cameraErr && <p className="cam-start-error" role="alert">{cameraErr}</p>}<button className="btn" onClick={start}>{cameraErr ? 'Try camera again' : 'Start camera'}</button></div></div>}
      {started && !ready && !switching && <div className="cam-msg">Opening your camera…</div>}
      {switching && <div className="cam-msg">Switching camera…</div>}
      <footer>
        <div className="seg"><button className={mode === 'color' ? 'on' : ''} onClick={() => setMode('color')}>Colour</button><button className={mode === 'mono' ? 'on' : ''} onClick={() => setMode('mono')}>Mono</button></div>
        {ready && torchCap && <button className="flip" onClick={toggleTorch} disabled={busy || switching} aria-label={torch ? 'Turn torch off' : 'Turn torch on'}><Flash size={30} variant={torch ? 'Bold' : 'Linear'} /></button>}
        {ready && <button className="flip" onClick={flip} disabled={busy || switching} aria-label={face === 'user' ? 'Switch to rear camera' : 'Switch to selfie camera'}><Refresh2 size={30} /></button>}
        <button className="shutter" onClick={shoot} disabled={busy || switching || !ready || !info.remaining} aria-label="Take photo">{info.remaining ? '' : 'Full'}</button>
      </footer>
    </div>
  );
}
