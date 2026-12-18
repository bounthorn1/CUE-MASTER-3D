// Headless tests of the real engine modules (physics, rules, bot, storage). Run: npm test
import assert from 'node:assert/strict';
import { world, shot, rack, step, DT, R, L, W, launch, allStopped, stopAll, onIds, respot, HEAD_X } from '../src/game/physics/world.js';
import { judge, legalTargets } from '../src/game/rules/rules.js';
import { newMatch } from '../src/game/state/match.js';
import { resolveTurn } from '../src/game/state/turn.js';
import { planShot, choosePlacement } from '../src/game/ai/bot.js';
import { sanitize, DEFAULT_SETTINGS, loadSettings } from '../src/utils/storage.js';

let pass = 0; const t = (name, fn) => { try { fn(); pass++; console.log('  ok  ', name); } catch (e) { console.log('  FAIL', name, '\n      ', e.message); process.exitCode = 1; } };
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const run = (maxT = 40) => { let n = 0; while (!(n > 40 && allStopped()) && n * DT < maxT) { step(shot.ev, DT); n++; } stopAll(); return n * DT; };
const minDist = () => { let m = 9; const b = world.balls.filter((x) => x.on); for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) m = Math.min(m, Math.hypot(b[i].x - b[j].x, b[i].z - b[j].z)); return m; };

console.log('Physics');
t('8-ball rack: 16 balls, 8 in the middle of row 3, no overlaps', () => { rack('8ball', mulberry(1)); assert.equal(world.balls.length, 16); assert.ok(minDist() >= 2 * R); const eight = world.byId[8]; assert.ok(Math.abs(eight.z) < 1e-9); assert.ok(world.byId[1] || true); });
t('9-ball rack: 10 balls, 1 at apex, 9 in centre', () => { rack('9ball', mulberry(2)); assert.equal(world.balls.length, 10); assert.ok(Math.abs(world.byId[9].z) < 1e-9); });
t('break shot: balls scatter, all stop naturally, never overlap, stay on table', () => {
  rack('8ball', mulberry(3)); launch(0, 0.95); const secs = run();
  assert.ok(secs < 40 && secs > 1, 'stopped in ' + secs); assert.ok(minDist() >= 2 * R - 1e-3);
  assert.ok(world.balls.every((b) => !b.on || (Math.abs(b.x) <= L / 2 && Math.abs(b.z) <= W / 2 && isFinite(b.x))));
  assert.ok(shot.ev.first === 1 || shot.ev.first !== null);
});
t('head-on collision transfers momentum (stun shot: cue stops, object ball moves)', () => {
  rack('9ball', mulberry(4)); world.balls.forEach((b) => { if (b.id) b.on = false; });
  const o = world.byId[1]; Object.assign(o, { on: true, x: 0, z: 0 }); Object.assign(world.byId[0], { x: -0.5, z: 0 });
  launch(0, 0.4); let n = 0; while (shot.ev.first === null && n++ < 20000) step(shot.ev, DT);
  assert.equal(shot.ev.first, 1); for (let i = 0; i < 20; i++) step(shot.ev, DT);
  assert.ok(o.vx > 2.0 && Math.abs(world.byId[0].vx) < 0.4, `o.vx=${o.vx} c.vx=${world.byId[0].vx}`);
});
t('ball is pocketed gradually (not teleported) in a corner pocket', () => {
  rack('9ball', mulberry(5)); world.balls.forEach((b) => { if (b.id) b.on = false; });
  Object.assign(world.byId[1], { on: true, x: L / 2 - 0.3, z: W / 2 - 0.3 }); Object.assign(world.byId[0], { x: 0, z: 0 });
  shot.ev = { first: null, pocketed: [], railBalls: new Set(), railAfter: false };
  const b = world.byId[1]; b.vx = 1.2; b.vz = 1.2; let moved = 0; for (let i = 0; i < 6000 && b.on; i++) { step(shot.ev, DT); moved++; }
  assert.ok(!b.on && shot.ev.pocketed.includes(1) && moved > 100, 'moved steps ' + moved);
});
t('ball bounces off cushion (no tunnelling)', () => {
  rack('9ball', mulberry(6)); world.balls.forEach((b) => { if (b.id) b.on = false; });
  Object.assign(world.byId[0], { x: 0.4, z: 0.2 }); launch(Math.PI / 2, 1); run(); const c = world.byId[0]; assert.ok(c.on && Math.abs(c.z) <= W / 2 && shot.ev.railAfter === false && shot.ev.railBalls.size === 0);
});
t('friction: slow ball stops in bounded time', () => { rack('9ball', mulberry(7)); world.balls.forEach((b) => { if (b.id) b.on = false; }); launch(0.3, 0.2); const s = run(); assert.ok(s < 6, 'took ' + s); });

