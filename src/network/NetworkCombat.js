import { CharacterProgression } from '../core/CharacterProgression.js';
import { KnightField } from '../core/KnightField.js';
import { captureCombat, restoreCombat, validCommand, NETWORK_VERSION } from './CombatState.js';
import { regenArmorGauge } from '../core/CombatStatEngine.js';

const copy = (value) => JSON.parse(JSON.stringify(value));
const bounded = (n, min, max, fallback = min) =>
  Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
const advanced = (job) => job === 'knight' || job === 'mage';

// One authority per map, including its own avatar. Rendering clients never tick damage.
export class NetworkCombat {
  constructor(engine) {
    this.engine = engine;
    this.actors = new Map();
    this.states = {};
    this.seen = new Set();
    this.mode = '';
    this.requestAt = 0;
    this.lastNotice = '';
    this.lastRelocation = '';
  }
  ensureMode() {
    const e = this.engine;
    const mode = e.sync.online ? (e.sync.isHost ? 'host' : 'client') : 'offline';
    if (mode !== this.mode) {
      this.actors.clear();
      this.mode = mode;
      this.seen.clear();
      this.requestAt = 0;
      if (mode === 'offline') this.states = {};
    }
    return mode;
  }
  roster() {
    const e = this.engine;
    return e.sync.roster || new Map();
  }
  ensureActors() {
    if (this.ensureMode() !== 'host') return;
    const e = this.engine,
      roster = this.roster();
    for (const [id, profile] of roster) {
      if (!advanced(profile.job)) continue;
      const old = this.actors.get(id);
      if (old?.sessionId === profile.sessionId) continue;
      let initial;
      try {
        initial = JSON.parse(profile.character || '{}') || {};
      } catch {
        initial = {};
      }
      const restored = this.states[id]?.sessionId === profile.sessionId ? this.states[id] : null;
      const save = restored?.save || initial;
      const level = Math.floor(bounded(save.level, 1, 150, 1));
      const body = {
        name: String(profile.name || '여행자'),
        job: profile.job,
        east: !!profile.east,
        dir: profile.dir || 0,
        x: bounded(profile.x, 0, e.map.width, e.map.spawn.x),
        y: bounded(profile.y, 0, e.map.height, e.map.spawn.y),
        state: 'idle',
        level,
        xp: bounded(save.xp, 0, level * 100 - 1),
        gold: bounded(save.gold, 0, 1e12),
        pots: [0, 1].map((i) => Math.floor(bounded(save.pots?.[i], 0, 1e6, 10))),
      };
      const facade = Object.create(Object.getPrototypeOf(e));
      if (e.map.blocked(body.x, body.y)) Object.assign(body, e.map.spawn);
      const actor = {
        id,
        sessionId: profile.sessionId,
        facade,
        body,
        notice: restored?.notice || { seq: 0, text: '' },
        relocation: restored?.relocation || { seq: 0, x: body.x, y: body.y },
        position: { x: profile.x, y: profile.y },
        elapsed: 0,
      };
      Object.assign(facade, {
        p: body,
        ready: true,
        map: e.map,
        nav: e.nav,
        monsters: e.monsters,
        effects: e.effects,
        fxHistory: e.fxHistory,
        seenFx: e.seenFx,
        keys: new Set(),
        path: [],
        auto: false,
        remotes: new Map(),
        hiddenUntil: 0,
        sync: { id, isHost: true },
        events: {
          log() {},
          hud() {},
          save() {},
          auto() {},
          sound() {},
          notice: (text) => this.notice(actor, text),
        },
        notify: (text) => this.notice(actor, text),
        kill: (target) => e.kill(target, id),
        battleFx: (...args) => e.battleFx(...args),
      });
      facade.progression = new CharacterProgression(profile.job, save.progression, level);
      facade.trial = facade.progression;
      facade.knightField = new KnightField(facade, save.combat, {
        initializeEnemies: !e.monsters.some((m) => m.type),
      });
      const c = facade.knight;
      this.rebind(actor);
      if (restored) {
        restoreCombat(c, restored.save.combat, e.monsters);
        if (restored.ally) Object.assign(facade.knightField.ally, copy(restored.ally));
        Object.assign(body, restored.position || {});
        body.auras = copy(restored.auras || {});
      }
      this.actors.set(id, actor);
    }
    for (const id of this.actors.keys()) if (!roster.has(id)) this.actors.delete(id);
  }
  notice(actor, text) {
    actor.notice = { seq: actor.notice.seq + 1, text: String(text).slice(0, 120) };
  }
  relocated(actor) {
    actor.relocation = { seq: actor.relocation.seq + 1, x: actor.body.x, y: actor.body.y };
  }
  updatePosition(actor, dt) {
    const e = this.engine,
      profile =
        actor.id === e.sync.id ? e.p : e.remotes.get(actor.id) || this.roster().get(actor.id);
    if (!profile) return;
    actor.elapsed = Math.min(2, actor.elapsed + dt);
    if (profile.x !== actor.position.x || profile.y !== actor.position.y) {
      const dx = profile.x - actor.body.x,
        dy = profile.y - actor.body.y,
        distance = Math.hypot(dx, dy);
      const c = actor.facade.knight,
        allowance = 69 * c.stats.moveSpeed * (actor.elapsed + 0.2) + 4;
      if (
        c.canMove &&
        Number.isFinite(distance) &&
        distance <= allowance &&
        !e.map.blocked(profile.x, profile.y) &&
        e.nav.clear(actor.body, profile)
      ) {
        actor.body.x = profile.x;
        actor.body.y = profile.y;
      } else this.relocated(actor);
      actor.position = { x: profile.x, y: profile.y };
      actor.elapsed = 0;
    }
    actor.body.dir = bounded(profile.dir, 0, 7);
    actor.body.state = profile.state === 'walk' ? 'walk' : 'idle';
  }
  request(input) {
    const e = this.engine;
    if (!e.sync.online || !validCommand(input)) return false;
    if (!this.states[e.sync.id] && !e.sync.isHost) {
      e.notify('전투 상태를 동기화하고 있습니다.');
      return false;
    }
    const time = Date.now();
    if (time < this.requestAt) return false;
    this.requestAt = time + (input.type === 'skill' ? 120 : 350);
    e.sync.command(input);
    return true;
  }
  command(cmd) {
    this.ensureActors();
    const actor = this.actors.get(cmd.actorId);
    if (!actor) return false;
    if (!validCommand(cmd) || cmd.type === 'attack') return true;
    if (cmd.id && this.seen.has(cmd.id)) return true;
    if (cmd.id) {
      this.seen.add(cmd.id);
      if (this.seen.size > 2048) this.seen.delete(this.seen.values().next().value);
    }
    if (cmd.at && Math.abs(Date.now() - cmd.at) > 15000) return true;
    this.updatePosition(actor, 0);
    const f = actor.facade,
      progress = f.progression;
    if (cmd.type === 'skill') {
      const target = this.engine.monsters.find((m) => m.id === cmd.targetId && m.hp > 0);
      if (!f.knight.cast(cmd.slot, target)) this.notice(actor, f.knight.lastError);
    } else if (cmd.type === 'promote') {
      if (progress.advance(cmd.choice)) {
        const snapshot = f.knight.snapshot();
        f.knightField.configure({ statLevel: snapshot.statLevel });
        // Rebind shared-world and relocation hooks after replacing the controller.
        this.rebind(actor);
        this.notice(actor, progress.name + ' 전직 완료');
      } else this.notice(actor, '전직 조건이 충족되지 않았습니다.');
    } else if (cmd.type === 'contract') {
      if (progress.choose(cmd.choice)) {
        f.knight.spiritType = progress.s.spiritType;
        f.knight.spiritGrade = progress.spiritGrade;
        f.knight.refresh();
        this.notice(actor, '계약 선택이 반영되었습니다.');
      }
    } else if (cmd.type === 'loot') {
      const i = this.engine.drops.findIndex(
        (d) => d.id === cmd.targetId && Math.hypot(d.x - actor.body.x, d.y - actor.body.y) < 24,
      );
      if (i >= 0) {
        const [drop] = this.engine.drops.splice(i, 1);
        this.reward(actor.id, { gold: drop.gold, potion: drop.potion ?? -1 });
      }
    }
    this.capture();
    this.applyOwn();
    return true;
  }
  rebind(actor) {
    const c = actor.facade.knight;
    if (c.networkBound) return;
    c.networkBound = true;
    c.world.sharedEnemies = true;
    c.world.allies = () => [
      ...c.allies,
      ...[...this.actors.values()].filter((a) => a.id !== actor.id).map((a) => a.body),
    ];
    const relocate = c.world.relocate,
      respawn = c.world.respawn,
      utility = c.world.utility;
    c.world.relocate = (target, x, y) => {
      relocate(target, x, y);
      if (target === actor.body) this.relocated(actor);
    };
    c.world.respawn = () => {
      respawn();
      this.relocated(actor);
    };
    c.world.utility = (id, controller) => {
      const ok = utility(id, controller);
      if (ok && id === 'recall') this.relocated(actor);
      return ok;
    };
  }
  reward(id, reward) {
    this.ensureActors();
    const actor = this.actors.get(id);
    if (!actor) return false;
    actor.facade.reward(reward);
    return true;
  }
  bodies() {
    return [...this.actors.values()].map((a) => ({
      id: a.id,
      body: a.facade.knight.head || a.body,
    }));
  }
  tick(dt) {
    if (this.ensureMode() !== 'host') return;
    this.ensureActors();
    const first = this.actors.values().next().value?.facade.knight;
    for (const m of this.engine.monsters) {
      first?.updateEnemy(m, dt);
      if (m.hpInvulnerable) m.armorGauge = regenArmorGauge(m, dt);
      if (!m.knightEffects?.brand) m.brandStacks = 0;
    }
    for (const actor of this.actors.values()) {
      this.updatePosition(actor, dt);
      const f = actor.facade;
      f.monsters = this.engine.monsters;
      f.effects = this.engine.effects;
      for (const [id, aura] of Object.entries(actor.body.auras || {})) {
        aura.remaining -= dt;
        if (aura.remaining <= 0) {
          delete actor.body.auras[id];
          f.knight.buffs.delete('ally:' + id);
        } else
          f.knight.buffs.set('ally:' + id, { remaining: aura.remaining + dt, mods: aura.mods });
      }
      f.knightField.tick(dt, false);
      this.rebind(actor);
    }
    this.capture();
    this.applyOwn();
  }
  capture() {
    this.states = Object.fromEntries(
      [...this.actors].map(([id, a]) => [
        id,
        {
          version: NETWORK_VERSION,
          sessionId: a.sessionId,
          save: { ...a.facade.snapshot(), combat: captureCombat(a.facade.knight) },
          position: { x: a.body.x, y: a.body.y },
          ally: copy(a.facade.knightField.ally),
          auras: copy(a.body.auras || {}),
          relocation: a.relocation,
          notice: a.notice,
        },
      ]),
    );
    return this.states;
  }
  receive(states) {
    this.ensureMode();
    this.states = states && typeof states === 'object' ? states : {};
    this.applyOwn();
  }
  applyOwn() {
    const e = this.engine,
      state = this.states[e.sync.id];
    if (
      !state ||
      state.version !== NETWORK_VERSION ||
      state.sessionId !== this.roster().get(e.sync.id)?.sessionId ||
      !e.progression
    )
      return;
    const before = JSON.stringify(e.progression.s);
    Object.assign(e.progression.s, copy(state.save.progression));
    if (e.knight.rank !== state.save.combat.rank) e.knightField.configure(state.save.combat);
    restoreCombat(e.knight, state.save.combat, e.monsters);
    for (const key of ['xp', 'gold', 'pots']) e.p[key] = copy(state.save[key]);
    if (state.ally) Object.assign(e.knightField.ally, copy(state.ally));
    const relocation = state.sessionId + '/' + state.relocation.seq;
    if (state.relocation.seq && relocation !== this.lastRelocation) {
      this.lastRelocation = relocation;
      Object.assign(e.p, { x: state.relocation.x, y: state.relocation.y });
      e.path = [];
      e.chasing = false;
      e.queued = null;
    }
    const notice = state.sessionId + '/' + state.notice.seq;
    if (state.notice.seq && notice !== this.lastNotice) {
      this.lastNotice = notice;
      e.events.notice(state.notice.text);
      e.events.log(state.notice.text);
    }
    if (before !== JSON.stringify(e.progression.s)) e.events.progressionChanged?.();
  }
}
