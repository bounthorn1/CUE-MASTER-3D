import { R, L, W } from '../physics/world.js';

// Trace the cue ball from o along angle a: first ball hit (ghost-ball position) or cushion.
export function traceAim(balls, o, a) {
  const dx = Math.cos(a), dz = Math.sin(a);
  let best = Infinity, hit = null;
  for (const b of balls) {
    if (!b.on || b.id === 0) continue;
    const fx = b.x - o.x, fz = b.z - o.z, proj = fx * dx + fz * dz;
    if (proj <= 0) continue;
    const perp2 = fx * fx + fz * fz - proj * proj;
    if (perp2 >= 4 * R * R) continue;
    const t = proj - Math.sqrt(4 * R * R - perp2);
    if (t < best) { best = t; hit = b; }
  }
  let wall = Infinity;
  const lx = L / 2 - R, lz = W / 2 - R;
  if (dx > 1e-9) wall = Math.min(wall, (lx - o.x) / dx); else if (dx < -1e-9) wall = Math.min(wall, (-lx - o.x) / dx);
  if (dz > 1e-9) wall = Math.min(wall, (lz - o.z) / dz); else if (dz < -1e-9) wall = Math.min(wall, (-lz - o.z) / dz);
  if (wall < best) { best = wall; hit = null; }
  const end = { x: o.x + dx * best, z: o.z + dz * best };
  let tdir = null;
  if (hit) { const tx = hit.x - end.x, tz = hit.z - end.z, d = Math.hypot(tx, tz) || 1; tdir = { x: tx / d, z: tz / d, ball: hit }; }
  return { t: best, hit, end, tdir };
}