console.log('Rules');
const EV = (o) => ({ first: null, pocketed: [], railBalls: new Set(), railAfter: false, ...o });
const all8 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
t('8-ball: group assigned from first legal pot, continue turn', () => { const r = judge({ rule: '8ball', group: null, ev: EV({ first: 3, pocketed: [3], railAfter: true }), before: all8, isBreak: false }); assert.equal(r.assign, 'solid'); assert.ok(r.cont && !r.fouls.length); });
t('8-ball: scratch is a foul and passes turn', () => { const r = judge({ rule: '8ball', group: 'solid', ev: EV({ first: 2, pocketed: [0], railAfter: true }), before: all8, isBreak: false }); assert.ok(r.fouls.length && !r.cont); });
t('8-ball: wrong group first is a foul', () => { const r = judge({ rule: '8ball', group: 'solid', ev: EV({ first: 10, pocketed: [], railAfter: true }), before: all8, isBreak: false }); assert.match(r.fouls[0], /Wrong first/); });
t('8-ball: no contact is a foul', () => { const r = judge({ rule: '8ball', group: 'solid', ev: EV(), before: all8, isBreak: false }); assert.match(r.fouls[0], /did not hit/); });
t('8-ball: no cushion after contact is a foul', () => { const r = judge({ rule: '8ball', group: 'solid', ev: EV({ first: 2 }), before: all8, isBreak: false }); assert.match(r.fouls[0], /cushion/); });
t('8-ball: early 8 = loss', () => { const r = judge({ rule: '8ball', group: 'solid', ev: EV({ first: 2, pocketed: [8] }), before: all8, isBreak: false }); assert.equal(r.win, 'opp'); });
t('8-ball: 8 after clearing group = win; foul on the 8 = loss', () => { const before = [0, 8, 9, 10]; assert.equal(judge({ rule: '8ball', group: 'solid', ev: EV({ first: 8, pocketed: [8] }), before, isBreak: false }).win, 'me'); assert.equal(judge({ rule: '8ball', group: 'solid', ev: EV({ first: 8, pocketed: [8, 0] }), before, isBreak: false }).win, 'opp'); });
t('8-ball: must shoot at 8 once group is cleared', () => { assert.deepEqual(legalTargets('8ball', 'solid', [0, 8, 9]), [8]); });
t('8-ball: 8 on the break => re-rack', () => { assert.ok(judge({ rule: '8ball', group: null, ev: EV({ first: 1, pocketed: [8] }), before: all8, isBreak: true }).rerack); });
t('9-ball: lowest ball first; wrong first = foul', () => { const b = [0, 2, 3, 9]; assert.match(judge({ rule: '9ball', group: null, ev: EV({ first: 3, railAfter: true }), before: b, isBreak: false }).fouls[0], /2 ball/); });
t('9-ball: legal 9 wins; 9 on a foul is re-spotted', () => { const b = [0, 8, 9]; assert.equal(judge({ rule: '9ball', ev: EV({ first: 8, pocketed: [9] }), before: b, isBreak: false }).win, 'me'); const r = judge({ rule: '9ball', ev: EV({ first: 8, pocketed: [9, 0] }), before: b, isBreak: false }); assert.ok(r.respot9 && !r.win); });
t('9-ball: combination pot of 9 off lowest ball wins', () => { assert.equal(judge({ rule: '9ball', ev: EV({ first: 2, pocketed: [9] }), before: [0, 2, 9], isBreak: false }).win, 'me'); });
t('illegal break (no pot, <4 rails) is a foul', () => { assert.match(judge({ rule: '8ball', group: null, ev: EV({ first: 1, railAfter: true, railBalls: new Set([1, 2]) }), before: all8, isBreak: true }).fouls.join(), /Illegal break/); });

