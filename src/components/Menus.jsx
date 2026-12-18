import { useState } from 'react';
import { Play, Users, Target, Settings as Cog, BarChart3, ArrowLeft, Trophy, Home, RotateCcw, Volume2, VolumeX, Star } from 'lucide-react';
import { Logo } from './ui.jsx';
import { LEVEL_COUNT } from '../game/levels.js';
import { useGame } from '../store/useGame.js';
import { play } from '../utils/audio.js';

export const BallDot = ({ id, size = 18 }) => {
  const C = { 1: '#f2c500', 2: '#1747c9', 3: '#d92b2b', 4: '#5b1f8f', 5: '#f07a10', 6: '#0c7a3a', 7: '#7a1c1c', 8: '#111' };
  const col = C[id > 8 ? id - 8 : id], stripe = id > 8;
  return <span className="ball-dot" style={{ width: size, height: size, fontSize: size * 0.5, background: stripe ? `linear-gradient(${'#f6f4ee'} 0 26%, ${col} 26% 74%, #f6f4ee 74%)` : col }}><i>{id}</i></span>;
};

export function SettingsPanel({ compact }) {
  const { settings: s, setSettings } = useGame();
  return (
    <div className="settings">
      <label className="row"><span>{s.mute ? <VolumeX size={16} /> : <Volume2 size={16} />} Mute</span><input type="checkbox" checked={s.mute} onChange={(e) => setSettings({ mute: e.target.checked })} /></label>
      <label className="row"><span>Sound effects</span><input type="range" min="0" max="1" step="0.05" value={s.sfx} onChange={(e) => { setSettings({ sfx: +e.target.value }); }} onPointerUp={() => play('ball', 2)} /></label>
      <label className="row"><span>Music</span><input type="range" min="0" max="1" step="0.05" value={s.music} onChange={(e) => setSettings({ music: +e.target.value })} /></label>
      <label className="row"><span>Aim guide</span><input type="checkbox" checked={s.aimGuide} onChange={(e) => setSettings({ aimGuide: e.target.checked })} /></label>
      <label className="row"><span>Default camera</span>
        <select value={s.camera} onChange={(e) => setSettings({ camera: e.target.value })}><option value="top">Overhead</option><option value="angle">Angled 3D</option><option value="shot">Shot cam</option></select></label>
      {!compact && <p className="hint">Settings are saved in this browser (LocalStorage).</p>}
    </div>
  );
}

export function Setup({ mode, onBack }) {
  const { settings, startMatch } = useGame();
  const [rule, setRule] = useState(settings.rule), [diff, setDiff] = useState(settings.difficulty);
  const [n1, setN1] = useState(settings.names[0]), [n2, setN2] = useState(settings.names[1]);
  const title = { bot: 'Player vs Bot', two: 'Two Player (local)', practice: 'Practice' }[mode];
  return (
    <div className="panel">
      <h2>{title}</h2>
      <div className="seg"><button className={rule === '8ball' ? 'on' : ''} onClick={() => setRule('8ball')}>8-Ball</button><button className={rule === '9ball' ? 'on' : ''} onClick={() => setRule('9ball')}>9-Ball</button></div>
      {mode === 'bot' && <><label className="lbl">Bot difficulty</label><div className="seg">{['easy', 'medium', 'hard'].map((d) => <button key={d} className={diff === d ? 'on' : ''} onClick={() => setDiff(d)}>{d}</button>)}</div></>}
      <label className="lbl">{mode === 'two' ? 'Player 1' : 'Your name'}</label><input className="txt" maxLength={16} value={n1} onChange={(e) => setN1(e.target.value)} />
      {mode === 'two' && <><label className="lbl">Player 2</label><input className="txt" maxLength={16} value={n2} onChange={(e) => setN2(e.target.value)} /></>}
      <div className="actions"><button className="btn ghost" onClick={onBack}><ArrowLeft size={16} /> Back</button>
        <button className="btn primary" onClick={() => { play('turn'); startMatch({ mode, rule, difficulty: diff, names: [n1.trim() || 'Player 1', n2.trim() || 'Player 2'] }); }}><Play size={16} /> Start</button></div>
    </div>
  );
}

