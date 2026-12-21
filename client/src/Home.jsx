import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform, useMotionValueEvent } from 'framer-motion';
import { Heart, Calendar, Gift, Sms, Location, Ticket, Camera as CamIcon, Gallery as GalIcon, HambergerMenu, CloseCircle, ArrowDown2, DocumentDownload, Eye, Send2, Play, Pause, VolumeHigh, VolumeSlash } from 'iconsax-react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import { photo, ALL, WEDDING, TAGLINE, EVENTS, PALETTE, ATTIRE, NOTES, gcal, downloadIcs } from './data.js';
import { Countdown, Carousel, Lightbox } from './ui.jsx';

const fdate = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const official = ALL.map((n) => ({ src: photo(n, 1800), thumb: photo(n, 700), caption: 'Amarachi & Chinedu' }));

const STORY = [
  { date: '25.10.2025', title: 'A birthday message that changed everything', img: 6, text: `Precious was part of the ushering team in church; I served in Media. I admired her quietly from a distance, careful never to cross a line in God’s house. Then came my birthday, 25th October 2025. The church administrator shared my picture in our WhatsApp group. Precious saw it and sent me a direct message: “Happy Birthday, Sir.” I was surprised — but deep down, I was happy she did. What seemed like an ordinary greeting to her meant far more to me than she probably realised. And just like that, our conversation began.` },
  { date: '2025 – 2026', title: 'Business, banter and something more', img: 12, text: `Our early conversations were not exactly romantic. Precious had businesses to advertise — catering, peanuts and chin-chin, vintage outfits — and I became one of her potential customers. She practically presented her entire business portfolio, hoping I would patronise her. I waved most of it off, pretending to be uninterested, even though I was enjoying the conversations more than I cared to admit. But we kept talking. One conversation led to another, and business promotion gradually became personal. The distance I had once maintained was slowly disappearing.` },
  { date: '25.10.2026', title: 'The proposal', img: 7, text: `Exactly one year after that birthday message, I made another decision that would forever change our story. It was not just another birthday celebration or ordinary conversation. It was a moment to make a promise, a declaration of love, and a commitment to spend the rest of our lives together. I proposed to Precious, and she became my fiancée. From a quiet admirer in church to a man preparing to spend forever with the woman he once admired from afar — God has truly written a beautiful story.` },
  { date: '26.12.2026', title: 'The beginning of forever', img: 5, text: `Today, as we look forward to 26th December 2026, we are filled with gratitude for how far we have come and excitement for the beautiful future ahead. We are not simply celebrating a wedding; we are celebrating a journey that began with a birthday greeting, grew through countless conversations, blossomed into love, and culminated in a promise of forever. To everyone who has prayed for us, encouraged us, and shared in our journey, we are grateful. And to my Precious, thank you for sending that birthday message. Little did we know that “Happy Birthday, Sir” would become the opening lines of our forever story. 25.10.2025 — The message. 25.10.2026 — The proposal. 26.12.2026 — The beginning of forever. Two hearts. One journey. One beautiful forever.` },
];