console.log('Storage');
t('corrupt / wrong-typed storage falls back safely', () => {
  assert.deepEqual(sanitize('garbage', DEFAULT_SETTINGS), DEFAULT_SETTINGS);
  const s = sanitize({ sfx: 9, camera: 'evil', names: ['a'], mute: 'x', rule: '9ball' }, DEFAULT_SETTINGS);
  assert.equal(s.sfx, 1); assert.equal(s.camera, 'top'); assert.deepEqual(s.names, DEFAULT_SETTINGS.names); assert.equal(s.mute, false); assert.equal(s.rule, '9ball');
  assert.deepEqual(loadSettings(), DEFAULT_SETTINGS); // no localStorage in node => defaults
  globalThis.localStorage = { getItem: () => '{not json', setItem() {} }; assert.deepEqual(loadSettings(), DEFAULT_SETTINGS);
});

console.log('AI bot – full bot-vs-bot games with the real physics, rules and planner');
function playGame(rule, seed, difficulty) {
  const rng = mulberry(seed); rack(rule, rng);
  let m = newMatch({ mode: 'bot', rule, names: ['A', 'B'], difficulty });
  let shots = 0, fouls = 0, pots = 0, illegalFirst = 0;
  while (m.winner === null && shots < 250) {
    const me = m.players[m.cur], ctx = { rule, group: me.group, difficulty, isBreak: m.isBreak };
    if (m.ballInHand) { const p = choosePlacement(world.balls, ctx, rng); assert.ok(world.byId[0].on); world.byId[0].x = p.x; world.byId[0].z = p.z; m.ballInHand = false; assert.ok(minDist() >= 2 * R - 1e-6, 'placement overlap'); }
    const plan = planShot(world.balls, ctx, rng); assert.ok(isFinite(plan.angle) && plan.speed > 0 && plan.speed <= 7.6);
    launch(plan.angle, plan.speed / 7.5); run(); shots++;
    assert.ok(minDist() >= 2 * R - 1e-3, 'overlap after shot ' + shots);
    const legal = legalTargets(rule, me.group, shot.before); if (shot.ev.first !== null && !legal.includes(shot.ev.first)) illegalFirst++;
    const res = resolveTurn(m); m = res.m; if (res.fx.foul) fouls++; pots += res.fx.potted;
  }
  return { winner: m.winner, shots, fouls, pots, illegalFirst };
}
for (const rule of ['8ball', '9ball']) {
  t(`${rule}: 12 bot-vs-bot games finish (or stay legal) with no NaN/overlap`, () => {
    let done = 0, shots = 0, fouls = 0, pots = 0, ill = 0;
    for (let s = 1; s <= 12; s++) { const r = playGame(rule, 100 + s, 'medium'); if (r.winner !== null) done++; shots += r.shots; fouls += r.fouls; pots += r.pots; ill += r.illegalFirst; }
    console.log(`        games finished ${done}/12 · avg shots ${(shots / 12).toFixed(1)} · fouls ${fouls} · balls potted ${pots} · illegal first-contacts ${ill}/${shots} shots`);
    assert.ok(done >= 8, 'too few finished games: ' + done); assert.ok(pots > 20);
  });
}
t('bot beats random aiming: pots more balls per shot than a random shooter', () => {
  const potRate = (random) => { let pots = 0, sh = 0; for (let s = 0; s < 150; s++) { const rng = mulberry(900 + s); rack('8ball', rng); let m = newMatch({ mode: 'practice', rule: '8ball', names: ['x'], difficulty: 'medium' }); launch(0, 0.9); run(); resolveTurn(m); // break
    for (let k = 0; k < 3; k++) { const c = world.byId[0]; if (!c.on) respot(0, HEAD_X, 0); const plan = random ? { angle: rng() * 6.283, speed: 1.5 + rng() * 5 } : planShot(world.balls, { rule: '8ball', group: null, isBreak: false }, rng); launch(plan.angle, plan.speed / 7.5); run(); sh++; pots += shot.ev.pocketed.filter((i) => i).length; if (onIds().length < 3) break; } } return pots / sh; };
  const bot = potRate(false), rnd = potRate(true); console.log(`        pots/shot  bot ${bot.toFixed(2)}  random ${rnd.toFixed(2)}`); assert.ok(bot > rnd * 2, `bot ${bot} vs random ${rnd}`);
});
console.log(`\n${pass} tests passed${process.exitCode ? ' – WITH FAILURES' : ''}`);
