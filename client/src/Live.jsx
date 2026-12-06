import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';

export default function Live() {
  const [list, setList] = useState([]), [i, setI] = useState(0), [front, setFront] = useState(0), [slots, setSlots] = useState([null, null]), box = useRef();
  const load = () => api('/photos').then(setList).catch((e) => { if (e.status === 401) { const p = prompt('Passcode'); if (p) { sessionStorage.setItem('gp', p); load(); } } });
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!list.length) return;
    const t = setInterval(() => setI((n) => n + 1), 6000); return () => clearInterval(t);
  }, [list.length]);
  useEffect(() => { if (!list.length) return; const p = list[i % list.length]; const nx = 1 - front; setSlots((s) => { const c = [...s]; c[nx] = p; return c; }); setFront(nx); }, [i, list.length]);
  return (
    <div className="live" ref={box} onDoubleClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current.requestFullscreen())}>
      {!list.length && <p className="live-empty">Photos will appear here as they are approved.<br /><small>Double-click for fullscreen</small></p>}
      {slots.map((p, k) => p && <figure key={k} className={front === k ? 'show' : ''}><img src={p.url} alt="" /><figcaption>{p.guest}</figcaption></figure>)}
    </div>
  );
}