const ease = [0.22, 1, 0.36, 1];
const NAV = [['story', 'Our story', Heart], ['schedule', 'The day', Calendar], ['attire', 'Attire', Gift], ['notes', 'Notes', Sms], ['venue', 'Venue', Location], ['wishes', 'Wishes', Sms], ['rsvp', 'RSVP', Ticket], ['camera', 'Camera', CamIcon], ['memories', 'Album', GalIcon]];
function Reveal({ children, delay = 0, x = 0, y = 28, className }) {
  return <motion.div className={className} initial={{ opacity: 0, x, y }} whileInView={{ opacity: 1, x: 0, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.8, delay, ease }}>{children}</motion.div>;
}
function Section({ id, title, children, wide }) {
  return <section id={id} className={`sec ${wide ? 'wide' : ''}`}>
    <h2><span className="mask"><motion.span initial={{ y: '115%' }} whileInView={{ y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.85, ease }}>{title}</motion.span></span></h2>{children}</section>;
}
function Header({ show }) {
  const [solid, setSolid] = useState(false), [menu, setMenu] = useState(false), [act, setAct] = useState('');
  const { scrollY } = useScroll(); useMotionValueEvent(scrollY, 'change', (v) => setSolid(v > innerHeight * 0.7));
  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAct(e.target.id)), { rootMargin: '-45% 0px -50% 0px' });
    NAV.forEach(([id]) => { const el = document.getElementById(id); el && o.observe(el); }); return () => o.disconnect();
  }, []);
  return <>
    <motion.header className={`hdr ${solid ? 'solid' : ''}`} initial={{ y: -90 }} animate={{ y: show ? 0 : -90 }} transition={{ duration: 0.9, ease, delay: 0.3 }}>
      <a className="logo" href="#top"><Heart size={20} variant="Bold" />CHI-AMARA26</a>
      <nav aria-label="Sections">{NAV.map(([id, l, I]) => <a key={id} href={`#${id}`} className={act === id ? 'act' : ''}><I size={18} variant={act === id ? 'Bold' : 'Linear'} />{l}</a>)}</nav>
      <button className="burger" onClick={() => setMenu(true)} aria-label="Open menu"><HambergerMenu size={28} /></button>
    </motion.header>
    <AnimatePresence>{menu && <motion.div className="menu" initial={{ clipPath: 'circle(0% at 92% 4%)' }} animate={{ clipPath: 'circle(150% at 92% 4%)' }} exit={{ clipPath: 'circle(0% at 92% 4%)' }} transition={{ duration: 0.7, ease }}>
      <button className="x" onClick={() => setMenu(false)} aria-label="Close menu"><CloseCircle size={32} /></button>
      {NAV.map(([id, l, I], i) => <motion.a key={id} href={`#${id}`} onClick={() => setMenu(false)} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.05, duration: 0.6, ease }}><I size={26} variant="Bulk" />{l}</motion.a>)}
    </motion.div>}</AnimatePresence></>;
}

function Rsvp() {
  const [f, setF] = useState({ name: '', email: '', phone: '', attending: null, plusOne: false, plusOneName: '', events: EVENTS.map((e) => e.id), dietary: '', access: '' });
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const submit = async (e) => {
    e.preventDefault(); if (f.attending === null) return setMsg('Please choose whether you can attend.');
    setBusy(true); setMsg('');
    try { await api('/rsvp', { method: 'POST', body: f }); setMsg(f.attending ? `Thank you, ${f.name.split(' ')[0]}! We can’t wait to celebrate with you.` : `Thank you for letting us know, ${f.name.split(' ')[0]}. You’ll be missed.`); setF((x) => ({ ...x, name: '' })); }
    catch (er) { setMsg(er.message); } setBusy(false);
  };
  return (
    <form className="form" onSubmit={submit}>
      <p className="rsvp-contact">RSVP: <a href="tel:+2348066192759">08066192759</a></p>
      <label>Full name<input required value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
      <div className="row"><label>Email<input type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></label><label>Phone<input type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label></div>
      <div className="seg" role="radiogroup" aria-label="Attendance">
        <button type="button" role="radio" aria-checked={f.attending === true} className={f.attending === true ? 'on' : ''} onClick={() => set('attending', true)}>Joyfully accept</button>
        <button type="button" role="radio" aria-checked={f.attending === false} className={f.attending === false ? 'on' : ''} onClick={() => set('attending', false)}>Regretfully decline</button>
      </div>
      {f.attending && <>
        <fieldset><legend>Which events?</legend>{EVENTS.map((e) => <label key={e.id} className="chk"><input type="checkbox" checked={f.events.includes(e.id)} onChange={(x) => set('events', x.target.checked ? [...f.events, e.id] : f.events.filter((i) => i !== e.id))} />{e.name}</label>)}</fieldset>
        <label className="chk"><input type="checkbox" checked={f.plusOne} onChange={(e) => set('plusOne', e.target.checked)} />I’m bringing my approved guest</label>
        {f.plusOne && <label>Guest’s name<input value={f.plusOneName} onChange={(e) => set('plusOneName', e.target.value)} /></label>}
        <label>Dietary requirements<input value={f.dietary} onChange={(e) => set('dietary', e.target.value)} /></label>
        <label>Accessibility needs<input value={f.access} onChange={(e) => set('access', e.target.value)} /></label>
      </>}
      <button className="btn" disabled={busy}><Send2 size={18} variant="Bold" />{busy ? ' Sending…' : ' Send my RSVP'}</button>
      <AnimatePresence>{msg && <motion.p className="note" role="status" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>{msg}</motion.p>}</AnimatePresence>
    </form>
  );
}

