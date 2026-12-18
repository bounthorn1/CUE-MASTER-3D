import { lazy, Suspense } from 'react';
import { useGame } from './store/useGame.js';
import { ResultScreen } from './components/Menus.jsx';
import GameUI from './components/GameUI.jsx';
import { Loading } from './components/ui.jsx';
import Site from './site/Site.jsx';

const Scene = lazy(() => import('./components/Scene.jsx')); // three.js loads only when a match starts

export default function App() {
  const screen = useGame((s) => s.screen);
  if (screen === 'game') return (
    <div className="game"><Suspense fallback={<Loading />}><Scene /></Suspense><GameUI /></div>
  );
  return screen === 'result' ? <ResultScreen /> : <Site />;
}
