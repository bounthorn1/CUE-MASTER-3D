import { judge } from '../rules/rules.js';

export function newMatch({ mode, rule, names, difficulty, level, sigma, opp }) {
  const mk = (name, bot = false) => ({ name, bot, group: null, potted: 0, fouls: 0, shots: 0 });
  const players = mode === 'practice' ? [mk(names[0])]
    : [mk(names[0]), mode === 'bot' ? mk(opp || `Bot (${difficulty})`, true) : mk(names[1])];
  return { mode, rule, difficulty, level, sigma, players, cur: 0, isBreak: mode !== 'practice', winner: null, ballInHand: false };
}

// Apply a finished shot to the match. Returns the new match + side effects for the caller (re-rack, re-spots, messages).
export function applyShot(m, ev, before) {
  const n = { ...m, players: m.players.map((p) => ({ ...p })) };
  const me = n.players[n.cur];
  const fx = { messages: [], foul: false, rerack: false, respot9: false, respotCue: false, potted: ev.pocketed.filter((i) => i !== 0).length };
  me.shots++;
  if (m.mode === 'practice') {
    me.potted += fx.potted;
    if (ev.pocketed.includes(0)) { fx.respotCue = true; fx.messages.push('Cue ball pocketed – respotted (no penalty in practice)'); }
    n.isBreak = false; n.ballInHand = false;
    return { m: n, fx };
  }
  const r = judge({ rule: m.rule, group: me.group, ev, before, isBreak: m.isBreak });
  if (r.rerack) { fx.rerack = true; fx.messages.push('8-ball pocketed on the break – table re-racked, same player breaks'); return { m: n, fx }; }
  me.potted += r.obj.length;
  if (r.assign) {
    me.group = r.assign; n.players[1 - n.cur].group = r.assign === 'solid' ? 'stripe' : 'solid';
    fx.messages.push(`${me.name} has ${r.assign === 'solid' ? 'solids (1–7)' : 'stripes (9–15)'}`);
  }
  n.isBreak = false;
  if (r.fouls.length) { me.fouls++; fx.foul = true; fx.messages.unshift('FOUL: ' + r.fouls.join('; ')); }
  if (r.respot9) { fx.respot9 = true; fx.messages.push('9-ball re-spotted'); }
  if (r.win) {
    n.winner = r.win === 'me' ? n.cur : 1 - n.cur; n.ballInHand = false;
    fx.messages.push(`${n.players[n.winner].name} wins – ${r.win === 'me' ? me.name : me.name} ${r.reason}`);
  } else {
    if (!r.cont) n.cur = 1 - n.cur;
    n.ballInHand = r.fouls.length > 0;
    const nx = n.players[n.cur];
    fx.messages.push(r.cont ? `${nx.name} continues` : `${nx.name}'s turn${n.ballInHand ? ' – ball in hand' : ''}`);
  }
  return { m: n, fx };
}