function Wishes() {
  const [name, setName] = useState(''), [message, setMessage] = useState(''), [status, setStatus] = useState(null), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) {
      setStatus({ type: 'error', text: 'Please add your name and a wish before sending.' });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      await api('/wishes', { method: 'POST', body: { name: name.trim(), message: message.trim() } });
      setStatus({ type: 'success', text: `Thank you for your wishes, ${name.trim()}! Your message is safely with us.` });
      setName('');
      setMessage('');
    } catch (er) {
      setStatus({ type: 'error', text: er.message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="wishes-panel">
      <aside className="wishes-intro">
        <div className="wishes-heart" aria-hidden="true"><Heart size={24} variant="Bold" /></div>
        <p className="wishes-kicker">A little note, a lifetime keepsake</p>
        <h3>Your words make our day even more special.</h3>
        <p>Send a blessing, a favourite memory, or simply a few words from the heart. We’ll treasure every message.</p>
        <div className="wishes-signoff"><span>With love,</span><strong>Amarachi &amp; Chinedu</strong></div>
        <p className="wishes-date">26 <i /> 12 <i /> 2026</p>
        <p className="wishes-privacy">Only the couple can read your message.</p>
      </aside>
      <form className="form wishes-form" onSubmit={submit}>
        <div className="wishes-form-head"><span>Leave a wish</span><p>We can’t wait to read it.</p></div>
        <label htmlFor="wish-name">Your name</label>
        <input id="wish-name" required maxLength={80} autoComplete="name" placeholder="How should we sign your note?" value={name} onChange={(e) => { setName(e.target.value); setStatus(null); }} />
        <label htmlFor="wish-message">Your message</label>
        <textarea id="wish-message" required maxLength={1000} rows={5} placeholder="Write a blessing, a memory, or a message for the two of us…" value={message} onChange={(e) => { setMessage(e.target.value); setStatus(null); }} aria-describedby="wish-count" />
        <div className="wishes-count" id="wish-count">{message.length} <span>of 1,000 characters</span></div>
        <button className="btn wishes-submit" disabled={busy}><Send2 size={18} variant="Bold" />{busy ? ' Sending your wishes…' : ' Send your wishes'}</button>
        <AnimatePresence>{status && <motion.p className={`wishes-status ${status.type}`} role={status.type === 'error' ? 'alert' : 'status'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>{status.text}</motion.p>}</AnimatePresence>
      </form>
    </div>
  );
}

function Gallery() {
  const [tab, setTab] = useState('guests'), [guest, setGuest] = useState([]), [lb, setLb] = useState(null), [err, setErr] = useState(''), [pass, setPass] = useState('');
  const [name, setName] = useState(''), [files, setFiles] = useState([]), [msg, setMsg] = useState('');
  const load = () => api('/photos').then((p) => { setGuest(p); setErr(''); }).catch((e) => setErr(e.status === 401 ? 'locked' : e.message));
  useEffect(() => { load(); }, []);
  const items = useMemo(() => (tab === 'guests' ? guest.map((p) => ({ src: p.url, thumb: p.thumb, caption: p.guest + (p.mode ? ` · ${p.mode}` : ''), download: p.download })) : official), [tab, guest]);
  const send = async (e) => {
    e.preventDefault(); if (!files.length) return; const fd = new FormData(); fd.append('name', name); [...files].forEach((f) => fd.append('files', f));
    setMsg('Uploading…'); try { const r = await api('/gallery', { method: 'POST', body: fd, form: true }); setMsg(`${r.uploaded} photo(s) sent. They’ll appear once approved.`); setFiles([]); e.target.reset(); } catch (er) { setMsg(er.message); }
  };
  const dl = async (o) => { const r = await api('/photos/download-all' + (o ? '?originals=1' : '')); location.href = r.url; };
  const past = Date.now() > WEDDING.getTime();
  if (err === 'locked') return <form className="form" onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem('gp', pass); load(); }}><p>The photo collection is private. Enter the passcode from your invitation.</p><input value={pass} onChange={(e) => setPass(e.target.value)} aria-label="Passcode" /><button className="btn">Unlock</button></form>;
  return <>
    <div className="tabs"><button className={tab === 'guests' ? 'on' : ''} onClick={() => setTab('guests')}>Guest photos ({guest.length})</button><button className={tab === 'official' ? 'on' : ''} onClick={() => setTab('official')}>Official portraits</button></div>
    {err && <p className="note">{err}</p>}
    {items.length === 0 ? <p className="note">No approved photos yet. Scan your QR code on the day, or add your own below.</p> : <>
      {tab === 'official' && <Carousel items={items} onOpen={setLb} h={380} />}
      <div className="masonry">{items.map((it, i) => <motion.img key={it.src} src={it.thumb} decoding="async" alt={it.caption} onClick={() => setLb(i)} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} whileHover={{ scale: 1.02 }} transition={{ duration: 0.45, ease }} />)}</div></>}
    <Lightbox items={items} index={lb} setIndex={setLb} />
    <form className="form contrib" onSubmit={send}>
      <h3>Add photos you took</h3>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" />
      <input type="file" accept="image/*" multiple onChange={(e) => setFiles(e.target.files)} aria-label="Choose photos" />
      <button className="btn" disabled={!files.length}>Send photos</button>{msg && <p className="note" role="status">{msg}</p>}
    </form>
    <div className="row c"><Link className="btn ghost" to="/live"><Eye size={18} /> Live photo wall</Link>
      {(past || guest.length > 0) && <><button className="btn ghost" onClick={() => dl(false)}><DocumentDownload size={18} /> Download the album</button><button className="btn ghost" onClick={() => dl(true)}><DocumentDownload size={18} /> With originals</button></>}</div>
  </>;
}

