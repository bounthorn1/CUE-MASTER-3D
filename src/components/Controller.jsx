import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { world, shot, step, DT, MAX_V, allStopped, stopAll, onIds, isFree } from '../game/physics/world.js';
import { planShot, choosePlacement } from '../game/ai/bot.js';
import { useGame } from '../store/useGame.js';
import { play } from '../utils/audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const snd = (type, v) => play(type, v);

// Game loop: stroke animation, fixed-step physics while balls move, shot resolution, bot turns.
export default function Controller() {
  const bot = useRef({ phase: '', stage: 0, t: 0, plan: null, a0: 0 });
  useFrame((_, delta) => {
    const g = useGame.getState();
    if (g.screen !== 'game' || !g.match || g.paused) return;
    const dt = Math.min(delta, 0.05), m = g.match, me = m.players[m.cur], b = bot.current;
    if (g.phase !== b.phase) Object.assign(b, { phase: g.phase, stage: 0, t: 0, plan: null });
    b.t += dt;
    if (g.phase === 'aim' && me.bot) {
      if (b.stage === 0 && b.t > 0.9) {
        b.plan = planShot(world.balls, { rule: m.rule, group: me.group, difficulty: m.difficulty, sigma: m.sigma, isBreak: m.isBreak, onIds: onIds() });
        Object.assign(b, { stage: 1, t: 0, a0: g.aim });
      } else if (b.stage === 1) {
        const k = Math.min(1, b.t / 0.7); g.setAim(b.a0 + wrap(b.plan.angle - b.a0) * ease(k)); if (k >= 1) Object.assign(b, { stage: 2, t: 0 });
      } else if (b.stage === 2) {
        const tp = clamp(b.plan.speed / MAX_V, 0.08, 1), k = Math.min(1, b.t / 0.8); g.setPower(0.05 + (tp - 0.05) * ease(k)); if (k >= 1) Object.assign(b, { stage: 3, t: 0 });
      } else if (b.stage === 3 && b.t > 0.25) { b.stage = 4; g.shoot(); }
    } else if (g.phase === 'place' && me.bot) {
      if (b.stage === 0 && b.t > 0.8) {
        const p = choosePlacement(world.balls, { rule: m.rule, group: me.group, difficulty: m.difficulty, sigma: m.sigma, onIds: onIds() });
        const cue = world.byId[0]; if (isFree(p.x, p.z, 0)) { cue.x = p.x; cue.z = p.z; } Object.assign(b, { stage: 1, t: 0 });
      } else if (b.stage === 1 && b.t > 0.4) { b.stage = 2; g.confirmPlace(); }
    } else if (g.phase === 'stroke') {
      shot.stroke += dt; const k = Math.min(1, shot.stroke / 0.13); shot.pull = shot.pull0 * (1 - k * k);
      if (k >= 1) g.launchShot();
    } else if (g.phase === 'moving') {
      shot.acc += dt; let n = 0;
      while (shot.acc >= DT && n < 100) { step(shot.ev, DT, snd); shot.acc -= DT; n++; }
      shot.time += dt;
      if ((shot.time > 0.3 && allStopped()) || shot.time > 30) { stopAll(); g.finishShot(); }
    }
  });
  return null;
}
