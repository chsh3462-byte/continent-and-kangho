import { JOBS, MONSTERS, COST, CD, distance, facing, clamp, safeJob } from './Classes.js';
import { CharacterProgression } from './CharacterProgression.js';
import { NetworkCombat } from '../network/NetworkCombat.js';
import { KnightField } from './KnightField.js';
import { Navigation } from './Navigation.js';
import { WorldMap } from '../graphics/WorldMap.js';
import { FieldRenderer } from './FieldRenderer.js';

const now = () => Date.now();
const creature = (spawn, index) => ({
  ...spawn,
  id: 'm' + index,
  homeX: spawn.x,
  homeY: spawn.y,
  dir: index % 8,
  state: 'idle',
  hp: MONSTERS[spawn.kind].hp,
  deadUntil: 0,
});
export class GameEngine {
  constructor(canvas, labels, art, sync, events) {
    Object.assign(this, { art, sync, events });
    this.keys = new Set();
    this.maps = new Map();
    this.view = new FieldRenderer(canvas, labels, art);
    this.frame = this.frame.bind(this);
    this.last = performance.now();
    this.accum = 0;
    this.timer = requestAnimationFrame(this.frame);
    this.backgroundTimer = setInterval(() => {
      if (document.hidden && this.ready) {
        this.tick(0.15);
        this.accum = 0;
        this.last = performance.now();
      }
    }, 150);
  }
  async enter(profile, save = {}) {
    this.ready = false;
    const generation = (this.generation = (this.generation || 0) + 1);
    this.keys.clear();
    this.auto = false;
    this.chasing = false;
    this.target = null;
    this.path = [];
    this.queued = null;
    let cached = this.maps.get(profile.east);
    if (!cached) {
      const map = new WorldMap(profile.east, this.art);
      cached = { map, nav: new Navigation(map) };
      this.maps.set(profile.east, cached);
    }
    Object.assign(this, cached);
    const job = JOBS[profile.job],
      level = clamp(Math.floor(Number(save.level) || 1), 1, 150);
    const maxHp = job.hp + (level - 1) * 9,
      maxMp = job.mp + (level - 1) * 4;
    this.p = {
      ...profile,
      ...this.map.spawn,
      dir: 0,
      state: 'idle',
      level,
      maxHp,
      maxMp,
      hp: clamp(save.hp ?? maxHp, 1, maxHp),
      mp: clamp(save.mp ?? maxMp, 0, maxMp),
      xp: clamp(save.xp || 0, 0, level * 100 - 1),
      gold: Math.max(0, Number(save.gold) || 0),
      pots: [...(Array.isArray(save.pots) ? save.pots : [10, 10])],
    };
    this.mapId = profile.east ? 'jade-valley-v3' : 'silverkeep-v3';
    this.remotes = new Map();
    this.monsters = this.map.monsterSpawns.map(creature);
    this.drops = [];
    this.effects = [];
    this.bubbles = new Map();
    this.ai = new Map();
    this.hostTimes = new Map();
    this.cool = Array(10).fill(0);
    this.lastUse = 0;
    this.guardUntil = 0;
    this.hiddenUntil = 0;
    this.lootAt = 0;
    this.planAt = 0;
    this.fxHistory = [];
    this.seenFx = new Set();
    this.netTick = 0;
    this.hudTick = 0;
    this.knight = null;
    this.knightVisual = null;
    this.progression = ['knight', 'mage'].includes(profile.job)
      ? new CharacterProgression(profile.job, save.progression, level)
      : null;
    this.trial = this.progression; // shared level-cap contract for legacy combat code
    this.knightField = this.progression ? new KnightField(this, save.combat || save.knight) : null;
    this.networkCombat = new NetworkCombat(this);
    this.view.center(this);
    this.view.draw(this);
    await this.sync.join(this.mapId, this.p);
    if (generation !== this.generation) return;
    this.ready = true;
    this.events.hud();
    this.events.save();
  }
  snapshot() {
    const { level, hp, mp, xp, gold, pots } = this.p;
    return {
      level,
      hp,
      mp,
      xp,
      gold,
      pots,
      version: 2,
      ...(this.knight
        ? { combat: this.knight.snapshot(), progression: { ...this.progression.s } }
        : {}),
    };
  }
  frame(t) {
    this.timer = requestAnimationFrame(this.frame);
    this.accum += Math.min(0.12, (t - this.last) / 1000);
    this.last = t;
    if (this.accum < 1 / 60 - 0.0003) return;
    while (this.accum >= 1 / 60 - 0.0003) {
      if (this.ready) this.tick(1 / 60);
      this.accum = Math.max(0, this.accum - 1 / 60);
    }
    if (this.p) this.view.draw(this);
  }
  remote(id, v) {
    if (!v) {
      this.remotes.delete(id);
      this.bubbles.delete(id);
      return;
    }
    if (!Number.isFinite(v.x) || !Number.isFinite(v.y)) return;
    const old = this.remotes.get(id);
    this.remotes.set(id, { ...v, job: safeJob(v.job), id, rx: old?.rx ?? v.x, ry: old?.ry ?? v.y });
  }
  applyWorld(w) {
    this.monsters = w.monsters.filter(
      (m) => MONSTERS[m.kind] && Number.isFinite(m.x) && Number.isFinite(m.y),
    );
    this.drops = w.drops.filter((d) => Number.isFinite(d.x) && Number.isFinite(d.y));
    this.networkCombat?.receive(w.characters);
    this.fxHistory = Object.values(w.effects || {}).filter((e) => now() - e.at < 1800);
    for (const e of this.fxHistory)
      if (!this.seenFx.has(e.id)) {
        this.seenFx.add(e.id);
        this.effects.push({ ...e });
      }
    if (this.seenFx.size > 256) this.seenFx = new Set(this.fxHistory.map((e) => e.id));
  }
  notify(text) {
    this.events.notice(text);
  }
  bubble(msg) {
    if (msg.mapId === this.mapId && now() - msg.at < 5500)
      this.bubbles.set(msg.actorId, { text: msg.text, until: msg.at + 5500 });
  }
  move(body, dx, dy) {
    if (body === this.p && this.knight) {
      if (!this.knight.canMove) return false;
      dx *= this.knight.stats.moveSpeed;
      dy *= this.knight.stats.moveSpeed;
    }
    const beforeX = body.x,
      beforeY = body.y;
    if (dx && !this.map.blocked(body.x + dx, body.y)) body.x += dx;
    if (dy && !this.map.blocked(body.x, body.y + dy)) body.y += dy;
    if (body.x !== beforeX || body.y !== beforeY) {
      body.dir = facing(dx, dy);
      body.state = 'walk';
      return true;
    }
    return false;
  }
  follow(body, path, speed, dt) {
    if (!path?.length) return false;
    const goal = path[0],
      dx = goal.x - body.x,
      dy = goal.y - body.y,
      d = Math.hypot(dx, dy),
      step = Math.min(d, speed * dt);
    if (d < 1) {
      path.shift();
      return false;
    }
    const moved = this.move(body, (dx / d) * step, (dy / d) * step);
    if (!moved) path.length = 0;
    return moved;
  }
  nearest(pos = this.p) {
    let best = null,
      d = Infinity;
    for (const m of this.monsters)
      if (m.hp > 0 && distance(pos, m) < d) {
        best = m;
        d = distance(pos, m);
      }
    return best;
  }
  selected() {
    return this.monsters.find((m) => m.id === this.target && m.hp > 0);
  }
  cycle() {
    const list = this.monsters
      .filter((m) => m.hp > 0)
      .sort((a, b) => distance(this.p, a) - distance(this.p, b));
    if (list.length)
      this.target = list[(list.findIndex((m) => m.id === this.target) + 1) % list.length].id;
  }
  click(x, y) {
    if (!this.ready) return;
    this.setAuto(false);
    this.queued = null;
    const hit = this.monsters
      .filter((m) => m.hp > 0 && Math.abs(x - m.x) < 15 && y >= m.y - 29 && y < m.y + 5)
      .sort((a, b) => b.y - a.y)[0];
    this.path = [];
    this.planAt = 0;
    if (hit) {
      this.target = hit.id;
      this.chasing = true;
    } else {
      this.chasing = false;
      this.target = null;
      this.path = this.nav.route(this.p, { x, y });
      this.view.marker = { x, y, at: now() };
    }
  }
  setAuto(value) {
    if (this.auto === value) return;
    this.auto = value;
    this.chasing = false;
    this.path = [];
    this.planAt = 0;
    this.events.auto(value);
  }
  use(i, silent = false) {
    if (this.ready && this.knightField && this.sync.online) {
      const target = this.selected() || this.nearest();
      const skill = this.knight.loadout[i];
      if (!skill || this.knight.recovery > 0 || (this.knight.cooldowns.get(skill.id) || 0) > 0)
        return false;
      if (
        skill.coef > 0 &&
        target &&
        distance(this.p, target) > skill.range + 4 &&
        skill.shape !== 'area'
      ) {
        if (!silent) {
          this.target = target.id;
          this.chasing = true;
          this.queued = i;
          this.planAt = 0;
        }
        return false;
      }
      return this.networkCombat.request({
        type: 'skill',
        slot: i,
        ...(target ? { targetId: target.id } : {}),
      });
    }
    if (this.ready && this.knightField) return this.knightField.cast(i, false, silent);
    if (!this.ready || now() < this.cool[i] || now() < this.lastUse) return false;
    const p = this.p,
      j = JOBS[p.job],
      t = now(),
      cost = COST[i];
    const fail = (msg) => {
      if (!silent) this.notify(msg);
      return false;
    };
    if (p.mp < cost) return fail('기력이 부족합니다.');
    let target = this.selected() || this.nearest();
    if ([0, 1, 5].includes(i)) {
      if (!target) return fail('공격할 대상이 없습니다.');
      const range = j.range + (i === 5 ? 24 : 0);
      if (distance(p, target) > range) {
        if (!silent) {
          if (!this.chasing || this.target !== target.id) this.planAt = 0;
          this.target = target.id;
          this.chasing = true;
          this.queued = i;
        }
        return false;
      }
    }
    if (i === 8 || i === 9) {
      const k = i - 8,
        stat = k ? 'mp' : 'hp',
        max = k ? 'maxMp' : 'maxHp';
      if (!p.pots[k]) return fail('물약을 모두 사용했습니다.');
      if (p[stat] >= p[max] - 0.01) return fail('이미 가득 찼습니다.');
      p.pots[k]--;
      p[stat] = Math.min(p[max], p[stat] + p[max] * 0.55);
      this.localFx(k ? '기력 회복' : '체력 회복', k ? '#a6d6ff' : '#aff5a3');
    } else if (i === 7) {
      Object.assign(p, this.map.spawn);
      this.path = [];
      this.chasing = false;
      this.setAuto(false);
      this.target = null;
      this.localFx('귀환', '#f5d98f');
    } else if (i === 6) {
      if (p.mp >= p.maxMp - 0.01) return fail('기력이 가득 찼습니다.');
      p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.22);
      this.localFx('집중', '#aed9ff');
    } else if (i === 4) {
      const angle = (p.dir * Math.PI) / 4;
      for (let n = 0; n < 24; n++) this.move(p, -Math.sin(angle) * 2, Math.cos(angle) * 2);
      this.localFx('신속', j.color);
      this.path = [];
    } else if (i === 3) {
      if (['priest', 'healer'].includes(p.job)) {
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.4);
        this.localFx('치유', '#c4f4ad');
      } else if (['rogue', 'shadow'].includes(p.job)) {
        this.hiddenUntil = t + 3800;
        this.localFx('은신', '#ddcff6');
      } else {
        this.guardUntil = t + 5000;
        this.localFx('수호', '#fbdf8a');
      }
    } else {
      if (target && distance(p, target) <= j.range + 26) {
        p.dir = facing(target.x - p.x, target.y - p.y);
        this.target = target.id;
      }
      this.combatUntil = t + 6000;
      this.sync.command({
        type: 'attack',
        slot: i,
        targetId: target?.id ?? '',
        dir: p.dir,
        level: p.level,
      });
      this.hiddenUntil = 0;
      this.attackUntil = t + 250;
    }
    p.mp -= cost;
    if (p.job === 'knight') {
      const states = [
        'attack',
        'attack',
        'attack',
        'guard',
        'run',
        'ultimate',
        'channel',
        'phaseShift',
        'channel',
        'channel',
      ];
      const skills = [
        '',
        '강타',
        '회전 베기',
        '방패 올리기',
        '',
        '기사단의 결의',
        '집중',
        '귀환',
        '체력 회복',
        '기력 회복',
      ];
      this.knightVisual = {
        state: states[i],
        skill: skills[i],
        at: t,
        target: target ? { x: target.x, y: target.y } : null,
      };
    }
    this.cool[i] = t + CD[i] * 1000;
    this.lastUse = t + 220;
    this.events.sound(i >= 6 ? 'item' : 'skill');
    this.events.hud();
    return true;
  }
  localFx(text, color) {
    this.effects.push({ x: this.p.x, y: this.p.y, at: now(), text, color, style: 'aura' });
  }
  command(cmd) {
    if (!this.sync.isHost) return;
    if (this.sync.online && this.networkCombat.command(cmd)) return;
    if (!['attack', 'loot'].includes(cmd.type)) return;
    const actor = cmd.actorId === this.sync.id ? this.p : this.remotes.get(cmd.actorId);
    if (!actor) return;
    if (cmd.type === 'loot') {
      const i = this.drops.findIndex((d) => d.id === cmd.targetId && distance(actor, d) < 24);
      if (i >= 0) {
        const [drop] = this.drops.splice(i, 1);
        this.award(cmd.actorId, { gold: drop.gold, potion: drop.potion ?? -1 });
      }
      return;
    }
    const i = cmd.slot;
    if (![0, 1, 2, 5].includes(i)) return;
    const key = cmd.actorId + '-' + i,
      t = now();
    if ((this.hostTimes.get(key) || 0) > t) return;
    const j = JOBS[actor.job],
      target = this.monsters.find((m) => m.id === cmd.targetId && m.hp > 0);
    const range = j.range + (i === 5 ? 24 : 0) + 7,
      angle = ((cmd.dir || 0) * Math.PI) / 4;
    const center =
      i === 2 && target && distance(actor, target) <= range
        ? target
        : { x: actor.x - Math.sin(angle) * 20, y: actor.y + Math.cos(angle) * 20 };
    const hits =
      i === 2
        ? this.monsters.filter((m) => m.hp > 0 && distance(center, m) <= 47)
        : target && distance(actor, target) <= range
          ? [target]
          : [];
    this.hostTimes.set(key, t + CD[i] * 900);
    if (i === 2) this.battleFx(center, '', j.color, 'area');
    for (const m of hits) {
      const sneak = ['rogue', 'shadow'].includes(actor.job);
      const crit = Math.random() < (sneak ? 0.34 : 0.12);
      const hit = Math.round(
        (j.power + clamp(Number(cmd.level) || 1, 1, 999) * 1.2 + Math.random() * 4) *
          (i === 0 ? 1 : i === 2 ? 1.4 : 1.85) *
          (crit ? 1.6 : 1),
      );
      m.hp = Math.max(0, m.hp - hit);
      m.aggro = cmd.actorId;
      this.battleFx(
        m,
        String(hit) + (crit ? '!' : ''),
        crit ? '#ffe082' : j.color,
        i === 0 ? 'slash' : actor.job === 'taoist' ? 'bolt' : 'burst',
      );
      if (m.hp === 0) this.kill(m, cmd.actorId);
      else if (sneak && i === 5) {
        m.poisonUntil = t + 3400;
        m.poisonAt = t + 1000;
        m.poisonBy = cmd.actorId;
      }
    }
  }
  battleFx(pos, text, color, style) {
    const e = {
      x: Math.round(pos.x),
      y: Math.round(pos.y),
      at: now(),
      id: Math.random().toString(36).slice(2),
      text,
      color,
      style,
    };
    this.effects.push(e);
    this.fxHistory.push(e);
    this.seenFx.add(e.id);
  }
  kill(m, actorId) {
    m.hp = 0;
    m.deadUntil = now() + 10500;
    m.state = 'idle';
    m.poisonUntil = 0;
    m.aggro = '';
    const d = {
      id: m.id + '-' + now().toString(36),
      x: Math.round(m.x),
      y: Math.round(m.y),
      gold: 4 + Math.floor(Math.random() * 9),
      potion: Math.random() < 0.32 ? Math.floor(Math.random() * 2) : -1,
      until: now() + 50000,
    };
    this.drops.push(d);
    const actor = this.sync.online
      ? this.networkCombat.actors.get(actorId)?.body
      : this.progression
        ? this.p
        : null;
    this.award(actorId, {
      xp: actor ? Math.round(MONSTERS[m.kind].xp * (1 + actor.level * 0.35)) : MONSTERS[m.kind].xp,
      kind: m.kind,
      enemyType: m.type || 'normal',
    });
  }
  reward(r) {
    const p = this.p;
    if (this.knight && r.hpLoss) {
      this.knight.damageTaken(r.hpLoss, {
        source: this.monsters.find((m) => m.id === r.attackerId),
        part: r.part || 'body',
      });
    } else if (r.hpLoss && now() > this.hiddenUntil) {
      this.combatUntil = now() + 6000;
      const loss = Math.ceil(r.hpLoss * (now() < this.guardUntil ? 0.35 : 1));
      p.hp -= loss;
      this.localFx('−' + loss, '#ff9980');
      if (p.hp <= 0) {
        p.hp = p.maxHp;
        p.mp = p.maxMp;
        Object.assign(p, this.map.spawn);
        this.setAuto(false);
        this.path = [];
        this.target = null;
        this.chasing = false;
        this.hiddenUntil = now() + 5000;
        this.events.log('거점에서 부활했습니다.');
        if (p.job === 'knight') this.knightVisual = { state: 'revive', at: now() };
      }
    }
    if (r.xp && p.level < (this.trial?.maxTrainingLevel ?? 150)) {
      p.xp += r.xp;
      this.events.log(
        (MONSTERS[r.kind]?.[p.east ? 'east' : 'name'] || '몬스터') + ' 처치 · 경험치 +' + r.xp,
      );
      while (p.xp >= p.level * 100 && p.level < (this.trial?.maxTrainingLevel ?? 150)) {
        p.xp -= p.level * 100;
        p.level++;
        this.trial?.levelTo(p.level, r.enemyType === 'demon' ? '마족' : '필드');
        if (this.knight) {
          this.knight.level = p.level;
          this.knight.refresh();
          this.knight.heal(this.knight.maxHp);
          this.knight.syncVitals();
        } else {
          p.maxHp += 9;
          p.maxMp += 4;
          p.hp = p.maxHp;
          p.mp = p.maxMp;
        }
        this.localFx('레벨 업!', '#ffdc71');
        this.notify('레벨 ' + p.level + ' 달성');
      }
    }
    if (r.gold) {
      p.gold += r.gold;
      this.localFx('+' + r.gold + ' G', '#ffdf83');
      this.events.sound('coin');
    }
    if (r.potion === 0 || r.potion === 1) {
      p.pots[r.potion]++;
      this.events.log((r.potion === 0 ? '체력' : '기력') + ' 물약을 주웠습니다.');
    }
    this.events.hud();
    this.events.save();
  }
  award(actorId, reward) {
    if (this.sync.online && this.networkCombat.reward(actorId, reward)) return;
    this.sync.reward(actorId, reward);
  }
  promote(id) {
    if (this.sync.online) return this.networkCombat.request({ type: 'promote', choice: id });
    if (!this.progression?.advance(id)) return false;
    this.knightField.configure({ statLevel: this.knight.statLevel });
    this.events.log(this.progression.name + ' 전직 완료');
    return true;
  }
  chooseContract(id) {
    if (this.sync.online) return this.networkCombat.request({ type: 'contract', choice: id });
    if (!this.progression?.choose(id)) return false;
    this.knight.spiritType = this.progression.s.spiritType;
    this.knight.spiritGrade = this.progression.spiritGrade;
    this.knight.refresh();
    this.knight.syncVitals();
    return true;
  }
  hunt(dt) {
    const p = this.p,
      t = now(),
      j = JOBS[p.job];
    if (this.auto && p.hp < p.maxHp * 0.5) {
      if (!this.use(8, true)) this.use(3, true);
    }
    if (
      this.auto &&
      (this.knight ? this.knight.resource < this.knight.resourceMax * 0.35 : p.mp < p.maxMp * 0.25)
    ) {
      if (!this.use(9, true)) this.use(6, true);
    }
    const drop = this.auto
      ? this.drops
          .filter((d) => distance(p, d) < 115)
          .sort((a, b) => distance(p, a) - distance(p, b))[0]
      : null;
    let m = this.selected();
    if (!m && this.auto) {
      m = this.nearest();
      this.target = m?.id;
    }
    if (!m && !drop) {
      this.chasing = false;
      this.path = [];
      return;
    }
    const goal = drop || m;
    const preferred = this.queued ?? 0,
      range = drop
        ? 9
        : (this.knight?.loadout[preferred]?.range || j.range + (preferred === 5 ? 24 : 0)) - 3;
    if (distance(p, goal) > range) {
      if (t >= this.planAt) {
        this.path = this.nav.route(p, { x: goal.x, y: goal.y });
        this.planAt = t + 550;
      }
      this.follow(p, this.path, 62, dt);
      return;
    }
    this.path = [];
    if (drop) return;
    if (this.auto) {
      for (const i of this.knight ? [5, 1, 2, 3, 0] : [2, 1, 5, 0]) if (this.use(i, true)) break;
    } else if (this.use(preferred, true)) {
      this.queued = null;
    }
  }
  hostAI(dt) {
    const t = now(),
      actors = (this.sync.online ? this.networkCombat.bodies() : []).concat(
        [
          { id: this.sync.id, body: this.knight?.head || this.p },
          ...Array.from(this.remotes, ([id, body]) => ({ id, body })),
        ].filter((a) => !this.sync.online || !this.networkCombat.actors.has(a.id)),
      );
    for (const m of this.monsters) {
      if (!m.hp) {
        if (t >= m.deadUntil) {
          const field = this.sync.online
            ? this.networkCombat.actors.values().next().value?.facade.knightField
            : this.knightField;
          field?.respawnEnemy(m);
          m.hp = m.maxHp || MONSTERS[m.kind].hp;
          m.knightEffects = {};
          m.knightDebuffs = {};
          m.knightCC = null;
          m.brandStacks = 0;
          m.x = m.homeX;
          m.y = m.homeY;
          m.state = 'idle';
          m.aggro = '';
          this.ai.delete(m.id);
        }
        continue;
      }
      if (m.knightCC && m.knightCC !== 'root') {
        m.state = 'idle';
        if (m.knightCC === 'fear') {
          const d = Math.max(1, distance(m, this.p));
          this.move(m, ((m.x - this.p.x) / d) * 18 * dt, ((m.y - this.p.y) / d) * 18 * dt);
        }
        continue;
      }
      if (m.poisonUntil > t && m.poisonAt < t) {
        m.hp = Math.max(0, m.hp - 4);
        m.poisonAt = t + 1000;
        this.battleFx(m, '4', '#c9e89d', 'burst');
        if (!m.hp) {
          this.kill(m, m.poisonBy);
          continue;
        }
      }
      let ai = this.ai.get(m.id);
      if (!ai) {
        ai = { plan: 0, hit: t + 1500, route: [], wander: t + Math.random() * 3200 };
        this.ai.set(m.id, ai);
      }
      m.state = 'idle';
      let enemy = actors.find((a) => a.id === m.aggro && distance(m, a.body) < 156);
      if (!enemy && m.kind !== 'slime') enemy = actors.find((a) => distance(m, a.body) < 28);
      if (enemy) {
        m.aggro = enemy.id;
        const d = distance(m, enemy.body);
        if (d > 18) {
          if (m.knightCC === 'root') continue;
          if (t >= ai.plan) {
            ai.route = this.nav.route(m, enemy.body).map((q) => ({ x: q.x, y: q.y }));
            ai.plan = t + 800;
          }
          this.follow(m, ai.route, 27 * (1 - (m.knightDebuffs?.slow || 0)), dt);
        } else if (t > ai.hit) {
          ai.hit = t + 1900;
          m.dir = facing(enemy.body.x - m.x, enemy.body.y - m.y);
          this.award(enemy.id, {
            hpLoss: m.atk || MONSTERS[m.kind].damage,
            attackerId: m.id,
            part:
              enemy.body ===
              (this.sync.online
                ? this.networkCombat.actors.get(enemy.id)?.facade.knight.head
                : this.knight?.head)
                ? 'head'
                : 'body',
          });
        }
      } else {
        m.aggro = '';
        if (m.knightCC === 'root') continue;
        if (t >= ai.wander) {
          ai.wander = t + 2500 + Math.random() * 4700;
          const goal = {
            x: m.homeX + (Math.random() - 0.5) * 48,
            y: m.homeY + (Math.random() - 0.5) * 34,
          };
          ai.route = this.nav.clear(m, goal) ? [goal] : [];
        }
        this.follow(m, ai.route, 13, dt);
      }
    }
    this.drops = this.drops.filter((d) => d.until > t);
  }
  tick(dt) {
    const p = this.p,
      t = now(),
      blocked = this.events.inputBlocked();
    p.state = 'idle';
    if (!blocked) {
      const dx =
        Number(this.keys.has('d') || this.keys.has('arrowright')) -
        Number(this.keys.has('a') || this.keys.has('arrowleft'));
      const dy =
        Number(this.keys.has('s') || this.keys.has('arrowdown')) -
        Number(this.keys.has('w') || this.keys.has('arrowup'));
      if (dx || dy) {
        this.setAuto(false);
        this.chasing = false;
        this.queued = null;
        this.path = [];
        const len = Math.hypot(dx, dy);
        this.move(p, (dx / len) * 69 * dt, (dy / len) * 69 * dt);
      } else if (this.auto || this.chasing) this.hunt(dt);
      else this.follow(p, this.path, 69, dt);
      if (this.keys.has(' ')) this.use(0);
    }
    if (this.attackUntil > t && p.state === 'idle') p.state = 'attack';
    if (this.sync.online) {
      this.networkCombat.tick(dt);
    } else if (this.knightField) {
      this.networkCombat.ensureMode();
      const paused = !!this.events.progressionPaused?.();
      this.knightField.tick(dt, paused);
      if (paused) {
        this.effects = this.effects.filter((e) => t - e.at < 850);
        this.fxHistory = this.fxHistory.filter((e) => t - e.at < 1000).slice(-24);
        return;
      }
    }
    if (this.sync.isHost) this.hostAI(dt);
    if (t >= this.lootAt) {
      const drop = this.drops.find((d) => distance(p, d) <= 13);
      if (drop) {
        this.lootAt = t + 350;
        this.sync.command({ type: 'loot', targetId: drop.id });
      }
    }
    if (!this.knight) p.mp = Math.min(p.maxMp, p.mp + dt * 1.35);
    const blend = 1 - Math.exp(-dt * 15);
    for (const r of this.remotes.values()) {
      r.rx += (r.x - r.rx) * blend;
      r.ry += (r.y - r.ry) * blend;
    }
    this.effects = this.effects.filter((e) => t - e.at < 850);
    this.fxHistory = this.fxHistory.filter((e) => t - e.at < 1000).slice(-24);
    if (this.seenFx.size > 256) this.seenFx = new Set(this.fxHistory.map((e) => e.id));
    this.sync.move(p);
    if (this.sync.online && this.sync.isHost && t >= this.netTick) {
      this.netTick = t + 250;
      this.sync.publishWorld({
        monsters: this.monsters.map((m) => ({ ...m, x: Math.round(m.x), y: Math.round(m.y) })),
        drops: this.drops,
        effects: this.fxHistory,
        characters: this.networkCombat.capture(),
      });
    }
    if (t >= this.hudTick) {
      this.hudTick = t + 120;
      this.events.hud();
    }
  }
}