export function MainMenu() {
  const go = useGame((s) => s.go);
  const [setup, setSetup] = useState(null);
  return (
    <div className="screen menu">
      <div className="logo"><Logo variant="full" size={110} /><p>AIM. STRIKE. MASTER.</p></div>
      {setup ? <Setup mode={setup} onBack={() => setSetup(null)} /> : (
        <div className="panel menu-list">
          <button className="btn primary big" onClick={() => setSetup('bot')}><Target size={20} /> Play vs Bot</button>
          <button className="btn big" onClick={() => setSetup('two')}><Users size={20} /> Two Player</button>
          <button className="btn big" onClick={() => setSetup('practice')}><Play size={20} /> Practice</button>
          <div className="duo"><button className="btn" onClick={() => go('settings')}><Cog size={16} /> Settings</button><button className="btn" onClick={() => go('stats')}><BarChart3 size={16} /> Statistics</button></div>
        </div>)}
    </div>
  );
}

export function SettingsScreen() {
  const go = useGame((s) => s.go);
  return <div className="screen menu"><div className="panel"><h2>Settings</h2><SettingsPanel /><div className="actions"><button className="btn primary" onClick={() => go('menu')}><ArrowLeft size={16} /> Back</button></div></div></div>;
}

export function StatsScreen() {
  const { stats: s, go, resetStats } = useGame();
  const rows = [['Matches vs Bot', s.matches], ['Wins', s.wins], ['Losses', s.losses], ['Win rate', s.matches ? Math.round((100 * s.wins) / s.matches) + '%' : '–'], ['Current streak', s.streak], ['Best streak', s.bestStreak], ['Two-player matches', s.twoPlayerMatches], ['Practice shots', s.practiceShots], ['Practice balls potted', s.practicePotted]];
  return (
    <div className="screen menu"><div className="panel"><h2>Statistics</h2>
      <table className="stats">{<tbody>{rows.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody>}</table>
      <div className="actions"><button className="btn ghost" onClick={resetStats}><RotateCcw size={16} /> Reset</button><button className="btn primary" onClick={() => go('menu')}><ArrowLeft size={16} /> Back</button></div></div></div>
  );
}

export function ResultScreen() {
  const { match: m, restart, exit, lastResult: r, startLevel } = useGame();
  if (!m) return null;
  const w = m.players[m.winner] ?? m.players[0];
  const lost = m.mode === 'bot' && m.winner !== 0;
  const next = m.level && r?.won && m.level < LEVEL_COUNT;
  return (
    <div className="screen menu"><div className="panel result">
      <Logo variant="icon" size={60} /><h2 className={lost ? 'defeat' : 'victory'}>{lost ? 'DEFEAT' : 'VICTORY'}</h2><p className="hint">{w.name} wins</p>
      {m.level && r && <><div className="rstars">{[1, 2, 3].map((i) => <Star key={i} size={34} className={i <= r.stars ? 'on' : ''} />)}</div><p className="hint">Level {m.level} vs {m.players[1].name} · +{r.gain} XP</p></>}
      <p className="hint">{m.rule === '8ball' ? '8-Ball' : '9-Ball'} · {m.level ? 'Campaign' : m.mode === 'bot' ? `vs Bot (${m.difficulty})` : 'Two player'}</p>
      <table className="stats"><thead><tr><th></th>{m.players.map((p) => <th key={p.name}>{p.name}</th>)}</tr></thead>
        <tbody>{[['Balls pocketed', 'potted'], ['Fouls', 'fouls'], ['Shots', 'shots']].map(([l, k]) => <tr key={k}><td>{l}</td>{m.players.map((p) => <td key={p.name}>{p[k]}</td>)}</tr>)}</tbody></table>
      <div className="actions"><button className="btn ghost" onClick={() => { if (m.level) location.hash = '#/levels'; exit(); }}><Home size={16} /> {m.level ? 'Levels' : 'Menu'}</button><button className="btn" onClick={restart}><RotateCcw size={16} /> {m.level ? 'Retry' : 'Play Again'}</button>
        {next && <button className="btn primary" onClick={() => startLevel(m.level + 1)}><Play size={16} /> Next level</button>}</div>
    </div></div>
  );
}
