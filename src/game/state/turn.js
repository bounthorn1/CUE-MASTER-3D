import { world, shot, rack, respot, FOOT_X, HEAD_X, onIds } from '../physics/world.js';
import { applyShot } from './match.js';

// Resolve the shot that just finished: rules + world side effects (re-rack, re-spot, cue ball respot).
export function resolveTurn(m) {
  const { m: n, fx } = applyShot(m, shot.ev, shot.before);
  if (fx.rerack) rack(m.rule);
  if (fx.respot9) respot(9, FOOT_X, 0);
  if (fx.respotCue || (n.ballInHand && !world.byId[0].on)) respot(0, HEAD_X, 0);
  if (m.mode === 'practice' && onIds().filter((i) => i !== 0).length === 0) { rack(m.rule); fx.messages.push('Table cleared – new rack'); }
  return { m: n, fx };
}
