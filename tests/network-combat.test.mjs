import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { CharacterProgression } from '../src/core/CharacterProgression.js';
import { KnightField } from '../src/core/KnightField.js';
import { NetworkCombat } from '../src/network/NetworkCombat.js';
import { validCommand } from '../src/network/CombatState.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
function client(id, job, rank, level = 80) {
  const e = Object.create(GameEngine.prototype);
  const profile = {
    name: id,
    job,
    east: false,
    x: 100,
    y: 100,
    dir: 0,
    state: 'idle',
    level,
    xp: 0,
    gold: 0,
    pots: [10, 10],
  };
  Object.assign(e, {
    p: profile,
    ready: true,
    map: { width: 960, height: 640, spawn: { x: 100, y: 100 }, blocked: () => false },
    nav: { clear: () => true },
    keys: new Set(),
    path: [],
    remotes: new Map(),
    ai: new Map(),
    hostTimes: new Map(),
    effects: [],
    fxHistory: [],
    seenFx: new Set(),
    drops: [],
    monsters: [
      {
        id: 'm1',
        kind: 'slime',
        type: 'normal',
        x: 120,
        y: 100,
        homeX: 120,
        homeY: 100,
        hp: 1e7,
        maxHp: 1e7,
        def: 10,
        dir: 0,
      },
    ],
    events: {
      hud() {},
      save() {},
      log() {},
      sound() {},
      notice() {},
      auto() {},
      inputBlocked: () => false,
      progressionPaused: () => false,
    },
    sync: { id, online: false, isHost: false, roster: new Map() },
  });
  e.progression = new CharacterProgression(job, { rank, history: [rank] }, level);
  e.trial = e.progression;
  e.knightField = new KnightField(e, undefined, { initializeEnemies: false });
  e.networkCombat = new NetworkCombat(e);
  return e;
}
function room(a = ['knight', 'knight'], b = ['mage', 'spirit']) {
  const host = client('host', ...a),
    peer = client('peer', ...b);
  const roster = new Map(
    [host, peer].map((e) => [
      e.sync.id,
      {
        ...e.p,
        sessionId: e.sync.id + '-session',
        protocol: 3,
        character: JSON.stringify(e.snapshot()),
      },
    ]),
  );
  let sequence = 0;
  for (const e of [host, peer]) {
    e.sync.online = true;
    e.sync.isHost = e === host;
    e.sync.roster = roster;
    e.sync.command = (cmd) => host.command({ ...cmd, actorId: e.sync.id, id: 'cmd' + ++sequence });
    e.sync.reward = (id, reward) => {
      (id === host.sync.id ? host : peer).reward(reward);
    };
    for (const [id, p] of roster) if (id !== e.sync.id) e.remote(id, p);
  }
  host.networkCombat.tick(0.016);
  const publish = () => {
    const state = {
      version: 3,
      monsters: clone(host.monsters),
      drops: clone(host.drops),
      effects: clone(host.fxHistory),
      characters: clone(host.networkCombat.capture()),
    };
    peer.applyWorld(state);
    return state;
  };
  publish();
  return { host, peer, roster, publish };
}
test('peer skills are resolved once by host; replicas receive identical damage, mana and cooldowns', () => {
  const { host, peer, publish } = room();
  const before = peer.monsters[0].hp;
  assert.ok(peer.use(1));
  assert.ok(host.monsters[0].hp < before);
  assert.equal(peer.monsters[0].hp, before);
  const hp = host.monsters[0].hp;
  host.command({ type: 'skill', slot: 1, targetId: 'm1', actorId: 'peer', id: 'cmd1' });
  assert.equal(host.monsters[0].hp, hp);
  host.command({ type: 'skill', slot: 1, targetId: 'm1', actorId: 'peer', id: 'another' });
  assert.equal(host.monsters[0].hp, hp);
  publish();
  const authority = host.networkCombat.actors.get('peer').facade.knight;
  assert.equal(peer.monsters[0].hp, hp);
  assert.equal(peer.knight.resource, authority.resource);
  assert.deepEqual([...peer.knight.cooldowns], [...authority.cooldowns]);
});
test('kill reward and loot cannot be awarded twice, and use the killer level', () => {
  const { host, peer, publish } = room();
  host.monsters[0].hp = 1;
  peer.use(0);
  const actor = host.networkCombat.actors.get('peer');
  const xp = actor.body.xp;
  assert.ok(xp > 0);
  assert.equal(actor.facade.progression.s.spiritBond, 1);
  host.command({ type: 'skill', slot: 0, targetId: 'm1', actorId: 'peer', id: 'duplicateKill' });
  assert.equal(actor.body.xp, xp);
  const drop = host.drops[0];
  host.command({ type: 'loot', targetId: drop.id, actorId: 'peer', id: 'loot1' });
  const gold = actor.body.gold;
  host.command({ type: 'loot', targetId: drop.id, actorId: 'peer', id: 'loot2' });
  assert.equal(actor.body.gold, gold);
  assert.ok(gold > 0);
  publish();
  assert.equal(peer.p.xp, xp);
  assert.equal(peer.p.gold, gold);
});
test('host validates promotions and spirit contracts rather than accepting a client rank', () => {
  const { host, peer, publish } = room(['knight', 'knight'], ['mage', 'mage']);
  host.command({ type: 'promote', choice: 'archlich', actorId: 'peer', id: 'illegal' });
  assert.equal(host.networkCombat.actors.get('peer').facade.progression.s.rank, 'mage');
  peer.networkCombat.request({ type: 'promote', choice: 'spirit' });
  publish();
  assert.equal(peer.progression.s.rank, 'spirit');
  host.command({ type: 'contract', choice: 'water', actorId: 'peer', id: 'water' });
  publish();
  assert.equal(peer.progression.s.spiritType, 'water');
  host.command({
    type: 'attack',
    slot: 0,
    targetId: 'm1',
    actorId: 'peer',
    id: 'legacy-bypass',
    level: 999,
  });
  assert.equal(host.monsters[0].hp, 1e7);
});
test('host handoff restores summons, buffs, cooldowns and pending hit references', () => {
  const { host, peer, roster, publish } = room(['knight', 'knight'], ['mage', 'spirit']);
  host.command({ type: 'skill', slot: 4, actorId: 'peer', id: 'summon' });
  const c = host.networkCombat.actors.get('peer').facade.knight;
  c.buff('test', 8, { atk: 0.2 });
  c.pending.push({ target: host.monsters[0], at: c.elapsed + 0.5, skill: { id: 'test', coef: 1 } });
  publish();
  const before = clone(host.networkCombat.states.peer);
  roster.delete('host');
  peer.remotes.delete('host');
  peer.sync.isHost = true;
  peer.networkCombat.tick(0.1);
  const inherited = peer.networkCombat.actors.get('peer').facade.knight;
  assert.equal(inherited.summons.length, 1);
  assert.ok(inherited.cooldowns.get('summon') > 19);
  assert.ok(inherited.buffs.get('test').remaining < 8);
  assert.equal(inherited.pending[0].target, peer.monsters[0]);
  assert.ok(inherited.summons[0].remaining < before.save.combat.runtime.summons[0].remaining);
});
test('Dullahan head and the remaining 60-second window survive handoff without resetting', () => {
  const { host, peer, roster, publish } = room(['knight', 'knight'], ['knight', 'dullahan']);
  const c = host.networkCombat.actors.get('peer').facade.knight;
  c.damageTaken(1e9, { unavoidable: true });
  c.damageTaken(1e9, { unavoidable: true });
  host.networkCombat.tick(12);
  publish();
  assert.equal(peer.knight.phase, 3);
  assert.equal(peer.knight.noCooldown, 48);
  const hp = c.hp;
  host.award('peer', { hpLoss: 100, part: 'body' });
  assert.equal(c.hp, hp);
  host.award('peer', { hpLoss: 100, part: 'head' });
  assert.ok(c.hp < hp);
  publish();
  roster.delete('host');
  peer.remotes.delete('host');
  peer.sync.isHost = true;
  peer.networkCombat.tick(1);
  const inherited = peer.networkCombat.actors.get('peer').facade.knight;
  assert.equal(inherited.noCooldown, 47);
  assert.equal(inherited.phase, 3);
  assert.deepEqual(inherited.head, peer.knight.head);
});
test('shared enemy debuff timers tick once per world, not once per connected player', () => {
  const { host } = room();
  const c = host.networkCombat.actors.get('host').facade.knight;
  c.enemyEffect(host.monsters[0], 'slow', 10, { slow: 0.5 });
  host.networkCombat.tick(0.25);
  assert.equal(host.monsters[0].knightEffects.slow.remaining, 9.75);
});
test('malformed or stale inputs cannot bypass skill validation', () => {
  for (const slot of [-1, 10, 0.5, NaN, '1'])
    assert.equal(validCommand({ type: 'skill', slot }), false);
  const { host } = room();
  const hp = host.monsters[0].hp;
  host.command({
    type: 'skill',
    slot: 1,
    targetId: 'm1',
    actorId: 'peer',
    id: 'old',
    at: Date.now() - 20000,
  });
  assert.equal(host.monsters[0].hp, hp);
});
test('area protection affects another connected player and expires on the authority', () => {
  const { host, peer, publish } = room(['knight', 'paladin']);
  const caster = host.networkCombat.actors.get('host').facade.knight;
  const target = host.networkCombat.actors.get('peer').facade.knight;
  const before = target.stats.def;
  caster.resource = caster.resourceMax;
  const slot = caster.loadout.findIndex((s) => s?.id === 'sanctuary');
  assert.ok(slot >= 0);
  host.command({ type: 'skill', slot, actorId: 'host', id: 'sanctuary' });
  host.networkCombat.tick(0.1);
  assert.ok(target.stats.def > before);
  publish();
  assert.equal(peer.knight.stats.def, target.stats.def);
  for (let i = 0; i < 200; i++) host.networkCombat.tick(0.1);
  assert.equal(target.stats.def, before);
});
test('malformed join data cannot crash the host and blocked starting positions use spawn', () => {
  const { host, roster } = room();
  roster.set('late', {
    name: 'Late',
    job: 'mage',
    x: 0,
    y: 0,
    dir: 0,
    sessionId: 'late-session',
    character: 'null',
  });
  host.map.blocked = (x, y) => x === 0 && y === 0;
  host.networkCombat.tick(0.016);
  const actor = host.networkCombat.actors.get('late');
  assert.equal(actor.body.level, 1);
  assert.equal(actor.body.x, host.map.spawn.x);
  assert.equal(actor.facade.progression.s.rank, 'apprentice');
});
