import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft2, ArrowRight2, CloseCircle, DocumentDownload } from 'iconsax-react';

function Digit({ v }) {
  return <span className="dg"><AnimatePresence mode="popLayout" initial={false}><motion.b key={v} initial={{ y: '70%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-70%', opacity: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>{v}</motion.b></AnimatePresence></span>;
}
export function Countdown({ target }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (Date.now() >= target) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [target]);
  const ms = target - now;
  if (ms <= 0) return <p className="cd-msg">{now < target + 864e5 ? 'Today is the day. Welcome to our wedding.' : 'We said yes, forever. 26.12.2026'}</p>;
  const p = [['Days', Math.floor(ms / 864e5)], ['Hours', Math.floor(ms / 36e5) % 24], ['Minutes', Math.floor(ms / 6e4) % 60], ['Seconds', Math.floor(ms / 1e3) % 60]];
  return <div className="cd" role="timer" aria-label="Countdown to the wedding">{p.map(([l, v]) => <div key={l}><Digit v={String(v).padStart(2, '0')} /><span>{l}</span></div>)}</div>;
}

export function Lightbox({ items, index, setIndex }) {
  const open = index !== null && index !== undefined;
  const go = (d) => setIndex((index + d + items.length) % items.length);
  useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === 'Escape') setIndex(null); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  const it = open && items[index];
  return (
    <AnimatePresence>
      {open && it && (
        <motion.div className="lb" role="dialog" aria-modal="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIndex(null)}>
          <AnimatePresence mode="wait"><motion.img key={it.src} src={it.src} alt={it.caption || ''} drag="x" dragSnapToOrigin dragElastic={0.4} onDragEnd={(_, i) => { if (i.offset.x < -80) go(1); else if (i.offset.x > 80) go(-1); }}
            initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.3 }} onClick={(e) => e.stopPropagation()} /></AnimatePresence>
          <div className="lb-bar" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => go(-1)} aria-label="Previous"><ArrowLeft2 size={22} /></button>
            <span>{it.caption || ''}</span>
            {it.download && <a href={it.download} download aria-label="Download"><DocumentDownload size={22} /></a>}
            <button onClick={() => go(1)} aria-label="Next"><ArrowRight2 size={22} /></button>
            <button onClick={() => setIndex(null)} aria-label="Close"><CloseCircle size={22} /></button>
          </div>
        </motion.div>)}
    </AnimatePresence>
  );
}

// Self-moving carousel: drifts back and forth, pauses on touch/hover/arrows, resumes after a pause.
export function Carousel({ items, onOpen, h = 440 }) {
  const el = useRef(), st = useRef({ dir: 1, hold: false, pos: 0, t: 0 });
  useEffect(() => {
    let raf; const s = st.current, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = () => {
      const c = el.current;
      if (c) {
        if (s.hold || reduce) s.pos = c.scrollLeft;
        else { s.pos += s.dir * 0.7; c.scrollLeft = s.pos; if (c.scrollLeft + c.clientWidth >= c.scrollWidth - 1) s.dir = -1; else if (c.scrollLeft <= 0) s.dir = 1; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, []);
  const hold = (ms) => { const s = st.current; s.hold = true; clearTimeout(s.t); s.t = setTimeout(() => (s.hold = false), ms); };
  const nudge = (d) => { hold(3500); el.current.scrollBy({ left: d * el.current.clientWidth * 0.7, behavior: 'smooth' }); };
  return (
    <div className="car" onMouseEnter={() => (st.current.hold = true)} onMouseLeave={() => hold(1200)}>
      <div className="car-track" ref={el} style={{ height: `min(${h}px, 62vw)` }} onTouchStart={() => hold(4000)} onWheel={() => hold(2500)} onPointerDown={() => hold(4000)}>
        {items.map((it, i) => <img key={it.src + i} src={it.thumb || it.src} decoding="async" alt={it.caption || 'Chinedu and Amarachi'} onClick={() => onOpen(i)} />)}
      </div>
      <button className="car-b l" onClick={() => nudge(-1)} aria-label="Scroll left"><ArrowLeft2 size={22} /></button>
      <button className="car-b r" onClick={() => nudge(1)} aria-label="Scroll right"><ArrowRight2 size={22} /></button>
    </div>
  );
}
