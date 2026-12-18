// Documented ruleset (see README "Game rules"). Pure functions – no rendering, no physics.
export const groupOf = (id) => (id === 8 ? 'eight' : id < 8 ? 'solid' : 'stripe');
const own = (g, ids) => ids.filter((i) => i !== 0 && groupOf(i) === g);

// Which balls may the cue ball legally touch first?
export function legalTargets(rule, group, onIds) {
  const obj = onIds.filter((i) => i !== 0);
  if (!obj.length) return [];
  if (rule === '9ball') return [Math.min(...obj)];
  if (!group) { const o = obj.filter((i) => i !== 8); return o.length ? o : obj; }
  const mine = own(group, obj);
  return mine.length ? mine : obj.includes(8) ? [8] : obj;
}

// Judge a finished shot. ev = {first, pocketed[], railBalls:Set, railAfter}; before = ids on table before the shot.
export function judge({ rule, group, ev, before, isBreak }) {
  const obj = ev.pocketed.filter((i) => i !== 0);
  const scratch = ev.pocketed.includes(0);
  const fouls = [];
  if (scratch) fouls.push('Scratch – the cue ball was pocketed');
  const legal = legalTargets(rule, group, before);
  if (ev.first === null) fouls.push('The cue ball did not hit any ball');
  else if (!legal.includes(ev.first)) {
    fouls.push(rule === '9ball' ? `Wrong first contact – the ${legal[0]} ball must be hit first`
      : group ? 'Wrong first contact – hit your own group first'
        : 'Wrong first contact – the 8-ball cannot be hit first on an open table');
  }
  if (!fouls.length && !obj.length && !ev.railAfter) fouls.push('No ball reached a cushion after contact');
  if (isBreak && !obj.length && ev.railBalls.size < 4) fouls.push('Illegal break – no ball pocketed and fewer than 4 balls reached a cushion');
  const r = { fouls, obj, scratch, win: null, assign: null, cont: false, rerack: false, respot9: false, reason: '' };
  if (rule === '8ball') {
    if (obj.includes(8)) {
      if (isBreak) { r.rerack = true; return r; }
      const left = group ? own(group, before).length : 1;
      if (group && left === 0 && !fouls.length) { r.win = 'me'; r.reason = 'pocketed the 8-ball legally'; }
      else { r.win = 'opp'; r.reason = left ? 'pocketed the 8-ball too early' : 'fouled while pocketing the 8-ball'; }
    } else {
      if (!group && !isBreak && !fouls.length) { const f = obj.find((i) => i !== 8); if (f) r.assign = groupOf(f); }
      const g = group || r.assign;
      r.cont = !fouls.length && (g ? obj.some((i) => groupOf(i) === g) : obj.length > 0);
    }
  } else {
    if (obj.includes(9)) { if (fouls.length) r.respot9 = true; else { r.win = 'me'; r.reason = 'pocketed the 9-ball'; } }
    r.cont = !fouls.length && !r.win && obj.length > 0;
  }
  return r;
}
