import { mageJobsData } from './mageJobsData.js';
import { GROWTH, knightJobsById, knightJobsData } from './knightJobsData.js';

const finite = (value, fallback = 0) => (Number.isFinite(value) ? value : fallback);
const limit = (value, low, high) => Math.max(low, Math.min(high, value));
const rate = (value) => limit(finite(value), 0, 1);
const positive = (value) => Math.max(0, finite(value));
const roundStat = (value) => Math.round(value * 100) / 100;
const cadet = {
  hpMultiplier: 1,
  atkMultiplier: 1,
  defMultiplier: 1,
  critRate: 0,
  armorPen: 0,
  lifesteal: 0,
  evasion: 0,
  skills: [],
  resourceSystem: { type: 'stamina', max: 100, maxMp: 30 },
};

// Most modifiers add, two protective layers reduce the remaining damage multiplicatively,
// and armor penetration uses the strongest effect. For example 35% → 60% during judgment.
export function mergeModifiers(...sources) {
  const out = {};
  for (const source of sources.flat()) {
    for (const [key, value] of Object.entries(source || {})) {
      if (typeof value === 'boolean') out[key] = Boolean(out[key] || value);
      else if (Number.isFinite(value)) {
        if (key === 'damageReduction') out[key] = 1 - (1 - (out[key] || 0)) * (1 - rate(value));
        else if (key === 'armorPen') out[key] = Math.max(out[key] || 0, value);
        else out[key] = (out[key] || 0) + value;
      }
    }
  }
  return out;
}

export function computeStats(
  rank,
  level,
  statLevel,
  tempStatLevel = 0,
  phase = 1,
  mods = {},
  hpRatio = 1,
) {
  const job = knightJobsData[rank] || knightJobsById[rank] || mageJobsData[rank] || cadet;
  const characterLevel = limit(Math.floor(finite(level, 1)), 1, GROWTH.maxLevel);
  const permanent = limit(Math.floor(finite(statLevel)), 0, GROWTH.maxStatLevel);
  const temporary = job === knightJobsData.death ? positive(tempStatLevel) : 0;
  const effectiveStatLevel = permanent + temporary;
  const base = (key) =>
    GROWTH.base[key] +
    characterLevel * GROWTH.level[key] +
    effectiveStatLevel * GROWTH.statLevel[key];
  const passive = job.skills.find((s) => s.shape === 'passive')?.passiveStats || {};
  const buff = Array.isArray(mods) ? mergeModifiers(...mods) : mods || {};
  const dullahan = job === knightJobsData.dullahan;
  const stage = dullahan ? limit(Math.floor(finite(phase, 1)), 1, 3) : 1;
  // The final phase retains its first revival's stat tradeoff and adds head-only targeting.
  const enraged = stage >= 2;
  const missingHpBonus = (1 - rate(hpRatio)) * finite(passive.missingHpAtk);
  const hp = base('hp') * job.hpMultiplier * (1 + finite(passive.hp)) * (1 + finite(buff.hp));
  const attack =
    base('atk') * (enraged ? 2.3 : job.atkMultiplier) * (1 + missingHpBonus) * (1 + finite(buff.atk));
  const defense = enraged ? 0 : base('def') * job.defMultiplier * (1 + finite(buff.def));
  return {
    ...buff,
    level: characterLevel,
    statLevel: permanent,
    tempStatLevel: temporary,
    effectiveStatLevel,
    phase: stage,
    maxHp: Math.max(1, Math.round(hp)),
    atk: roundStat(Math.max(0, attack)),
    def: roundStat(Math.max(0, defense)),
    critRate: rate(0.05 + job.critRate + finite(buff.critRate)),
    critDmg: Math.max(1, 1.5 + finite(buff.critDmg)),
    atkSpeed: Math.max(0.05, 1 + (enraged ? 0.5 : 0) + finite(buff.atkSpeed)),
    moveSpeed: buff.rooted ? 0 : Math.max(0, 1 + finite(buff.moveSpeed)),
    armorPen: rate(Math.max(job.armorPen, finite(buff.armorPen))),
    lifesteal: rate(job.lifesteal + finite(buff.lifesteal)),
    evasion: rate(job.evasion + finite(buff.evasion)),
    damageReduction: rate(buff.damageReduction),
    critTakenReduction: rate(finite(passive.critTakenReduction) + finite(buff.critTakenReduction)),
    maxMp: job.resourceSystem.maxMp,
    resourceType: job.resourceSystem.type,
    maxResource: job.resourceSystem.max,
    ccImmune: enraged || Boolean(buff.ccImmune),
    ccResist: enraged ? 1 : rate(buff.ccResist),
    directImmune: stage === 3 || Boolean(buff.directImmune),
    headOnly: stage === 3,
    cooldownMultiplier: dullahan ? 0.6 : 1,
  };
}

