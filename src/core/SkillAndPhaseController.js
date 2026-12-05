import { mageJobsData, mageLoadout, SPIRITS } from './mageJobsData.js';
import { knightJobsData, getLoadout } from './knightJobsData.js';
import {
  computeStats,
  resolveDamage,
  regenArmorGauge,
  mergeModifiers,
  decaySoulStacks,
} from './CombatStatEngine.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const live = (t) => !!t && t.hp > 0;
const BOSS = new Set(['boss', 'dragon', 'lich', 'archlich', 'vampire']);
const guards = new Set([
  'raiseShield',
  'holyBarrier',
  'absoluteGuard',
  'anchor',
  'bastionWall',
  'flameScales',
  'bloodArmor',
]);
const chants = new Set([
  'sanctuary',
  'crusadeBanner',
  'immortalCrusader',
  'warCry',
  'dragonRoar',
  'darkVeil',
  'crimsonFeast',
  'legion',
  'headlessScream',
]);
const states = {
  prayer: 'pray',
  summon: 'summon',
  ghostForm: 'stealth',
  backstab: 'stealth',
  shadowDance: 'ultimate',
};
const controls = {
  heavenStrike: ['stun', 1.5],
  chains: ['root', 2],
  wyvernDive: ['stun', 1.5],
  frostRune: ['freeze', 2],
  headlessScream: ['fear', 2],
};

