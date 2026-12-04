import { knightJobsData } from './knightJobsData.js';

// All progression paths, including field rewards and the training shortcuts, use these predicates.
export class JobConditionChecker {
  static eligible(state, id, ranks) {
    const rule = ranks[id];
    const traits = knightJobsData[id]?.specialTraits;
    if (!rule || !traits || knightJobsData[state.rank]?.specialTraits.levelLocked) return false;
    const parent = traits.parent === '*' ? state.rank !== 'cadet' : state.rank === traits.parent;
    return parent && state.level >= traits.minLevel && rule.check(state);
  }
  static kills(state, type) {
    if (state.rank === 'inquisitor') {
      if (type === 'demon') state.demons++;
      else if (state.level < 150) state.pure = false;
    }
    if (state.rank === 'shadow' && type === 'lich') state.liches++;
    if (state.rank === 'warlord' && type === 'dragon' && !state.dragon) state.dragon = '용인화';
  }
  static bossHit(state, survived, guarded) {
    if (state.rank === 'juggernaut') state.survived = survived && !guarded ? state.survived + 1 : 0;
  }
}