function Qr() {
  const [src, setSrc] = useState(null), [err, setErr] = useState('');
  useEffect(() => {
    let dead = false;
    api('/qr').then((j) => { if (!dead) setSrc(j.dataUrl); }).catch((e) => { if (!dead) setErr(e.message || 'QR unavailable'); });
    return () => { dead = true; };
  }, []);
  if (err) return <p className="note">Your camera code isn’t available right now.</p>;
  if (!src) return <p className="note">Loading your camera code…</p>;
  return (<div className="qr"><img src={src} alt="Scan to open your disposable camera" /><p className="qr-cap">Scan to open your disposable camera</p><button className="btn sm" onClick={() => { const a = document.createElement('a'); a.href = src; a.download = 'camera-qr.png'; a.click(); }}>Download QR</button></div>);
}

export function Music({ audio }) {
  const [on, setOn] = useState(false), [vol, setVol] = useState(0.6), [muted, setMuted] = useState(false), [ok, setOk] = useState(true);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.onplay = () => setOn(true);
    a.onpause = () => setOn(false);
    a.onerror = () => setOk(false);
  }, [audio]);
  useEffect(() => {
    if (!audio.current) return;
    audio.current.volume = vol;
    audio.current.muted = muted;
  }, [audio, vol, muted]);
  if (!ok) return null;
  return (
    <div className="music" role="group" aria-label="Wedding music">
      <button onClick={() => (on ? audio.current.pause() : audio.current.play().catch(() => {}))} aria-label={on ? 'Pause music' : 'Play music'}>{on ? <Pause size={18} variant="Bold" /> : <Play size={18} variant="Bold" />}</button>
      <span className={`eq ${on && !muted ? 'on' : ''}`} aria-hidden><i /><i /><i /><i /></span>
      <button onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute' : 'Mute'}>{muted ? <VolumeSlash size={18} /> : <VolumeHigh size={18} />}</button>
      <input type="range" min="0" max="1" step="0.05" value={vol} onChange={(e) => setVol(+e.target.value)} aria-label="Volume" />
    </div>
  );
}