// Returns one hit. Shadow Dance's 140% is per hit, Guillotine's 480% spans the whole combo.
function damagePerHit(attacker, target, skill, options) {
  const action = typeof skill === 'number' ? { coef: skill } : skill || {};
  let coef = positive(action.coef);
  if (!coef) return { rawDamage: 0, mitigatedDamage: 0, critical: false };
  if (action.coefAtMaxBrands && action.maxBrands) {
    const fraction = rate(finite(options.brandStacks) / action.maxBrands);
    coef += (action.coefAtMaxBrands - coef) * fraction;
  }
  if (action.totalCoef) coef /= Math.max(1, action.hits || 1);
  const power =
    action.scaling === 'currentHpPlusDef'
      ? positive(options.attackerHp ?? attacker.hp) + positive(attacker.def)
      : positive(attacker.atk) + positive(attacker.def) * finite(action.defScaling);
  const demon =
    options.targetType === 'demon' || target.type === 'demon' || target.species === 'demon';
  const bonus =
    finite(attacker.bonusDmgRate) +
    finite(options.bonusDmgRate) +
    (demon ? finite(action.demonBonus) : 0);
  const rawDamage = Math.max(
    0,
    (power * coef + positive(target.maxHp) * finite(action.targetMaxHpRate)) * (1 + bonus),
  );
  if (!rawDamage) return { rawDamage: 0, mitigatedDamage: 0, critical: false };
  const pen = rate(Math.max(finite(attacker.armorPen), finite(action.armorPen)));
  const critical = options.critical === true;
  const crit = critical
    ? Math.max(1, finite(attacker.critDmg, 1.5)) * (1 - rate(target.critTakenReduction))
    : 1;
  const armored = (rawDamage * 100) / (100 + positive(target.def) * (1 - pen));
  const afterArmor = Math.max(positive(options.minDamageFloor ?? 1), armored);
  const adjusted =
    afterArmor *
    crit *
    (1 - rate(target.damageReduction)) *
    Math.max(0, 1 + finite(target.vulnerability));
  return { rawDamage, mitigatedDamage: Math.max(0, Math.round(adjusted)), critical };
}

export function calculateDamage(attacker, target, skill, options = {}) {
  return damagePerHit(attacker, target, skill, options).mitigatedDamage;
}

// Routing is pure: the caller applies the returned deltas to the authoritative entities.
export function resolveDamage(attacker, target, skill, options = {}) {
  const hit = damagePerHit(attacker, target, skill, options);
  const result = { ...hit, hpDamage: 0, gaugeDamage: 0, shieldDamage: 0 };
  if (!hit.mitigatedDamage || target.invulnerable || options.evaded) return result;
  if (target.headOnly && !options.headHit) return result;
  if (target.directImmune && !options.headHit && !options.indirect) return result;
  if (target.hpInvulnerable) {
    if (hit.mitigatedDamage >= positive(target.gaugeMinHit)) {
      result.gaugeDamage = Math.min(positive(target.armorGauge), hit.mitigatedDamage);
    }
    return result;
  }
  result.shieldDamage = Math.min(positive(target.shield), hit.mitigatedDamage);
  const remaining = hit.mitigatedDamage - result.shieldDamage;
  const hp = Number.isFinite(target.hp) ? positive(target.hp) : Infinity;
  const execute =
    remaining > 0 &&
    hp > 0 &&
    !target.executeImmune &&
    target.maxHp > 0 &&
    hp / target.maxHp <= positive(attacker.executeBelow);
  result.hpDamage = execute ? hp : Math.min(hp, remaining);
  return result;
}

export function regenArmorGauge(target, seconds) {
  const max = positive(target.maxArmorGauge ?? target.armorGauge);
  return limit(
    positive(target.armorGauge) + positive(target.gaugeRegenPerSec) * positive(seconds),
    0,
    max,
  );
}

// Integrate d(stack)/dt = -baseDecay * (1 + stack * accelFactor) without frame-rate dependence.
export function decaySoulStacks(stacks, seconds, reduction = 0, baseDecay = 0.5, accelFactor = 0.1) {
  const old = positive(stacks);
  const elapsed = positive(seconds) * positive(baseDecay) * (1 - rate(reduction));
  const accel = positive(accelFactor);
  if (!accel) return Math.max(0, old - elapsed);
  const loss = -(old + 1 / accel) * Math.expm1(-accel * elapsed);
  return Math.max(0, old - loss);
}
