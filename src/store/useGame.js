import { create } from 'zustand';
import { world, shot, rack, onIds, launch } from '../game/physics/world.js';
import { newMatch } from '../game/state/match.js';
import { resolveTurn } from '../game/state/turn.js';
import { legalTargets } from '../game/rules/rules.js';
import { LEVELS, starsFor, xpFor } from '../game/levels.js';
import { loadProgress, saveProgress, loadSettings, saveSettings, loadStats, saveStats, sanitize, DEFAULT_SETTINGS } from '../utils/storage.js';
import { play, setAudio, startMusic } from '../utils/audio.js';

let toastId = 0;
const nearestTargetAngle = (m) => {
  const cue = world.byId[0], me = m.players[m.cur];
  const ids = legalTargets(m.rule, me.group, onIds());
  const t = world.balls.filter((b) => b.on && ids.includes(b.id)).sort((a, b) => Math.hypot(a.x - cue.x, a.z - cue.z) - Math.hypot(b.x - cue.x, b.z - cue.z))[0];
  return t ? Math.atan2(t.z - cue.z, t.x - cue.x) : 0;
};

export const useGame = create((set, get) => {
  const settings = loadSettings();
  setAudio(settings);
  const say = (text, kind = 'info') => set({ toast: { text, kind, id: ++toastId } });
  return {
    screen: 'menu', settings, stats: loadStats(), match: null, cfg: null, progress: loadProgress(), lastResult: null, phase: 'aim', aim: 0, power: 0.55,
    cam: settings.camera, paused: false, toast: null, onTable: [],

    go: (screen) => set({ screen }),
    setSettings: (p) => { const s = sanitize({ ...get().settings, ...p }, DEFAULT_SETTINGS); saveSettings(s); setAudio(s); set({ settings: s }); },
    resetStats: () => { const s = sanitize(null, { matches: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, twoPlayerMatches: 0, practiceShots: 0, practicePotted: 0 }); saveStats(s); set({ stats: s }); },

    startMatch: (cfg) => {
      rack(cfg.rule);
      const m = newMatch(cfg);
      if (!cfg.level) get().setSettings({ rule: cfg.rule, difficulty: cfg.difficulty, names: cfg.names });
      set({ screen: 'game', cfg, lastResult: null, match: m, phase: 'aim', aim: 0, power: 0.55, paused: false, cam: get().settings.camera, onTable: onIds() });
      say(cfg.mode === 'practice' ? 'Practice – no penalties' : `${m.players[0].name} to break`);
      startMusic();
    },
    startLevel: (n) => { const L = LEVELS[n - 1]; if (L) get().startMatch({ mode: 'bot', rule: L.rule, difficulty: L.difficulty, sigma: L.sigma, opp: L.opp, level: n, names: [get().settings.names[0], ''] }); },
    restart: () => get().startMatch(get().cfg),
    exit: () => set({ screen: 'menu', match: null, paused: false }),
    togglePause: () => { if (get().screen === 'game' && get().phase !== 'over') set({ paused: !get().paused }); },
    setAim: (a) => set({ aim: a }),
    setPower: (p) => set({ power: Math.min(1, Math.max(0.05, p)) }),
    setCam: (cam) => { set({ cam }); if (cam !== get().settings.camera) get().setSettings({ camera: cam }); },

    shoot: () => {
      if (get().phase !== 'aim' || get().paused) return;
      shot.pull0 = 0.03 + get().power * 0.2; shot.pull = shot.pull0; shot.stroke = 0;
      set({ phase: 'stroke' });
    },
    launchShot: () => { const g = get(); launch(g.aim, g.power); play('cue', g.power); set({ phase: 'moving' }); },
    confirmPlace: () => { const m = get().match; set({ phase: 'aim', aim: nearestTargetAngle(m), match: { ...m, ballInHand: false } }); },

    finishShot: () => {
      const g = get();
      const { m, fx } = resolveTurn(g.match);
      const stats = { ...g.stats };
      if (m.mode === 'practice') { stats.practiceShots += 1; stats.practicePotted += fx.potted; saveStats(stats); }
      if (fx.messages.length) say(fx.messages.join(' · '), fx.foul ? 'foul' : 'info');
      const base = { match: m, onTable: onIds(), stats };
      if (m.winner !== null) {
        const humanWon = m.mode === 'bot' ? m.winner === 0 : true;
        if (m.mode === 'bot') { stats.matches++; if (humanWon) { stats.wins++; stats.streak++; stats.bestStreak = Math.max(stats.bestStreak, stats.streak); } else { stats.losses++; stats.streak = 0; } }
        else stats.twoPlayerMatches++;
        let lastResult = null;
        if (m.level) {
          const won = m.winner === 0, stars = won ? starsFor(m.players[0].fouls) : 0, gain = xpFor(m.level, won, stars);
          const prog = { stars: { ...g.progress.stars }, xp: g.progress.xp + gain };
          if (stars > (prog.stars[m.level] || 0)) prog.stars[m.level] = stars;
          saveProgress(prog); lastResult = { won, stars, gain }; base.progress = prog;
        }
        saveStats(stats); play(humanWon ? 'win' : 'lose');
        set({ ...base, lastResult, phase: 'over' });
        setTimeout(() => { if (get().match === m) set({ screen: 'result' }); }, 1800);
        return;
      }
      const cur = m.players[m.cur];
      set({ ...base, phase: m.ballInHand ? 'place' : 'aim', aim: cur.bot ? get().aim : nearestTargetAngle(m) });
      if (m.mode !== 'practice') play('turn');
    },
  };
});
