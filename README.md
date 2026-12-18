# CUE MASTER 3D

> AIM. STRIKE. MASTER. — Every Shot Has a Strategy.

**Branding:** palette & fonts live in `src/styles/theme.css`; logo/app-icon/favicon assets in `public/branding/` (regenerate with `tools/make-brand.mjs`); reusable branded components in `src/components/ui.jsx`.

A browser-based 3D billiards game (8-Ball and 9-Ball) built with React, Vite and Three.js (react-three-fiber).
Runs as a **static web app** – no backend, database, accounts or paid APIs.

## Features
- 3D table (felt, wooden rails, cushions, 6 pockets, sights), glossy numbered balls (1–15 + cue ball), cue stick with draw-back / stroke animation, premium-lit room with soft shadows and reflections.
- Modes: **Player vs Bot** (easy / medium / hard), **Two Player local**, **Practice** – each in **8-Ball** or **9-Ball**.
- Real ball physics: fixed 480 Hz sub-stepping, ball-ball impulse collisions, cushion bounces, rolling friction, pocket capture, rolling-ball rotation, turn only passes when every ball has stopped.
- Rule engine with fouls, ball-in-hand, group assignment, break rules, 8-ball/9-ball win & loss conditions and a message for every foul.
- AI bot that plans real shots (ghost-ball method over every legal ball × pocket, path-clearance checks, cut-angle scoring, power estimate, difficulty-dependent aim error and shot-choice noise, own ball-in-hand placement) and plays them through the same physics and rules as a human.
- Three cameras (overhead, angled 3D, shot cam) with smooth transitions, reset, mouse-wheel zoom and responsive framing (portrait phones rotate the table).
- Sound effects + ambient music generated with WebAudio (no audio files, no licensing issues), volume sliders and mute.
- LocalStorage: audio / camera / game preferences, matches, wins, losses, streak, best streak, practice stats. Corrupt or missing data falls back to defaults.

## Install & run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in ./dist
npm run preview    # serve the production build
npm test           # headless engine + store tests (see below)
```
Requires Node 18+.

## Controls
| | Desktop | Mobile |
|---|---|---|
| Aim | Press + drag on the table (cue ball → pointer); the aim stays locked when you release. Arrow ← → fine-adjust (Shift = finer) | Touch / drag on the table |
| Power | Power slider, ↑ / ↓, or hold Space | Power slider |
| Shoot | Press near the cue ball, drag **back** (distance = power), release; **Enter** = shoot now; hold **Space** = charge power, release = shoot (quick tap shoots at the slider power); or the **Shoot** button | Same drag gesture, or **Shoot** button |
| Ball in hand | Move the mouse, click to drop (Enter confirms) | Drag, release to drop |
| Camera | Eye / Video / Camera buttons, `C` cycles, wheel zooms | Camera buttons |
| Pause | Esc or P | Pause button |

The page never scrolls during play (`touch-action: none`, `overflow: hidden`).

## Game rules (implemented ruleset)
Common: balls must stop before the turn is resolved; a foul gives the opponent **ball in hand anywhere on the table**; pocketing a legal ball lets you continue; a legal break is "a ball pocketed or ≥ 4 object balls reach a cushion", otherwise it is a foul.
Fouls: scratch, cue ball hits nothing, wrong first contact, no ball reaches a cushion (or is pocketed) after contact, illegal break.

**8-Ball** – open table after the break; the first legally pocketed ball assigns solids (1–7) or stripes (9–15). Hit your own group first (the 8 once your group is cleared). Pocketing the 8 early, or fouling while pocketing it, loses; pocketing it legally after clearing your group wins. 8 pocketed on the break = re-rack, same player breaks.
**9-Ball** – lowest numbered ball on the table must be hit first (combinations/caroms are fine as long as it is hit first). Legally pocketing the 9 at any time (including the break) wins; a 9 pocketed on a foul is re-spotted on the foot spot.
**Practice** – no fouls or penalties; a scratched cue ball is respotted; the table re-racks when cleared.

## AI bot
`src/game/ai/bot.js`. For every legal target ball and every pocket it computes the *ghost-ball* position, rejects thin cuts (> ~75°) and shots whose cue→ghost or ball→pocket line is blocked, scores the rest (straightness, distances), picks the best (medium/easy sometimes pick the 2nd/3rd best), estimates cue speed from the distances, then adds Gaussian aim error that grows with distance and cut angle (σ = 0.035 / 0.014 / 0.004 rad for easy / medium / hard). If no clean pot exists it plays the nearest legal ball. After a foul it evaluates a grid of cue-ball positions and places the ball where its best planned shot scores highest. The turn is animated (think → aim → draw back → stroke) and then simulated by the real engine.

## Architecture
```
src/
  game/physics/world.js    rack setup, fixed-step simulation, pockets, cushions, launch
  game/rules/rules.js      8-ball / 9-ball judging (pure)
  game/state/match.js      match state + shot application (pure)   turn.js  re-rack / re-spot side effects
  game/ai/bot.js           shot planning + ball-in-hand placement
  game/aiming/trace.js     aim line / ghost-ball tracing (HUD guide + reusable)
  store/useGame.js         Zustand store (screens, match, phases, stats, settings)
  components/              Scene (table, balls, cue, camera, input), Controller (game loop + bot), GameUI, Menus
  utils/                   storage.js (safe LocalStorage), audio.js (WebAudio)
  styles/app.css
tests/                     sim.test.mjs (engine), store.test.jsx (store + UI smoke)
```
Physics state lives in plain mutable objects outside React; React only re-renders on turn/phase changes, and the 3D scene reads physics in `useFrame`.

## Deploy on Vercel
1. Push the folder to a Git repo and import it in Vercel (framework preset **Vite** – `vercel.json` already sets `npm run build` and `dist`), or run `npx vercel` in the project folder.
2. No environment variables or backend needed. `base: './'` in `vite.config.js` keeps asset paths relative, so it also works on any static host.

## Tests
`npm test` runs (all against the real modules, in Node):
- physics: racks, break, momentum transfer, gradual pocketing, cushion bounce, stopping, no overlaps/NaN;
- rules: every foul type, group assignment, 8-ball win/loss, 9-ball win/re-spot, break rules;
- LocalStorage sanitising; 24 bot-vs-bot full games (12×8-ball, 12×9-ball); bot vs random-aim comparison;
- the Zustand store playing full bot, two-player and practice matches, fouls → ball-in-hand, pause/restart/exit, persistence; and rendering of every menu screen and the HUD.

## Known limitations
- **Physics engine:** the game uses its own deterministic 2D-plane billiard solver instead of Rapier. A general rigid-body engine is a poor fit for pool (restitution/friction tuning, jitter, and no pocket logic) and the custom solver is far more stable; `@react-three/rapier` is therefore not a dependency.
- No cue-ball spin / English / draw / follow / masse, no ball throw or cloth sliding friction; the cue always strikes the ball centre (no contact-point selector).
- After a foul the opponent gets ball-in-hand anywhere (also after a foul break); opening-break placement is fixed behind the head string.
- Pocket drop is a short animation, there is no ball return / tray rendering.
- The 3D rendering, touch handling and visual quality could **not** be verified in an automated browser in the build environment – see "Verification" in the delivery notes; please check on your device.
