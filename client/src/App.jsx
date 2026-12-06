import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import CaLoader from './CaLoader.jsx';
const Invitation = lazy(() => import('./Invitation.jsx'));
const Home = lazy(() => import('./Home.jsx'));
const Music = lazy(() => import('./Home.jsx').then((m) => ({ default: m.Music })));
const Camera = lazy(() => import('./Camera.jsx'));
const Live = lazy(() => import('./Live.jsx'));
const Admin = lazy(() => import('./Admin.jsx'));

export default function App() {
  const audio = useRef(null);
  const [opened, setOpened] = useState(sessionStorage.getItem('inv') === '1');
  const [gone, setGone] = useState(opened);
  const [invReady, setInvReady] = useState(opened);
  const done = useCallback(() => { sessionStorage.setItem('inv', '1'); setOpened(true); }, []);
  const handleInvReady = useCallback(() => setInvReady(true), []);
  const handleOpened = useCallback(() => { done(); setTimeout(() => setGone(true), 750); }, [done]);
  const handleStartMusic = useCallback(() => audio.current?.play().catch(() => {}), []);

  useEffect(() => {
    if (invReady) import('./Home.jsx');
  }, [invReady]);

  return (
    <>
      {/* One audio element lives above the router so music never restarts on navigation */}
      <audio ref={audio} src="/music/wedding-song.mp3" loop preload="none" />
      <Routes>
        <Route path="/camera/:code" element={<Suspense fallback={null}><Camera /></Suspense>} />
        <Route path="/live" element={<Suspense fallback={null}><Live /></Suspense>} />
        <Route path="/admin" element={<Suspense fallback={null}><Admin /></Suspense>} />
        <Route path="*" element={<>
          {!gone && (
            <>
              <Suspense fallback={null}>
                <Invitation done={opened} onReady={handleInvReady} onOpened={handleOpened} onStartMusic={handleStartMusic} />
              </Suspense>
              {!opened && <CaLoader ready={invReady} />}
            </>
          )}
          {(invReady || opened) && (
            <Suspense fallback={null}>
              <Home visible={opened} preloadVideo={invReady || opened} />
            </Suspense>
          )}
          {opened && (
            <Suspense fallback={null}>
              <Music audio={audio} />
            </Suspense>
          )}
        </>} />
      </Routes>
    </>
  );
}
