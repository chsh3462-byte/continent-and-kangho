import { KnightTrial, RANKS } from './KnightTrial.js';
import { JobConditionChecker } from './JobConditionChecker.js';
import { mageJobsData, SPIRITS, SPIRIT_GRADES } from './mageJobsData.js';

const integer = (n, lo, hi, fallback = lo) =>
  Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : fallback;
export class CharacterProgression extends KnightTrial {
  constructor(job, saved, level = 1) {
    super();
    this.job = job;
    const ranks = job === 'mage' ? mageJobsData : RANKS;
    const valid = saved && Object.hasOwn(ranks, saved.rank);
    const rank = valid
      ? saved.rank
      : job === 'mage'
        ? level >= 4
          ? 'mage'
          : 'apprentice'
        : level >= 4
          ? 'knight'
          : 'cadet';
    this.s = {
      ...this.s,
      rank,
      level: integer(level, 1, 150),
      history: [rank],
      kills: 0,
      holyKills: 0,
      souls: 0,
      spiritType: 'fire',
      spiritBond: 0,
      bosses: 0,
      dragonKills: 0,
      vampireKills: 0,
      archlichKills: 0,
    };
    if (valid) {
      for (const [key, value] of Object.entries(this.s)) {
        if (typeof value === 'number') this.s[key] = integer(saved[key], 0, 10000000, value);
        else if (typeof value === 'boolean')
          this.s[key] = typeof saved[key] === 'boolean' ? saved[key] : value;
      }
      for (const key of ['location', 'dragon', 'offer'])
        if (typeof saved[key] === 'string') this.s[key] = saved[key].slice(0, 40);
      this.s.history = Array.isArray(saved.history)
        ? saved.history.filter((id) => Object.hasOwn(ranks, id)).slice(-20)
        : [rank];
      this.s.spiritType = Object.hasOwn(SPIRITS, saved.spiritType) ? saved.spiritType : 'fire';
    }
    this.s.level = integer(level, 1, 150);
    this.s.statLevel = integer(saved?.statLevel, 0, 200, 1);
    this.s.basic ||= rank !== 'cadet';
  }
  get name() {
    return (this.job === 'mage' ? mageJobsData : RANKS)[this.s.rank].name;
  }
  get hidden() {
    return this.job === 'knight' && super.hidden;
  }
  get maxTrainingLevel() {
    return this.job === 'mage' ? 150 : super.maxTrainingLevel;
  }
  get spiritGrade() {
    return Math.min(5, 1 + Math.floor(this.s.spiritBond / 30));
  }
  get spiritName() {
    return SPIRIT_GRADES[this.spiritGrade - 1] + ' ' + SPIRITS[this.s.spiritType].name + ' 정령';
  }
  routes() {
    return this.job === 'mage'
      ? Object.entries(mageJobsData).filter(([, r]) => r.parents.includes(this.s.rank))
      : super.routes();
  }
  canAdvance(id) {
    if (this.job !== 'mage') return super.canAdvance(id);
    const r = mageJobsData[id];
    return (
      !!r &&
      r.parents.includes(this.s.rank) &&
      this.s.level >= r.level &&
      (id !== 'archlich' || this.s.souls >= 50)
    );
  }
  advance(id) {
    if (!this.canAdvance(id)) return false;
    if (this.job === 'knight') return super.advance(id);
    this.s.rank = id;
    this.s.history.push(id);
    return true;
  }
  onKill(type) {
    const s = this.s;
    s.kills++;
    if (type === 'boss') s.bosses++;
    if (type === 'dragon') s.dragonKills++;
    if (type === 'vampire') s.vampireKills++;
    if (type === 'archlich') s.archlichKills++;
    if (this.job === 'mage') {
      if (s.rank === 'spirit') s.spiritBond++;
      if (s.rank === 'lich') s.souls++;
    } else {
      JobConditionChecker.kills(s, type);
      if (s.rank === 'cadet' && s.kills >= 3) s.basic = true;
      if (s.rank === 'paladin' && type === 'demon' && ++s.holyKills >= 10) s.holyQuest = true;
      if (s.offer === '수락' && type === 'boss') s.trial = true;
      this.autoAdvance();
    }
  }
  // Dialogue choices do not award levels, kills, damage or quest completion.
  choose(id) {
    const s = this.s;
    if (this.job === 'mage') {
      if (s.rank !== 'spirit' || !Object.hasOwn(SPIRITS, id) || s.spiritType === id) return false;
      s.spiritType = id;
      return true;
    }
    if (s.rank === 'knight' && ['성국', '무한 전쟁터', '이교도 은신처'].includes(id))
      s.location = id;
    else if (s.rank === 'warlord' && id === '용의 축복' && s.level >= 30 && !s.dragon)
      s.dragon = id;
    else if (s.rank === 'black' && id === '충성 맹세' && s.vampireKills > 0) s.oath = true;
    else if (!this.hidden && s.rank !== 'cadet' && ['수락', '거부'].includes(id) && !s.offer)
      s.offer = id;
    else return false;
    return true;
  }
  actions() {
    return [];
  }
}
