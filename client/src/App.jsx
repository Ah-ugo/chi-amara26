import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
const Invitation = lazy(() => import('./Invitation.jsx'));
import Home from './Home.jsx';
const Camera = lazy(() => import('./Camera.jsx'));
const Live = lazy(() => import('./Live.jsx'));
const Admin = lazy(() => import('./Admin.jsx'));
import { Play, Pause, VolumeHigh, VolumeSlash } from 'iconsax-react';

function Music({ audio }) {
  const [on, setOn] = useState(false), [vol, setVol] = useState(0.6), [muted, setMuted] = useState(false), [ok, setOk] = useState(true);
  useEffect(() => {
    const a = audio.current; a.onplay = () => setOn(true); a.onpause = () => setOn(false); a.onerror = () => setOk(false);
  }, []);
  useEffect(() => { audio.current.volume = vol; audio.current.muted = muted; }, [vol, muted]);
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

export default function App() {
  const audio = useRef(null);
  const [opened, setOpened] = useState(sessionStorage.getItem('inv') === '1');
  const [gone, setGone] = useState(opened);
  const done = () => { sessionStorage.setItem('inv', '1'); setOpened(true); };
  return (
    <>
      {/* One audio element lives above the router so music never restarts on navigation */}
      <audio ref={audio} src="/music/wedding-song.mp3" loop preload="none" />
      <Suspense fallback={null}><Routes>
        <Route path="/camera/:code" element={<Camera />} />
        <Route path="/live" element={<Live />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<>
          {!gone && <Invitation done={opened} onOpened={() => { done(); setTimeout(() => setGone(true), 1100); }} onStartMusic={() => audio.current.play().catch(() => {})} />}
          <Home visible={opened} />
          {opened && <Music audio={audio} />}
        </>} />
      </Routes></Suspense>
    </>
  );
}
