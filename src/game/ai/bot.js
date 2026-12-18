import { R, L, W, POCKETS, FOOT_X, HEAD_X, FRIC } from '../physics/world.js';
import { legalTargets } from '../rules/rules.js';

// Aim error (radians, 1-sigma) per difficulty. MEDIUM is the spec'd default.
const SIGMA = { easy: 0.035, medium: 0.014, hard: 0.004 };
const gauss = (rng) => Math.sqrt(-2 * Math.log(rng() || 1e-9)) * Math.cos(6.2832 * rng());
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1);
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
const clear = (balls, ax, az, bx, bz, ignore, minD) =>
  balls.every((b) => !b.on || ignore.includes(b.id) || segDist(b.x, b.z, ax, az, bx, bz) >= minD);

// Plan a shot: choose a legal target + pocket (ghost-ball method), then aim angle and cue speed.
// Returns { angle, speed, score, targetId, pocket }.
export function planShot(balls, ctx, rng = Math.random) {
  const { rule, group, difficulty = 'medium', isBreak } = ctx;
  const cue = balls.find((b) => b.id === 0);
  const onIds = balls.filter((b) => b.on).map((b) => b.id);
  const sigma = ctx.sigma ?? SIGMA[difficulty] ?? SIGMA.medium;
  if (isBreak) {
    const apex = balls.find((b) => b.id !== 0 && b.on && Math.abs(b.x - FOOT_X) < 0.01 && Math.abs(b.z) < 0.01) || { x: FOOT_X, z: 0 };
    return { angle: Math.atan2(apex.z - cue.z, apex.x - cue.x) + gauss(rng) * sigma * 0.6, speed: 6.4 + rng() * 0.6, score: 0, targetId: 1, pocket: null };
  }
  const targets = legalTargets(rule, group, onIds);
  const cands = [];
  for (const t of balls) {
    if (!t.on || !targets.includes(t.id)) continue;
    for (const p of POCKETS) {
      const ax = p.x - Math.sign(p.x) * (Math.abs(p.x) > 0.1 ? 0.03 : 0), az = p.z - Math.sign(p.z) * 0.03;
      const tx = ax - t.x, tz = az - t.z, d2 = Math.hypot(tx, tz) || 1e-9;
      const ux = tx / d2, uz = tz / d2;
      const gx = t.x - ux * 2 * R, gz = t.z - uz * 2 * R;
      const cd = Math.hypot(gx - cue.x, gz - cue.z);
      if (cd < 1e-3 || Math.abs(gx) > L / 2 - R + 0.002 || Math.abs(gz) > W / 2 - R + 0.002) continue;
      const cux = (gx - cue.x) / cd, cuz = (gz - cue.z) / cd, cos = cux * ux + cuz * uz;
      if (cos < 0.25) continue; // too thin a cut
      if (!clear(balls, cue.x, cue.z, gx, gz, [0, t.id], 2 * R * 0.98)) continue;
      if (!clear(balls, t.x, t.z, ax, az, [0, t.id], 2 * R * 0.95)) continue;
      cands.push({ angle: Math.atan2(cuz, cux), cd, d2, cos, score: cos * 2 - (cd + d2) * 0.6, targetId: t.id, pocket: p });
    }
  }
  let pick;
  if (cands.length) {
    cands.sort((a, b) => b.score - a.score);
    // Medium/easy sometimes settle for the 2nd/3rd best line (imperfect shot selection)
    const r = rng(), top = cands.slice(0, 3);
    const w = difficulty === 'hard' ? [1, 0, 0] : difficulty === 'easy' ? [0.4, 0.3, 0.3] : [0.65, 0.22, 0.13];
    pick = top[r < w[0] || top.length < 2 ? 0 : r < w[0] + w[1] || top.length < 3 ? 1 : 2];
  } else {
    // No clean pot: hit the nearest legal ball safely (still a legal first contact)
    const legal = balls.filter((b) => b.on && targets.includes(b.id)).sort((a, b) => Math.hypot(a.x - cue.x, a.z - cue.z) - Math.hypot(b.x - cue.x, b.z - cue.z));
    const t = legal[0];
    if (!t) return { angle: 0, speed: 2, score: -99, targetId: null, pocket: null };
    const cd = Math.hypot(t.x - cue.x, t.z - cue.z);
    pick = { angle: Math.atan2(t.z - cue.z, t.x - cue.x), cd, d2: 0.5, cos: 1, score: -10, targetId: t.id, pocket: null };
  }
  const err = gauss(rng) * sigma * (1 + pick.cd * 0.6 + (1 - pick.cos) * 1.5);
  const base = Math.sqrt(2 * FRIC * (pick.cd + pick.d2 * 1.8)) * 1.25 + 0.6;
  const speed = clamp(base, 1.8, 7) * (1 + (rng() - 0.5) * (difficulty === 'hard' ? 0.05 : 0.18));
  return { angle: pick.angle + err, speed, score: pick.score, targetId: pick.targetId, pocket: pick.pocket };
}

// Ball in hand: evaluate a grid of cue positions and keep the one with the best planned shot.
export function choosePlacement(balls, ctx, rng = Math.random) {
  const cue = balls.find((b) => b.id === 0);
  const ox = cue.x, oz = cue.z;
  let best = { x: HEAD_X, z: 0, score: -Infinity };
  for (let x = -L / 2 + 0.1; x < L / 2 - 0.1; x += 0.14) for (let z = -W / 2 + 0.1; z < W / 2 - 0.1; z += 0.14) {
    if (balls.some((b) => b.on && b.id !== 0 && Math.hypot(b.x - x, b.z - z) < 2.4 * R)) continue;
    cue.x = x; cue.z = z;
    const s = planShot(balls, { ...ctx, isBreak: false, difficulty: 'hard', sigma: undefined }, () => 0.5).score;
    if (s > best.score) best = { x, z, score: s };
  }
  cue.x = ox; cue.z = oz;
  if (!isFinite(best.score)) best = { x: HEAD_X, z: 0 };
  return best;
}