export class SkillAndPhaseController {
  constructor(config, world) {
    this.world = world;
    this.random = world.random || Math.random;
    this.rank = config.rank;
    this.level = clamp(config.level || 1, 1, 150);
    this.statLevel = clamp(config.statLevel ?? 1, 0, 200);
    this.statPoints = config.statPoints || 0;
    this.dragonRoute = config.dragonRoute || '용인화';
    this.levelLocked = ['death', 'dullahan'].includes(this.rank);
    this.phase = this.rank === 'dullahan' ? clamp(config.phase || 1, 1, 3) : 1;
    this.job = knightJobsData[this.rank] || mageJobsData[this.rank];
    this.spiritType = config.spiritType || 'fire';
    this.spiritGrade = Math.max(1, Math.min(5, config.spiritGrade || 1));
    this.loadout = mageJobsData[this.rank]
      ? mageLoadout(this.rank)
      : getLoadout(this.rank, this.dragonRoute);
    this.tempStatLevel =
      this.rank === 'death'
        ? decaySoulStacks(
            config.tempStatLevel || 0,
            Math.max(0, (Date.now() - (config.savedAt || Date.now())) / 1000),
          )
        : 0;
    this.cooldowns = new Map();
    this.buffs = new Map();
    this.summons = [];
    this.logs = [];
    this.resource = clamp(
      config.resource ?? (this.job.resourceSystem.type === 'sacredPower' ? 0 : 100),
      0,
      this.resourceMax,
    );
    this.shield = 0;
    this.head = null;
    this.noCooldown = 0;
    this.combat = 0;
    this.recovery = 0;
    this.cc = 0;
    this.elapsed = 0;
    this.pulse = 0;
    this.pending = [];
    this.immortal = 0;
    this.guardTime = 0;
    this.giantStacks = 0;
    this.wallSpent = false;
    this.guaranteedCrit = false;
    this.visual = { seq: 0, state: 'idle', skill: '', at: 0 };
    this.refresh();
    this.hp = clamp(config.hp ?? this.stats.maxHp, 1, this.stats.maxHp);
    if (this.phase === 3) {
      this.spawnHead(config.headHpRatio ?? 1);
      this.noCooldown = clamp(
        (config.noCooldown ?? 60) -
          Math.max(0, (Date.now() - (config.savedAt || Date.now())) / 1000),
        0,
        60,
      );
    }
    this.syncVitals();
  }
  get resourceMax() {
    return this.job.resourceSystem.max ?? 100;
  }
  get resourceLabel() {
    return this.job.resourceSystem.label;
  }
  get maxHp() {
    return this.stats.maxHp;
  }
  get canMove() {
    return !this.buffs.has('anchor') && this.cc <= 0;
  }
  get protected() {
    return this.guardTime > 0 || [...guards].some((id) => this.buffs.has(id));
  }
  log(message) {
    this.logs.push(message);
    if (this.logs.length > 40) this.logs.shift();
    this.world.log?.(message);
  }
  pose(state, skill = '', target = null) {
    this.visual = {
      seq: this.visual.seq + 1,
      state,
      skill,
      at: Date.now(),
      target: target ? { x: target.x, y: target.y } : null,
    };
  }
  syncVitals() {
    const p = this.world.player;
    p.level = this.level;
    p.maxHp = this.stats.maxHp;
    p.hp = this.hp;
    p.maxMp = this.stats.maxMp;
    p.mp = p.maxMp ? Math.min(p.maxMp, this.resource) : 0;
    p.statLevel = this.statLevel;
    p.levelLocked = this.levelLocked;
  }
  refresh() {
    const mods = mergeModifiers(...Array.from(this.buffs.values(), (b) => b.mods));
    if (this.buffs.has('giant')) mods.atk = (mods.atk || 0) + this.giantStacks * 0.04;
    if (this.rank === 'spirit') {
      const spirit = SPIRITS[this.spiritType] || SPIRITS.fire;
      mods.atk = (mods.atk || 0) + spirit.atk * this.spiritGrade;
      mods.def = (mods.def || 0) + spirit.def * this.spiritGrade;
      mods.hpRegen = (mods.hpRegen || 0) + spirit.regen * this.spiritGrade;
      mods.moveSpeed = (mods.moveSpeed || 0) + (spirit.speed || 0) * this.spiritGrade;
    }
    const ratio = this.stats ? clamp(this.hp / this.stats.maxHp || 0, 0, 1) : 1;
    this.stats = computeStats(
      this.rank,
      this.level,
      this.statLevel,
      this.tempStatLevel,
      this.phase,
      mods,
      ratio,
    );
    if (this.hp !== undefined) this.hp = Math.min(this.hp, this.stats.maxHp);
  }
  snapshot() {
    return {
      rank: this.rank,
      spiritType: this.spiritType,
      spiritGrade: this.spiritGrade,
      level: this.level,
      statLevel: this.statLevel,
      statPoints: this.statPoints,
      hp: this.hp,
      resource: this.resource,
      dragonRoute: this.dragonRoute,
      phase: this.phase,
      noCooldown: this.noCooldown,
      tempStatLevel: this.tempStatLevel,
      headHpRatio: this.head ? this.head.hp / this.head.maxHp : 1,
      savedAt: Date.now(),
    };
  }
  spawnHead(ratio = 1) {
    const p = this.world.player,
      a = ((p.dir || 0) * Math.PI) / 4;
    const pos = this.world.openPoint?.(p.x + Math.sin(a) * 48, p.y - Math.cos(a) * 48) ?? {
      x: p.x + Math.sin(a) * 48,
      y: p.y - Math.cos(a) * 48,
    };
    const maxHp = this.stats.maxHp;
    this.head = { ...pos, maxHp, hp: Math.max(1, Math.round(maxHp * ratio)), name: '후방 머리' };
  }
  buff(id, duration, mods = {}, extra = {}) {
    this.buffs.set(id, { remaining: duration, mods, ...extra });
    this.refresh();
  }
  heal(amount, convert = false) {
    if (amount <= 0) return;
    const missing = this.stats.maxHp - this.hp;
    this.hp += Math.min(missing, amount);
    if (convert && this.buffs.has('bloodArmor'))
      this.shield = Math.min(this.stats.maxHp * 0.25, this.shield + Math.max(0, amount - missing));
  }
  gain(amount) {
    this.resource = clamp(this.resource + amount, 0, this.resourceMax);
  }
  onKill(target) {
    if (this.rank === 'death') {
      this.tempStatLevel += 4;
      this.log('영혼 강탈 · 임시 스탯 +4');
    }
    if (this.statLevel < 200) {
      this.statPoints += 1;
      if (this.statPoints >= 3) {
        this.statPoints -= 3;
        this.statLevel++;
        this.log('스탯 레벨 ' + this.statLevel);
      }
    }
    this.refresh();
    this.syncVitals();
    this.world.killed?.(target);
  }
  control(type, seconds = 2) {
    if (
      this.stats.ccImmune ||
      (this.stats.ccResist > 0 && this.random() < this.stats.ccResist) ||
      (type === 'knockback' && (this.buffs.has('endlessFront') || this.buffs.has('anchor')))
    ) {
      this.log('상태이상 면역');
      return false;
    }
    if (type === 'knockback') {
      const a = ((this.world.player.dir || 0) * Math.PI) / 4;
      this.world.move?.(this.world.player, Math.sin(a) * 10, -Math.cos(a) * 10);
    } else this.cc = Math.max(this.cc, seconds);
    this.pose('hurt', '상태이상');
    this.log(type === 'knockback' ? '밀려남' : '기절 ' + seconds + '초');
    return true;
  }
  damageTaken(
    raw,
    { part = 'body', source = null, critical = false, kind = 'physical', unavoidable = false } = {},
  ) {
    this.combat = 6;
    if (this.phase === 3 && part !== 'head') {
      this.log('본체 피해 무효 · 후방 머리만 피격');
      return 0;
    }
    if (part === 'head' && !this.head) return 0;
    if (
      !unavoidable &&
      (this.buffs.has('shadowDance') ||
        (this.buffs.has('ghostForm') && ['physical', 'projectile'].includes(kind)) ||
        this.random() < this.stats.evasion)
    ) {
      this.log('공격 회피');
      return 0;
    }
    const body = {
      ...this.stats,
      hp: this.hp,
      maxHp: this.maxHp,
      shield: part === 'head' ? 0 : this.shield,
      directImmune: false,
      invulnerable: false,
    };
    const sourceAtk = raw * (1 + (source?.knightDebuffs?.atk ?? 0));
    const hit = resolveDamage(
      { atk: sourceAtk, armorPen: 0, critDmg: 1.5 },
      body,
      { coef: 1 },
      { critical, headHit: part === 'head' },
    );
    this.shield = Math.max(0, this.shield - (hit.shieldDamage || 0));
    const loss = hit.hpDamage;
    const activeHead = part === 'head' ? this.head : null;
    if (activeHead) {
      activeHead.hp = Math.max(0, activeHead.hp - loss);
      this.hp = activeHead.hp;
    } else this.hp = Math.max(0, this.hp - loss);
    if (this.buffs.has('bastionWall') && this.hp <= 1 && !this.wallSpent) {
      this.wallSpent = true;
      this.immortal = 3;
      this.log('불사 · 3초');
    }
    if (this.immortal > 0) this.hp = Math.max(1, this.hp);
    if (loss > 0 && this.buffs.has('giant')) this.giantStacks = Math.min(10, this.giantStacks + 1);
    if (this.buffs.has('flameScales') && live(source) && distance(source, this.world.player) < 38)
      this.strike(source, { id: 'reflect', coef: this.stats.reflect || 0.25 }, { proc: false });
    this.world.progress?.('hit', {
      loss,
      boss: BOSS.has(source?.type),
      survived: this.hp > 0,
      guarded: this.protected,
    });
    this.gain(this.job.resourceSystem.type === 'rage' ? 6 : 0);
    this.pose('hurt', '피격', source);
    this.world.effect?.(activeHead || this.world.player, String(-loss), '#ffa285', 'burst');
    if (this.hp <= 0) {
      if (this.rank === 'dullahan' && this.phase < 3) {
        this.phase++;
        this.cc = 0;
        this.refresh();
        this.hp = this.stats.maxHp;
        this.resource = this.resourceMax;
        if (this.phase === 3) {
          this.spawnHead();
          this.noCooldown = 60;
          this.cooldowns.clear();
          this.recovery = 0;
        }
        this.pose('phaseShift', this.phase + '단계 부활');
        this.log('부활 · ' + this.phase + '페이즈');
      } else {
        this.phase = 1;
        this.head = null;
        this.noCooldown = 0;
        this.cc = 0;
        this.immortal = 0;
        this.shield = 0;
        this.buffs.clear();
        this.cooldowns.clear();
        this.pending = [];
        this.summons = [];
        this.refresh();
        this.hp = this.stats.maxHp;
        this.world.respawn?.();
        this.pose('revive', '거점 부활');
        this.log('거점 부활');
      }
    }
    this.refresh();
    this.syncVitals();
    return loss;
  }
  nearby(center, radius) {
    return this.world.targets().filter((t) => live(t) && distance(t, center) <= radius);
  }
  pick(skill, target) {
    const p = this.world.player;
    if (skill.shape === 'self' || skill.shape === 'passive') return [];
    const range = skill.range || 55;
    if (skill.shape === 'area') {
      const center = live(target) && distance(p, target) <= range ? target : p;
      return this.nearby(center, skill.radius || 48);
    }
    if (!live(target) || distance(p, target) > range + 4) return [];
    if (!['line', 'cone'].includes(skill.shape)) return [target];
    const length = Math.max(1, distance(p, target)),
      dx = (target.x - p.x) / length,
      dy = (target.y - p.y) / length;
    return this.nearby(p, range + 4).filter((t) => {
      const x = t.x - p.x,
        y = t.y - p.y,
        along = x * dx + y * dy;
      return (
        along >= -2 &&
        Math.abs(x * dy - y * dx) <= (skill.shape === 'cone' ? 12 + along * 0.55 : 13)
      );
    });
  }
  enemyEffect(t, key, duration, fields) {
    t.knightEffects ??= {};
    t.knightEffects[key] = {
      remaining: duration,
      ...fields,
      ownerId: this.world.playerId?.() || '',
    };
    this.updateEnemy(t, 0);
  }
  updateEnemy(t, dt) {
    if (!t.knightEffects) return;
    const combined = {};
    let disabled = false;
    for (const [k, b] of Object.entries(t.knightEffects)) {
      b.remaining -= dt;
      if (b.remaining <= 0) {
        delete t.knightEffects[k];
        continue;
      }
      if (b.control) disabled = true;
      for (const prop of ['atk', 'def', 'vulnerability', 'slow'])
        combined[prop] = (combined[prop] || 0) + (b[prop] || 0);
    }
    t.knightDebuffs = combined;
    t.knightCC = disabled ? Object.values(t.knightEffects).find((b) => b.control)?.control : null;
  }
  strike(target, skill, { proc = true, critical, bonus = 0 } = {}) {
    if (!live(target)) return 0;
    const effects = target.knightDebuffs || {};
    const crit =
      critical ??
      (this.guaranteedCrit || this.random() < this.stats.critRate + (skill.bonusCritRate || 0));
    if (this.guaranteedCrit && proc) this.guaranteedCrit = false;
    const hit = resolveDamage(
      this.stats,
      { ...target, def: Math.max(0, (target.def || 0) * (1 + (effects.def || 0))) },
      skill,
      {
        critical: crit,
        targetType: target.type,
        brandStacks: target.brandStacks || 0,
        attackerHp: this.hp,
        bonusDmgRate: bonus + (effects.vulnerability || 0),
      },
    );
    target.hp = Math.max(0, target.hp - hit.hpDamage);
    if (hit.shieldDamage) target.shield = Math.max(0, target.shield - hit.shieldDamage);
    if (target.hpInvulnerable) {
      target.armorGauge = Math.max(0, target.armorGauge - hit.gaugeDamage);
      if (hit.gaugeDamage && target.type === 'archlich') this.world.progress?.('armor', target);
      if (target.armorGauge <= 0 && this.world.breakArmor) target.hpInvulnerable = false;
    }
    const dealt = hit.hpDamage + hit.gaugeDamage;
    this.world.effect?.(
      target,
      (target.hpInvulnerable ? '방어 ' : '') + dealt + (crit ? '!' : ''),
      crit ? '#ffe399' : '#dce6ff',
      'slash',
    );
    if (dealt && proc) {
      if (this.rank === 'death') this.tempStatLevel += 1;
      const lifesteal =
        this.stats.lifesteal +
        (skill.id === 'bloodSlash' ? 0.25 : skill.id === 'bloodLance' ? 0.35 : 0);
      if (lifesteal > 0) {
        this.heal(hit.hpDamage * lifesteal, true);
        if (hit.hpDamage) this.world.progress?.('drain');
      }
      if (this.job.resourceSystem.type === 'rage') this.gain(5);
      if (skill.id === 'basic' && this.job.resourceSystem.type === 'demonicEnergy') this.gain(5);
    }
    if (!live(target)) this.onKill(target);
    if (live(target) && proc) {
      if (this.buffs.has('darkVeil'))
        this.strike(target, { id: 'dark', coef: 0.3 }, { proc: false, critical: false });
      if (this.buffs.has('legion') && this.random() < (this.stats.phantomStrikeRate || 0.5))
        this.strike(target, { id: 'phantom', coef: 0.5 }, { proc: false, critical: false });
    }
    return dealt;
  }
  cooldown(skill) {
    if (this.noCooldown > 0) return 0;
    const speed = skill.id === 'basic' ? this.stats.atkSpeed : 1;
    return (skill.cd * this.stats.cooldownMultiplier) / Math.max(0.1, speed);
  }
  cast(slot, target) {
    const skill = this.loadout[slot];
    this.lastError = '';
    const fail = (msg) => {
      this.lastError = msg;
      return false;
    };
    if (!skill) return fail('비어 있는 슬롯입니다.');
    if (this.cc > 0) return fail('기절 상태입니다.');
    if (skill.shape === 'passive') return fail(skill.name + ' · 상시 적용');
    if (this.recovery > 0 || (this.cooldowns.get(skill.id) || 0) > 0)
      return fail('재사용 대기 중입니다.');
    if (skill.id === 'prayer' && this.combat <= 0)
      return fail('기도는 교전 중에 사용할 수 있습니다.');
    if (skill.id === 'dragonBreath' && !this.buffs.has('trueDragonForm'))
      return fail('진·용인화 중에 사용할 수 있습니다.');
    const cost = Math.ceil(
      (skill.cost || 0) * (this.noCooldown > 0 ? this.job.specialTraits.phaseCostMultiplier : 1),
    );
    if (this.resource < cost) return fail(this.resourceLabel + ' 부족');
    const p = this.world.player;
    let targets = this.pick(skill, target);
    const offensive =
      skill.coef > 0 ||
      ['brand', 'chains', 'decayCurse', 'soulErosion', 'shadowDance', 'headlessScream'].includes(
        skill.id,
      );
    if (offensive && !targets.length && !['area', 'self'].includes(skill.shape))
      return fail('대상이 사거리 밖에 있습니다.');
    if (['hpPotion', 'resourcePotion', 'recall'].includes(skill.id)) {
      if (!this.world.utility?.(skill.id, this)) return fail('지금은 사용할 수 없습니다.');
    }
    if (slot <= 5 && live(target)) {
      p.dir = (Math.round(Math.atan2(p.x - target.x, target.y - p.y) / (Math.PI / 4)) + 8) % 8;
    }
    this.gain(-cost);
    this.cooldowns.set(skill.id, this.cooldown(skill));
    // Keep the action's hit frame visible without adding a skill cooldown in Dullahan phase 3.
    this.recovery = this.noCooldown > 0 ? 0 : Math.min(0.18, this.cooldown(skill));
    if (offensive && targets.length) this.combat = 6;
    const pose =
      slot === 5
        ? 'ultimate'
        : states[skill.id] ||
          (guards.has(skill.id) ? 'guard' : chants.has(skill.id) ? 'channel' : 'attack');
    this.pose(pose, skill.name, target);
    if (mageJobsData[this.rank])
      this.world.effect?.(
        target || p,
        skill.name,
        this.job.color,
        skill.shape === 'area' ? 'area' : 'burst',
      );
    this.log(skill.name + ' 발동');
    const id = skill.id,
      dur = skill.duration || 6;
    if (guards.has(id)) {
      this.guardTime = dur;
      this.world.progress?.('guard');
    }
    if (
      skill.buff ||
      [
        'prayer',
        'bloodArmor',
        'giant',
        'ghostForm',
        'bastionWall',
        'darkVeil',
        'legion',
        'anchor',
        'absoluteGuard',
        'flameScales',
        'shadowDance',
        'sanctuary',
        'soulHarvest',
        'crimsonLord',
        'crimsonFeast',
        'immortalCrusader',
        'dragonBlessing',
        'trueDragonBlessing',
      ].includes(id)
    ) {
      this.buff(id, dur, skill.buff || {});
    }
    if (skill.allies)
      this.world
        .allies?.()
        .filter((a) => distance(a, p) <= (skill.radius || 64))
        .forEach((a) => {
          a.auras ??= {};
          a.auras[id] = { remaining: dur, mods: skill.allies };
        });
    if (skill.shieldHp) this.shield = Math.max(this.shield, this.stats.maxHp * skill.shieldHp);
    if (id === 'immortalCrusader') this.heal(this.stats.maxHp * 0.4);

    if (id === 'giant') this.giantStacks = 0;
    if (id === 'bastionWall') this.wallSpent = false;
    if (id === 'ghostForm') this.guaranteedCrit = true;
    if (id === 'bloodSlash' && !this.buffs.has('crimsonLord'))
      this.hp = Math.max(1, this.hp * 0.95);
    if (id === 'headlessScream') this.resource = this.resourceMax;
    if (skill.gainSouls) this.tempStatLevel += skill.gainSouls;
    if (id === 'summon') {
      this.summons.push({
        x: p.x - 10,
        y: p.y - 8,
        hp: this.maxHp * 0.3,
        maxHp: this.maxHp * 0.3,
        remaining: dur,
        attackIn: 0.3,
        name:
          this.rank === 'spirit'
            ? (SPIRITS[this.spiritType]?.name || '') + ' 정령'
            : this.rank === 'demonContractor'
              ? '계약 악마'
              : '망령',
        color: this.rank === 'spirit' ? SPIRITS[this.spiritType]?.color : this.job.color,
        coef: this.rank === 'spirit' ? 0.55 + this.spiritGrade * 0.18 : 0.7,
      });
      this.summons = this.summons.slice(-3);
    }
    if (skill.restoreResource) this.gain(skill.restoreResource);
    if (id === 'backstab' && live(target)) {
      const a = ((target.dir || 0) * Math.PI) / 4;
      this.world.relocate?.(p, target.x + Math.sin(a) * 12, target.y - Math.cos(a) * 12);
    }
    if (['breakthrough', 'lanceCharge', 'crushCharge', 'wyvernDive'].includes(id) && live(target)) {
      const len = Math.max(1, distance(p, target));
      this.world.relocate?.(
        p,
        target.x + ((p.x - target.x) * 8) / len,
        target.y + ((p.y - target.y) * 8) / len,
      );
    }
    if (
      id === 'basic' &&
      (this.buffs.has('dragonForm') || this.buffs.has('trueDragonForm')) &&
      live(target)
    )
      targets = this.nearby(target, 34);
    if (['dragonRoar', 'crusadeBanner', 'anchor', 'headlessScream'].includes(id))
      targets = this.nearby(p, skill.radius || 65);
    for (const t of targets) {
      if (skill.debuff)
        this.enemyEffect(t, id, dur, {
          atk: skill.debuff.atk,
          def: skill.debuff.def,
          vulnerability: skill.debuff.vulnerability ?? skill.debuff.damageTaken,
        });
      if (id === 'brand') {
        t.brandStacks = Math.min(3, (t.brandStacks || 0) + 1);
        this.enemyEffect(t, 'brand', dur, { def: -0.2, vulnerability: 0.15 });
      }
      if (id === 'chains') this.enemyEffect(t, id, dur, { dot: skill.debuff.dotCoef });
      if (id === 'decayCurse')
        this.enemyEffect(t, id, dur, { dot: skill.debuff.dotCoef, atk: -0.25, def: -0.25 });
      if (skill.debuff?.slow) this.enemyEffect(t, id + 'Slow', dur, { slow: skill.debuff.slow });
      if (id === 'crusadeBanner') this.enemyEffect(t, id, dur, { atk: -0.2 });
      if (id === 'soulErosion') this.enemyEffect(t, id, dur, { atk: -0.2, def: -0.15 });
      if (id === 'dragonRoar') this.enemyEffect(t, id, dur, { atk: -0.25 });
      if (id === 'anchor') t.aggro = this.world.playerId?.();
      if (controls[id])
        this.enemyEffect(t, id + 'CC', controls[id][1], { control: controls[id][0] });
      if (skill.absorption) {
        this.gain(skill.onHitResource);
        this.heal(this.maxHp * (skill.onHitHealHp || 0));
        if (id === 'absorb') this.world.progress?.('absorb');
      }
      if (id === 'crushCharge') {
        const d = Math.max(1, distance(p, t));
        this.world.move?.(t, ((t.x - p.x) / d) * 12, ((t.y - p.y) / d) * 12);
      }
      if (id === 'shadowDance' || id === 'guillotine') {
        const n = id === 'shadowDance' ? 5 : 4;
        for (let i = 0; i < n; i++)
          this.pending.push({ target: t, at: this.elapsed + 0.11 * i, skill });
      } else if (skill.coef > 0) {
        this.strike(t, skill, {
          bonus: this.buffs.has('finalJudgment') && t.hp < t.maxHp * 0.3 ? 0.6 : 0,
        });
        if (id === 'purge') t.brandStacks = 0;
      }
      if (live(t) && offensive) t.aggro = this.world.playerId?.() ?? 'player';
    }
    this.refresh();
    this.syncVitals();
    return true;
  }
  tick(dt) {
    this.elapsed += dt;
    this.cc = Math.max(0, this.cc - dt);
    this.guardTime = Math.max(0, this.guardTime - dt);
    this.combat = Math.max(0, this.combat - dt);
    this.recovery = Math.max(0, this.recovery - dt);
    this.noCooldown = Math.max(0, this.noCooldown - dt);
    this.immortal = Math.max(0, this.immortal - dt);
    for (const [id, left] of this.cooldowns) {
      if (left <= dt) this.cooldowns.delete(id);
      else this.cooldowns.set(id, left - dt);
    }
    for (const [id, b] of this.buffs) {
      b.remaining -= dt;
      if (b.remaining <= 0 || (id === 'prayer' && this.combat <= 0)) this.buffs.delete(id);
    }
    if (this.tempStatLevel > 0)
      this.tempStatLevel = decaySoulStacks(
        this.tempStatLevel,
        dt,
        this.stats.soulDecayReduction || 0,
      );
    const p = this.world.player,
      targets = this.world.targets();
    for (const t of this.world.sharedEnemies ? [] : targets) {
      this.updateEnemy(t, dt);
      if (t.hpInvulnerable) t.armorGauge = regenArmorGauge(t, dt);
      if (!t.knightEffects?.brand) t.brandStacks = 0;
    }
    for (const h of this.pending.filter((h) => h.at <= this.elapsed))
      this.strike(h.target, h.skill);
    this.pending = this.pending.filter((h) => h.at > this.elapsed);
    this.pulse += dt;
    if (this.pulse >= 1) {
      this.pulse -= 1;
      if (this.stats.hpRegen) this.heal(this.maxHp * this.stats.hpRegen);
      if (this.stats.resourceRegen) this.gain(this.stats.resourceRegen);
      if (this.job.resourceSystem.type === 'stamina') this.gain(4);
      if (this.job.resourceSystem.type === 'mana') this.gain(5);
      if (this.combat <= 0) this.heal(this.maxHp * 0.012);
      if (this.job.resourceSystem.type === 'demonicEnergy') this.gain(2);
      for (const t of targets)
        if (live(t)) {
          for (const debuff of Object.values(t.knightEffects || {}))
            if (
              debuff.dot &&
              (!this.world.sharedEnemies || debuff.ownerId === this.world.playerId?.())
            )
              this.strike(t, { id: 'dot', coef: debuff.dot }, { proc: false });
          if (
            distance(p, t) <= 48 &&
            (this.buffs.has('crimsonFeast') || this.buffs.has('crimsonLord'))
          ) {
            const dealt = this.strike(
              t,
              { id: 'bleed', coef: this.stats.bleedAuraCoef || this.stats.drainAuraCoef || 0.45 },
              { proc: false },
            );
            if (this.buffs.has('crimsonLord')) this.heal(dealt * 0.35, true);
          }
        }
    }
    for (const s of this.summons) {
      s.remaining -= dt;
      s.attackIn -= dt;
      const target = targets.filter(live).sort((a, b) => distance(s, a) - distance(s, b))[0];
      const dest = target && distance(p, target) < 110 ? target : p;
      const d = distance(s, dest);
      if (d > 16)
        this.world.move?.(
          s,
          ((dest.x - s.x) / d) * Math.min(dt * 55, d),
          ((dest.y - s.y) / d) * Math.min(dt * 55, d),
        );
      if (dest === target && d < 24 && s.attackIn <= 0) {
        s.attackIn = 1.2;
        this.strike(target, { id: 'skeleton', coef: s.coef || 0.7 }, { proc: false });
        this.world.effect?.(target, s.name || '망령', s.color || '#87d5dc', 'slash');
      }
    }
    this.summons = this.summons.filter((s) => s.remaining > 0 && s.hp > 0);
    this.refresh();
    this.syncVitals();
  }
}
