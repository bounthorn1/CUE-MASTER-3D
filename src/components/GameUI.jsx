import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Pause, Play, RotateCcw, Home, Crosshair, Video, Camera, Eye } from 'lucide-react';
import { useGame } from '../store/useGame.js';
import { BallDot, SettingsPanel } from './Menus.jsx';
import { Modal, PowerMeter } from './ui.jsx';
import { groupOf } from '../game/rules/rules.js';

function Player({ i }) {
  const { m, onTable } = useGame(useShallow((st) => ({ m: st.match, onTable: st.onTable })));
  const p = m.players[i], active = m.cur === i && m.winner === null;
  const left = m.rule === '8ball' ? (p.group ? onTable.filter((id) => id && groupOf(id) === p.group) : []) : [];
  const eight = m.rule === '8ball' && p.group && !left.length && onTable.includes(8);
  return (
    <div className={`pcard ${active ? 'active' : ''} ${i ? 'right' : ''}`}>
      <div className="pname">{p.bot ? '🤖 ' : ''}{p.name}</div>
      <div className="psub">{m.mode === 'practice' ? `Potted ${p.potted} · Shots ${p.shots}` : m.rule === '8ball' ? (p.group ? `${p.group === 'solid' ? 'Solids' : 'Stripes'} · ${left.length} left` : 'Open table') : `Potted ${p.potted}`}</div>
      <div className="tray">{m.rule === '8ball' ? (eight ? <BallDot id={8} size={16} /> : left.map((id) => <BallDot key={id} id={id} size={16} />)) : null}</div>
    </div>
  );
}

export default function GameUI() {
  // aim changes at pointer-move rate are deliberately NOT subscribed to (HUD doesn't need them)
  const s = useGame(useShallow((st) => ({ match: st.match, phase: st.phase, power: st.power, cam: st.cam, paused: st.paused, toast: st.toast, onTable: st.onTable, settings: st.settings, togglePause: st.togglePause, setCam: st.setCam, setPower: st.setPower, shoot: st.shoot, restart: st.restart, exit: st.exit })));
  const { match: m, phase, power, cam, paused, toast } = s;
  useEffect(() => {
    // Keyboard: Enter = shoot now · hold Space = charge power, release = shoot (quick tap = shoot at slider power)
    let ch = null;
    const stopCharge = () => { if (ch) { clearInterval(ch.id); ch = null; } };
    const canAct = () => { const g = useGame.getState(); return g.screen === 'game' && g.match && !g.paused && g.phase === 'aim' && !g.match.players[g.match.cur].bot; };
    const k = (e) => {
      const g = useGame.getState(); if (g.screen !== 'game' || !g.match) return;
      const human = !g.match.players[g.match.cur].bot;
      if (e.key === 'Escape' || e.key === 'p') { stopCharge(); g.togglePause(); }
      else if (g.paused || !human) return;
      else if (e.key === ' ') {
        e.preventDefault(); if (e.repeat || ch || !canAct()) return;
        const t0 = performance.now(), p0 = g.power;
        ch = { t0, p0, id: setInterval(() => useGame.getState().setPower(0.05 + 0.95 * Math.min(1, (performance.now() - t0) / 1500)), 16) };
      }
      else if (e.key === 'Enter') { e.preventDefault(); if (g.phase === 'place') g.confirmPlace(); else g.shoot(); }
      else if (e.key === 'ArrowLeft') g.setAim(g.aim - (e.shiftKey ? 0.002 : 0.01));
      else if (e.key === 'ArrowRight') g.setAim(g.aim + (e.shiftKey ? 0.002 : 0.01));
      else if (e.key === 'ArrowUp') g.setPower(g.power + 0.05);
      else if (e.key === 'ArrowDown') g.setPower(g.power - 0.05);
      else if (e.key === 'c') g.setCam(g.cam === 'top' ? 'angle' : g.cam === 'angle' ? 'shot' : 'top');
    };
    const ku = (e) => {
      if (e.key !== ' ' || !ch) return;
      const { t0, p0 } = ch; stopCharge(); const g = useGame.getState();
      if (!canAct()) return;
      if (performance.now() - t0 < 150) g.setPower(p0);
      g.shoot();
    };
    window.addEventListener('keydown', k); window.addEventListener('keyup', ku); window.addEventListener('blur', stopCharge);
    return () => { stopCharge(); window.removeEventListener('keydown', k); window.removeEventListener('keyup', ku); window.removeEventListener('blur', stopCharge); };
  }, []);
  if (!m) return null;
  const me = m.players[m.cur], human = !me.bot, canShoot = phase === 'aim' && human && !paused;
  const status = phase === 'place' ? (human ? 'Ball in hand – drag to place the cue ball, release to confirm' : 'Bot is placing the cue ball…')
    : phase === 'moving' || phase === 'stroke' ? 'Balls in motion…' : phase === 'over' ? 'Match over'
      : human ? 'Drag on the table to aim · drag back from the cue ball to shoot (or: hold Space to charge, release to shoot · Enter = shoot)' : 'Bot is thinking…';
  return (
    <div className="hud">
      <div className="hud-top">
        <Player i={0} />
        <div className="center"><span className="badge">{m.level ? `LV ${m.level} · ` : ''}{m.rule === '8ball' ? '8-BALL' : '9-BALL'}</span><span className="turn">{m.mode === 'practice' ? 'Practice' : `${me.name}'s turn`}</span>
          <button className="icon" aria-label="Pause" onClick={s.togglePause}><Pause size={18} /></button></div>
        {m.players[1] ? <Player i={1} /> : <div className="pcard right ghostcard"><div className="pname">Unlimited practice</div><div className="psub">Table re-racks when cleared</div></div>}
      </div>
      {m.rule === '9ball' && <div className="nine">{s.onTable.filter((i) => i).map((id) => <BallDot key={id} id={id} size={20} />)}</div>}
      {toast && <div key={toast.id} className={`toast ${toast.kind}`}>{toast.text}</div>}
      <div className="status">{status}</div>
      <div className="hud-bottom">
        <div className="cams">
          <button className={`icon ${cam === 'top' ? 'on' : ''}`} title="Overhead" onClick={() => s.setCam('top')}><Eye size={18} /></button>
          <button className={`icon ${cam === 'angle' ? 'on' : ''}`} title="Angled 3D" onClick={() => s.setCam('angle')}><Video size={18} /></button>
          <button className={`icon ${cam === 'shot' ? 'on' : ''}`} title="Shot cam" onClick={() => s.setCam('shot')}><Camera size={18} /></button>
          <button className="icon" title="Reset camera" onClick={() => s.setCam(s.settings.camera)}><RotateCcw size={18} /></button>
        </div>
        <PowerMeter value={power} disabled={!canShoot} onChange={s.setPower} />
        <button className="btn primary shoot" disabled={!canShoot} onClick={s.shoot}><Crosshair size={18} /> Shoot</button>
      </div>
      {paused && (
        <Modal title="PAUSED"><SettingsPanel compact />
          <div className="actions col"><button className="btn primary" onClick={s.togglePause}><Play size={16} /> Resume</button><button className="btn" onClick={s.restart}><RotateCcw size={16} /> Restart match</button><button className="btn ghost" onClick={s.exit}><Home size={16} /> Exit to menu</button></div></Modal>)}
    </div>
  );
}
