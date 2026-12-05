import { SkillAndPhaseController } from './SkillAndPhaseController.js';
import { knightJobsData } from './knightJobsData.js';
import { JobConditionChecker } from './JobConditionChecker.js';
import { RANKS } from './KnightTrial.js';

const roles = {
  normal: ['초원 파수꾼', 'slime'],
  demon: ['마족 척후병', 'wolf'],
  lich: ['필드 리치', 'slime'],
  dragon: ['숨겨진 드래곤', 'boar'],
  boss: ['전쟁터 수문장', 'boar'],
  archlich: ['아크리치', 'slime'],
  vampire: ['뱀파이어 로드', 'wolf'],
};
const clip = (n, l, h) => Math.min(h, Math.max(l, Number(n) || 0));
function enemy(type, level, pos) {
  const [name, kind] = roles[type] || roles.normal,
    boss = ['archlich', 'dragon', 'boss', 'vampire'].includes(type);
  const maxHp = Math.round((130 + level * 35) * (boss ? 3 : 1)),
    armor = type === 'archlich' ? Math.round(150 + level * 15) : 0;
  return {
    ...pos,
    kind,
    type,
    name,
    maxHp,
    hp: maxHp,
    def: 15 + level * 0.8,
    atk: 40 + level * 8,
    hpInvulnerable: !!armor,
    armorGauge: armor,
    maxArmorGauge: armor,
    gaugeMinHit: 5,
    gaugeRegenPerSec: armor * 0.008,
  };
}
export class KnightField {
  constructor(engine, saved, { initializeEnemies = true } = {}) {
    this.engine = engine;
    this.progress = engine.progression || engine.trial;
    this.labCombat = false;
    this.labTimer = 1;
    this.ally = {
      name: '성채 수호병',
      kind: 'knight',
      hp: 150,
      maxHp: 250,
      x: engine.p.x - 14,
      y: engine.p.y + 8,
      atk: 8,
      def: 12,
    };
    this.allyClock = 0;
    this.labType = 'normal';
    this.configure(saved);
    const types = [
      'normal',
      'demon',
      'boss',
      'lich',
      'vampire',
      'dragon',
      'demon',
      'archlich',
      'lich',
    ];
    if (initializeEnemies)
      engine.monsters.forEach((m, i) =>
        Object.assign(m, enemy(types[i % types.length], this.controller.level, { x: m.x, y: m.y })),
      );
  }
  get preview() {
    return Boolean(this.engine.events.previewActive?.());
  }
  respawnEnemy(m) {
    Object.assign(m, enemy(m.type, this.controller.level, { x: m.homeX, y: m.homeY }));
  }
  configure(saved = {}) {
    const e = this.engine,
      s = this.progress.s;
    const rank = s.rank === 'cadet' ? 'knight' : s.rank;
    const stored = saved?.rank === rank ? saved : {};
    const c = new SkillAndPhaseController(
      {
        ...stored,
        rank,
        level: s.level,
        statLevel: s.statLevel ?? stored.statLevel ?? 1,
        dragonRoute: s.dragon,
        spiritType: s.spiritType,
        spiritGrade: this.progress.spiritGrade,
        phase: stored.phase ?? (rank === 'dullahan' ? Math.min(3, (s.revivals || 0) + 1) : 1),
      },
      {
        player: e.p,
        breakArmor: !!e.progression,
        targets: () => (this.preview ? [this.dummy] : e.monsters),
        allies: () => (this.progress.job === 'mage' ? [] : [this.ally]),
        playerId: () => e.sync.id,
        log: (msg) => e.events.log(msg),
        progress: (event, data) => this.record(event, data),
        killed: (t) => this.kill(t),
        respawn: () => {
          Object.assign(e.p, e.map.spawn);
          e.setAuto(false);
          e.path = [];
          e.chasing = false;
          e.target = null;
        },
        openPoint: (x, y) => this.open(x, y),
        relocate: (body, x, y) => {
          if (!this.preview) Object.assign(body, this.open(x, y));
        },
        move: (body, dx, dy) => e.move(body, dx, dy),
        effect: (...args) => e.battleFx(...args),
        utility: (id, controller) => this.utility(id, controller),
      },
    );
    // Existing saves keep their internal rank keys and gain independent stat progression.
    if (s.rank === 'cadet')
      c.loadout = c.loadout.map((skill, i) => (i === 0 || i >= 6 ? skill : null));
    this.controller = c;
    e.knight = c;
    c.allies = this.progress.job === 'mage' ? [] : [this.ally];
    s.statLevel = c.statLevel;
    this.setTarget(this.labType);
  }
  open(x, y) {
    const e = this.engine;
    for (let radius = 0; radius <= 30; radius += 3)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          px = x + Math.cos(a) * radius,
          py = y + Math.sin(a) * radius;
        if (!e.map.blocked(px, py)) return { x: px, y: py };
      }
    return { x: e.p.x, y: e.p.y };
  }
  record(event, data) {
    const t = this.progress,
      s = t.s;
    if (event === 'damage' || event === 'hit') {
      t.onDamage(data.loss);
      if (data.boss && data.loss > 0) JobConditionChecker.bossHit(s, data.survived, data.guarded);
    }
    if (event === 'guard') t.onGuard();
    if (event === 'drain') t.onDrain();
    if (event === 'absorb') t.onAbsorb();
    if (event === 'armor' && s.offer === '거부')
      s.defense = Math.min(s.defense, (100 * data.armorGauge) / data.maxArmorGauge);
  }
  kill(target) {
    const e = this.engine,
      s = this.progress.s;
    if (this.progress.onKill) this.progress.onKill(target.type);
    else JobConditionChecker.kills(s, target.type);
    this.progress.autoAdvance();
    s.statLevel = this.controller.statLevel;
    if (target === this.dummy) {
      target.reviveIn = 2;
      this.controller.log(target.name + ' 처치');
      e.reward({
        xp: Math.max(18, Math.round(this.controller.level * 9)),
        kind: target.kind,
        enemyType: target.type,
      });
      return;
    }
    e.kill(target, e.sync.id);
  }
  utility(id, c) {
    const e = this.engine,
      p = e.p;
    if (id === 'recall') {
      if (!this.preview) {
        Object.assign(p, e.map.spawn);
        e.setAuto(false);
        e.chasing = false;
        e.path = [];
        e.target = null;
      }
      return true;
    }
    const i = id === 'hpPotion' ? 0 : 1;
    if (
      p.pots[i] <= 0 ||
      (i === 0
        ? c.hp >= c.maxHp
        : c.resource >= c.resourceMax || c.job.resourceSystem.type === 'sacredPower')
    )
      return false;
    p.pots[i]--;
    if (i === 0) c.heal(c.maxHp * 0.55);
    else c.gain(c.resourceMax * 0.55);
    return true;
  }
  setTarget(type) {
    this.labType = Object.hasOwn(roles, type) ? type : 'normal';
    const p = this.engine.p;
    this.dummy = enemy(this.labType, this.controller.level, {
      id: 'training',
      x: p.x + 18,
      y: p.y + 12,
      dir: 2,
    });
    this.labTimer = 1;
  }
  select({ rank, level, statLevel, phase, dragonRoute }) {
    if (!Object.hasOwn(knightJobsData, rank)) return false;
    // A debug preset is a new specimen; the hidden character's level remains locked while playing.
    const fresh = new this.progress.constructor(),
      s = fresh.s;
    s.rank = rank;
    s.level = Math.round(clip(level, 1, 150));
    s.statLevel = Math.round(clip(statLevel, 0, 200));
    s.dragon = ['dragon', 'dragonLord'].includes(rank)
      ? ['용의 축복', 'pact'].includes(dragonRoute)
        ? '용의 축복'
        : '용인화'
      : '';
    s.history = [];
    let id = rank;
    while (RANKS[id]) {
      s.history.unshift(id);
      id = RANKS[id].parent;
      if (id === '*') id = 'knight';
    }
    Object.assign(this.progress.s, s);
    this.engine.p.xp = 0;
    this.configure({ rank, phase: Math.round(clip(phase || 1, 1, 3)) });
    this.labCombat = false;
    this.controller.log('시험 설정 · ' + knightJobsData[rank].name);
    this.engine.events.hud();
    this.engine.events.save();
    return true;
  }
  cast(slot, preview = false, silent = false) {
    const e = this.engine,
      c = this.controller,
      target = preview ? this.dummy : e.selected() || e.nearest();
    if (preview) {
      const p = e.p;
      this.dummy.x = p.x + 18;
      this.dummy.y = p.y + 12;
    }
    const ok = c.cast(slot, target);
    if (!ok) {
      if (!silent && c.lastError === '대상이 사거리 밖에 있습니다.' && target && !preview) {
        e.target = target.id;
        e.chasing = true;
        e.queued = slot;
        e.planAt = 0;
      } else if (!silent && c.lastError) {
        if (preview) c.log(c.lastError);
        else e.notify(c.lastError);
      }
    } else {
      if (slot === 0 || c.loadout[slot]?.coef > 0) e.attackUntil = Date.now() + 200;
      e.events.sound(slot === 5 ? 'item' : 'skill');
    }
    e.events.hud();
    return ok;
  }
  incoming(part = 'body', lethal = false) {
    const c = this.controller;
    const raw = lethal
      ? (c.maxHp + c.shield + 1) * (1 + c.stats.def / 100) * 100
      : Math.max(20, c.maxHp * 0.12 * (1 + c.stats.def / 100));
    return c.damageTaken(raw, { part, source: this.dummy, unavoidable: lethal });
  }
  tick(dt, paused) {
    const e = this.engine,
      c = this.controller,
      s = this.progress.s;
    if (s.rank !== 'cadet' && s.rank !== c.rank) {
      this.configure({ statLevel: c.statLevel });
      e.events.hud();
      return;
    }
    c.level = s.level;
    if (this.progress.job === 'mage') {
      c.spiritType = s.spiritType;
      c.spiritGrade = this.progress.spiritGrade;
    }
    if (paused && !this.preview) return;
    if (this.preview) {
      if (this.dummy.hp <= 0) {
        this.dummy.reviveIn -= dt;
        if (this.dummy.reviveIn <= 0) this.setTarget(this.labType);
      }
      if (this.labCombat && this.dummy.hp > 0) {
        this.labTimer -= dt;
        if (this.labTimer <= 0) {
          this.labTimer = 2;
          if (!this.dummy.knightCC) this.incoming(c.head ? 'head' : 'body');
        }
      }
    } else if (this.labCombat) this.labCombat = false;
    c.tick(dt);
    s.statLevel = c.statLevel;
    s.revivals = c.phase - 1;
    if (this.progress.job === 'mage') return;
    const ally = this.ally,
      p = e.p;
    if (Math.hypot(ally.x - p.x, ally.y - p.y) > 38)
      Object.assign(ally, this.open(p.x - 15, p.y + 6));
    const mods = { atk: 0, def: 0, hpRegen: 0 };
    for (const [id, aura] of Object.entries(ally.auras || {})) {
      aura.remaining -= dt;
      if (aura.remaining <= 0) {
        delete ally.auras[id];
        continue;
      }
      for (const k of Object.keys(mods)) mods[k] += aura.mods[k] || 0;
    }
    ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * mods.hpRegen * dt);
    ally.def = 12 * (1 + mods.def);
    ally.atk = 8 * (1 + mods.atk);
    this.allyClock += dt;
    if (!paused && this.allyClock >= 2) {
      this.allyClock = 0;
      const target = e.selected();
      if (target?.hp > 0 && c.combat > 0 && Math.hypot(target.x - ally.x, target.y - ally.y) < 45) {
        c.strike(
          target,
          { id: 'ally', coef: ally.atk / Math.max(1, c.stats.atk) },
          { proc: false, critical: false },
        );
        ally.hp = Math.max(1, ally.hp - (target.atk * 0.08 * 100) / (100 + ally.def));
      }
    }
  }
}
