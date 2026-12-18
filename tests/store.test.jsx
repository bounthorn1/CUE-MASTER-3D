// Store + UI smoke test (no WebGL available in Node): drives the real Zustand store through full matches
// using the same physics/rules/bot modules, and renders every non-3D screen.
import assert from 'node:assert/strict';
import React from 'react';
import TR, { act } from 'react-test-renderer';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.window = { addEventListener() {}, removeEventListener() {} };
const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
const { useGame } = await import('../src/store/useGame.js');
const { world, shot, step, DT, allStopped, stopAll, onIds, R } = await import('../src/game/physics/world.js');
const { planShot, choosePlacement } = await import('../src/game/ai/bot.js');
const { MainMenu, SettingsScreen, StatsScreen, ResultScreen } = await import('../src/components/Menus.jsx');
const GameUI = (await import('../src/components/GameUI.jsx')).default;
let pass = 0; const t = (n, f) => { try { f(); pass++; console.log('  ok  ', n); } catch (e) { console.log('  FAIL', n, '\n     ', e.message); process.exitCode = 1; } };
const G = () => useGame.getState();
const settle = () => { let n = 0; while (!(n > 40 && allStopped()) && n < 480 * 40) { step(shot.ev, DT); n++; } stopAll(); };
// Play one full turn through the store API exactly as the Controller does (bot plan => shoot => stroke => launch => physics => finish)
function turn(difficulty = 'medium') {
  const g = G(), m = g.match, me = m.players[m.cur];
  if (g.phase === 'place') { const p = choosePlacement(world.balls, { rule: m.rule, group: me.group, difficulty }); world.byId[0].x = p.x; world.byId[0].z = p.z; g.confirmPlace(); }
  const pl = planShot(world.balls, { rule: m.rule, group: me.group, difficulty, isBreak: G().match.isBreak });
  G().setAim(pl.angle); G().setPower(pl.speed / 7.5); G().shoot(); assert.equal(G().phase, 'stroke'); G().launchShot(); assert.equal(G().phase, 'moving'); settle(); G().finishShot();
}

console.log('Store flows');
t('bot match (8-ball): plays legal turns until a winner, stats + result persisted', () => {
  G().startMatch({ mode: 'bot', rule: '8ball', difficulty: 'medium', names: ['Ann', 'B'] });
  assert.equal(G().screen, 'game'); assert.equal(G().onTable.length, 16);
  let n = 0; while (G().phase !== 'over' && n++ < 300) turn();
  assert.equal(G().phase, 'over'); assert.ok(G().match.winner === 0 || G().match.winner === 1);
  assert.equal(G().stats.matches, 1); assert.equal(G().stats.wins + G().stats.losses, 1);
  assert.ok(JSON.parse(mem['realpool3d.stats.v1']).matches === 1, 'stats persisted');
});
t('two-player 9-ball: turns alternate/continue, a winner is produced, two-player counter increments', () => {
  G().startMatch({ mode: 'two', rule: '9ball', difficulty: 'medium', names: ['P1', 'P2'] });
  assert.equal(G().match.players[1].name, 'P2'); let n = 0, switches = 0, last = 0;
  while (G().phase !== 'over' && n++ < 300) { turn(); if (G().match.cur !== last) { switches++; last = G().match.cur; } }
  assert.equal(G().phase, 'over'); assert.ok(switches > 0); assert.equal(G().stats.twoPlayerMatches, 1);
});
t('practice: no winner / no fouls, cue scratch is respotted, stats count shots', () => {
  const before = G().stats.practiceShots; G().startMatch({ mode: 'practice', rule: '8ball', difficulty: 'medium', names: ['Me', 'x'] });
  for (let i = 0; i < 25; i++) turn(); assert.equal(G().match.winner, null); assert.equal(G().match.players[0].fouls, 0); assert.ok(world.byId[0].on);
  assert.equal(G().stats.practiceShots - before, 25);
});
t('foul gives ball-in-hand to the opponent (place phase) and cue ball is on the table', () => {
  G().startMatch({ mode: 'two', rule: '8ball', difficulty: 'medium', names: ['P1', 'P2'] }); const cue = world.byId[0];
  G().setAim(Math.PI); G().setPower(0.2); G().shoot(); G().launchShot(); settle(); G().finishShot(); // shoots away from the rack: no contact => foul
  assert.equal(G().phase, 'place'); assert.equal(G().match.cur, 1); assert.ok(/FOUL/.test(G().toast.text)); assert.ok(cue.on);
  G().confirmPlace(); assert.equal(G().phase, 'aim');
});
t('pause blocks shooting; restart re-racks; exit returns to menu', () => {
  G().startMatch({ mode: 'practice', rule: '9ball', difficulty: 'medium', names: ['a', 'b'] }); G().togglePause(); G().shoot(); assert.equal(G().phase, 'aim'); G().togglePause();
  G().restart(); assert.equal(onIds().length, 10); G().exit(); assert.equal(G().screen, 'menu');
});
t('settings persist, clamp and reject garbage', () => {
  G().setSettings({ sfx: 5, camera: 'angle', mute: true }); const s = JSON.parse(mem['realpool3d.settings.v1']); assert.equal(s.sfx, 1); assert.equal(s.camera, 'angle'); assert.equal(s.mute, true);
  G().setSettings({ camera: 'nope' }); assert.equal(G().settings.camera, 'top');
});

console.log('UI render (react-test-renderer, no WebGL)');
const html = (el) => { let r; act(() => { r = TR.create(el); }); const out = JSON.stringify(r.toJSON()); r.unmount(); return out; };
t('main menu renders all entries', () => { const h = html(<MainMenu />); for (const s of ['Play vs Bot', 'Two Player', 'Practice', 'Settings', 'Statistics']) assert.ok(h.includes(s), s); });
t('settings + stats screens render', () => { assert.ok(html(<SettingsScreen />).includes('Sound effects')); assert.ok(html(<StatsScreen />).includes('Best streak')); });
t('in-game HUD + result screen render with a live match', () => {
  G().startMatch({ mode: 'bot', rule: '8ball', difficulty: 'medium', names: ['Zed', 'B'] });
  const h = html(<GameUI />); for (const s of ['Zed', 'Bot (medium)', '8-BALL', 'Shoot', 'Power']) assert.ok(h.includes(s), s);
  G().startMatch({ mode: 'practice', rule: '9ball', difficulty: 'medium', names: ['Zed', 'B'] }); assert.ok(html(<GameUI />).includes('9-BALL'));
  G().startMatch({ mode: 'two', rule: '8ball', difficulty: 'medium', names: ['Zed', 'Yan'] }); assert.ok(html(<ResultScreen />).includes('wins'));
});
console.log(`\n${pass} store/UI tests passed${process.exitCode ? ' – WITH FAILURES' : ''}`);
process.exit(process.exitCode || 0);