export default function Home({ visible, preloadVideo = true }) {
  const [lb, setLb] = useState(null), hero = useRef(), vids = useRef([]);
  const past = Date.now() > WEDDING.getTime() + 864e5;
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] });
  const my = useTransform(scrollYProgress, [0, 1], ['0%', '16%']), ty = useTransform(scrollYProgress, [0, 1], ['0%', '-30%']), to = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      vids.current.forEach((v) => v?.pause());
      return;
    }
    if (preloadVideo) vids.current.forEach((v) => v?.play().catch(() => {}));
  }, [preloadVideo]);
  const line = (t, d) => <span className="ln"><motion.span initial={{ y: '110%' }} animate={{ y: visible ? 0 : '110%' }} transition={{ duration: 0.85, ease, delay: d }}>{t}</motion.span></span>;
  const fade = (d) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: visible ? 1 : 0, y: visible ? 0 : 20 }, transition: { duration: 0.75, ease, delay: d } });
  return (
    <main className={`sheet ${visible ? 'in' : ''}`} id="top" aria-hidden={!visible}>
      <Header show={visible} />
      <header className="hero" ref={hero}>
        <motion.div className="hero-media" style={{ y: my }}>
          {['bg', 'fg'].map((c, i) => <video key={c} ref={(e) => (vids.current[i] = e)} className={c} src="/video/hero.mp4" poster="/video/poster.jpg" autoPlay={preloadVideo} muted loop playsInline preload={preloadVideo ? 'auto' : 'none'} aria-hidden />)}
        </motion.div>
        <motion.div className="hero-in" style={{ y: ty, opacity: to }}>
          <motion.p className="brand" {...fade(0.08)}>CHI-AMARA26</motion.p>
          <h1>{line('Amarachi', 0.12)}<span className="amp">{line('&', 0.22)}</span>{line('Chinedu', 0.3)}</h1>
          <motion.p className="date" {...fade(0.45)}>26 December 2026</motion.p>
          <motion.p className="tag" {...fade(0.55)}>{TAGLINE}</motion.p>
          <motion.div {...fade(0.65)}><Countdown target={WEDDING.getTime()} /></motion.div>
          <motion.a className="scroll-hint" href="#story" aria-label="Scroll to our story" animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}><ArrowDown2 size={26} /></motion.a>
        </motion.div>
      </header>

      <Section id="story" title="Our love story" wide>
        <ol className="story">{STORY.map((s, i) => (
          <li key={s.date} className={`st st${i}`}>
            <motion.div className="st-img" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.85, ease }} onClick={() => setLb(ALL.indexOf(s.img))}>
              <motion.img src={photo(s.img, 1000)} decoding="async" alt={s.title} initial={{ scale: 1.08 }} whileInView={{ scale: 1 }} viewport={{ once: true, amount: 0.05 }} whileHover={{ scale: 1.04 }} transition={{ duration: 1.1, ease }} />
            </motion.div>
            <Reveal x={i % 2 ? -30 : 30} y={0} delay={0.15}><time>{s.date}</time><h3>{s.title}</h3><p>{s.text}</p></Reveal>
          </li>))}
        </ol>
        <Reveal><Carousel items={official} onOpen={setLb} /></Reveal>
        <Lightbox items={official} index={lb} setIndex={setLb} />
      </Section>

      <Section id="schedule" title="The day">
        {EVENTS.map((e, i) => (
          <motion.article key={e.id} className="ev" initial={{ opacity: 0, x: i % 2 ? 40 : -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.8, ease }}>
            <div><h3>{e.name}</h3><p><Calendar size={16} /> {fdate(e.date)}, {e.start}–{e.end}</p><p><Location size={16} /> {e.venue}, {e.address}</p><p className="mut">{e.desc}</p></div>
            <div className="ev-b"><motion.a whileTap={{ scale: 0.96 }} className="btn ghost" href={gcal(e)} target="_blank" rel="noreferrer">Google Calendar</motion.a><motion.button whileTap={{ scale: 0.96 }} className="btn ghost" onClick={() => downloadIcs(e)}>Apple / Outlook (.ics)</motion.button></div>
          </motion.article>))}
      </Section>

      <Section id="attire" title="Colours of the day" wide>
        <div className="attire">
          <div><div className="sw">{PALETTE.map(([n, c], i) => <motion.div key={n} initial={{ scale: 0, rotate: -40 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ type: 'spring', stiffness: 160, damping: 14, delay: i * 0.12 }}><i style={{ background: c }} /><span>{n}</span></motion.div>)}</div>
            <Reveal><h3>Women</h3><p>{ATTIRE.women}</p><h3>Men</h3><p>{ATTIRE.men}</p></Reveal></div>
          <div className="pair"><Reveal y={30}><img src={photo(4, 700)} decoding="async" alt="Couple in charcoal formal wear" /></Reveal><Reveal y={45} delay={0.12}><img src={photo(14, 700)} decoding="async" alt="Couple standing together" /></Reveal></div>
        </div>
      </Section>

      <Section id="notes" title="Notes from us" wide>
        <div className="letters">
          {[['bride', 'A note from Amarachi', 8, NOTES.bride, 6], ['groom', 'A note from Chinedu', 11, NOTES.groom, -6]].map(([k, t, n, txt, r]) => (
            <motion.article key={k} className="letter" initial={{ opacity: 0, y: 50, rotate: r }} whileInView={{ opacity: 1, y: 0, rotate: r / 7 }} viewport={{ once: true, amount: 0.05 }} whileHover={{ rotate: 0, y: -6 }} transition={{ duration: 0.85, ease }}>
              <img src={photo(n, 600)} decoding="async" alt={t} /><h3>{t}</h3><p>{txt}</p></motion.article>))}
        </div>
      </Section>

      <Section id="venue" title="Getting there">
        {EVENTS.map((e) => { const q = encodeURIComponent(`${e.venue} ${e.address}`); return (
          <Reveal key={e.id} className="venue"><h3>{e.name}</h3><p>{e.venue}, {e.address} · {e.start}</p>
            <iframe title={`Map: ${e.name}`} loading="lazy" src={`https://maps.google.com/maps?q=${q}&output=embed`} />
            <a className="btn ghost" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noreferrer"><Location size={18} /> Get directions</a></Reveal>); })}
      </Section>

      <Section id="wishes" title="Wishes" wide><Reveal><Wishes /></Reveal></Section>

      <Section id="rsvp" title="RSVP"><Reveal><Rsvp /></Reveal></Section>

      <Section id="camera" title="Your disposable camera">
        <Reveal><p className="lead">Each guest gets a personal QR code. Scan it, allow the camera, pick colour or monochrome, and shoot. Photos go straight to the wedding album. There is nothing to install or upload.</p></Reveal>
        <Reveal><Qr /></Reveal>
        <div className="steps">{['Scan your QR', 'Allow camera', 'Colour or mono', 'Shoot'].map((t, i) => <motion.span key={t} initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.15, duration: 0.5 }}>{t}</motion.span>)}</div>
      </Section>

      <Section id="memories" title={past ? 'Our memories' : 'The shared album'} wide><Gallery /></Section>
      <footer>CHI-AMARA26 · 26.12.2026 · Two hearts. One journey.</footer>
    </main>
  );
}
