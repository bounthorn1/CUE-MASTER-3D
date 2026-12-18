// Pure 2D-plane billiard physics (ball centres move on the table plane; 3D is render-only).
// Units: metres, seconds. Table playing surface 2.54 x 1.27 m (9-foot table), ball radius 28.6 mm.
export const R = 0.0286;
export const L = 2.54;
export const W = 1.27;
export const HEAD_X = -L / 4;
export const FOOT_X = L / 4;
export const MAX_V = 7.5; // cue ball speed at 100% power (m/s)
export const DT = 1 / 480; // fixed physics sub-step
export const FRIC = 0.55; // rolling deceleration (m/s^2) – cloth
const DAMP = 0.1; // speed-proportional damping (1/s)
const E_BALL = 0.96; // ball-ball restitution
const E_WALL = 0.72; // cushion restitution
const STOP_V = 0.004;

export const POCKETS = [
  [-L / 2, -W / 2, 0.072], [L / 2, -W / 2, 0.072], [-L / 2, W / 2, 0.072], [L / 2, W / 2, 0.072],
  [0, -W / 2 - 0.02, 0.066], [0, W / 2 + 0.02, 0.066],
].map(([x, z, r]) => ({ x, z, r }));

export const world = { balls: [], byId: {} };
// Shared per-shot state (kept outside React for speed)
export const shot = { ev: null, before: [], acc: 0, time: 0, pull: 0, pull0: 0, stroke: 0 };
export const newEv = () => ({ first: null, pocketed: [], railBalls: new Set(), railAfter: false });

const mk = (id, x, z) => ({ id, x, z, vx: 0, vz: 0, on: true, sink: 0, pocket: null });
const shuffle = (a, rng) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function rack(rule, rng = Math.random) {
  const gap = 2 * R + 0.0004, dx = gap * Math.cos(Math.PI / 6);
  const rows = rule === '9ball' ? [1, 2, 3, 2, 1] : [1, 2, 3, 4, 5];
  const pos = [];
  rows.forEach((c, r) => { for (let i = 0; i < c; i++) pos.push([FOOT_X + r * dx, (i - (c - 1) / 2) * gap]); });
  const ids = new Array(pos.length).fill(0);
  if (rule === '9ball') {
    ids[0] = 1; ids[4] = 9;
    const rest = shuffle([2, 3, 4, 5, 6, 7, 8], rng);
    for (let i = 0; i < ids.length; i++) if (!ids[i]) ids[i] = rest.pop();
  } else {
    const solids = shuffle([1, 2, 3, 4, 5, 6, 7], rng), stripes = shuffle([9, 10, 11, 12, 13, 14, 15], rng);
    ids[4] = 8;
    if (rng() < 0.5) { ids[10] = solids.pop(); ids[14] = stripes.pop(); } else { ids[10] = stripes.pop(); ids[14] = solids.pop(); }
    const rest = shuffle([...solids, ...stripes], rng);
    for (let i = 0; i < ids.length; i++) if (!ids[i]) ids[i] = rest.pop();
  }
  world.balls = [mk(0, HEAD_X, 0), ...pos.map(([x, z], i) => mk(ids[i], x, z))];
  world.byId = {};
  world.balls.forEach((b) => (world.byId[b.id] = b));
}

export const onIds = () => world.balls.filter((b) => b.on).map((b) => b.id);
export const allStopped = () => world.balls.every((b) => !b.on || (b.vx === 0 && b.vz === 0));
export const stopAll = () => world.balls.forEach((b) => { b.vx = 0; b.vz = 0; });

export function isFree(x, z, ignore = 0) {
  if (Math.abs(x) > L / 2 - R || Math.abs(z) > W / 2 - R) return false;
  return world.balls.every((b) => !b.on || b.id === ignore || Math.hypot(b.x - x, b.z - z) >= 2 * R + 0.001);
}

// Put a ball back on the table at (x,z) or the nearest free spot along +x / spiral.
export function respot(id, x, z) {
  const b = world.byId[id]; if (!b) return;
  let px = x, pz = z;
  if (!isFree(px, pz, id)) {
    outer: for (let r = 0.03; r < 1.2; r += 0.03) for (let a = 0; a < 6.28; a += 0.5) {
      const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
      if (isFree(cx, cz, id)) { px = cx; pz = cz; break outer; }
    }
  }
  Object.assign(b, { x: px, z: pz, vx: 0, vz: 0, on: true, sink: 0, pocket: null });
}

export function step(ev, dt = DT, snd) {
  const bs = world.balls;
  for (const b of bs) {
    if (!b.on) continue;
    const sp = Math.hypot(b.vx, b.vz);
    if (sp > 0) {
      const ns = sp - FRIC * dt - DAMP * sp * dt;
      if (ns < STOP_V) { b.vx = 0; b.vz = 0; } else { const k = ns / sp; b.vx *= k; b.vz *= k; }
    }
    b.x += b.vx * dt; b.z += b.vz * dt;
  }
  // ball-ball (equal mass, normal impulse)
  for (let i = 0; i < bs.length; i++) {
    const a = bs[i]; if (!a.on) continue;
    for (let j = i + 1; j < bs.length; j++) {
      const b = bs[j]; if (!b.on) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
      if (d2 >= 4 * R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ov = (2 * R - d) / 2;
      a.x -= nx * ov; a.z -= nz * ov; b.x += nx * ov; b.z += nz * ov;
      const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (vn < 0) {
        const jn = (-(1 + E_BALL) * vn) / 2;
        a.vx -= jn * nx; a.vz -= jn * nz; b.vx += jn * nx; b.vz += jn * nz;
        if (ev && ev.first === null) { if (a.id === 0) ev.first = b.id; else if (b.id === 0) ev.first = a.id; }
        snd && snd('ball', -vn);
      }
    }
  }
  const lx = L / 2 - R, lz = W / 2 - R;
  for (const b of bs) {
    if (!b.on) continue;
    for (const p of POCKETS) {
      if (Math.hypot(b.x - p.x, b.z - p.z) < p.r) {
        b.on = false; b.sink = 0; b.pocket = p; b.vx = 0; b.vz = 0;
        ev && ev.pocketed.push(b.id); snd && snd('pocket', 1); break;
      }
    }
    if (!b.on) continue;
    let hit = 0;
    if (b.x > lx) { b.x = lx; if (b.vx > 0) { hit = b.vx; b.vx = -b.vx * E_WALL; b.vz *= 0.985; } }
    else if (b.x < -lx) { b.x = -lx; if (b.vx < 0) { hit = -b.vx; b.vx = -b.vx * E_WALL; b.vz *= 0.985; } }
    if (b.z > lz) { b.z = lz; if (b.vz > 0) { hit = b.vz; b.vz = -b.vz * E_WALL; b.vx *= 0.985; } }
    else if (b.z < -lz) { b.z = -lz; if (b.vz < 0) { hit = -b.vz; b.vz = -b.vz * E_WALL; b.vx *= 0.985; } }
    if (hit) {
      if (ev) { if (b.id !== 0) ev.railBalls.add(b.id); if (ev.first !== null) ev.railAfter = true; }
      snd && snd('rail', hit);
    }
  }
}

export function launch(angle, power) {
  const cue = world.byId[0];
  const v = Math.max(0.3, Math.min(1, power)) * MAX_V;
  cue.vx = Math.cos(angle) * v; cue.vz = Math.sin(angle) * v;
  shot.ev = newEv(); shot.before = onIds(); shot.acc = 0; shot.time = 0;
}
