import test from 'node:test';
import assert from 'node:assert/strict';
import { CharacterProgression } from '../src/core/CharacterProgression.js';
import { mageJobsData } from '../src/core/mageJobsData.js';
import { SkillAndPhaseController } from '../src/core/SkillAndPhaseController.js';
import { KnightField } from '../src/core/KnightField.js';

test('both elemental branches merge into the great sage, all gates require their parent and level', () => {
  for (const branch of ['archmage', 'elementalMaster']) {
    const p = new CharacterProgression('mage');
    assert.equal(p.advance('mage'), false);
    p.levelTo(4);
    assert.equal(p.advance('mage'), true);
    assert.equal(p.advance('sage'), false);
    p.levelTo(30);
    assert.equal(p.advance('elementalist'), true);
    assert.equal(p.advance(branch), false);
    p.levelTo(80);
    assert.equal(p.advance(branch), true);
    p.levelTo(150);
    assert.equal(p.advance('sage'), true);
    assert.equal(p.s.level, 150);
  }
});
test('spirit summoner remains second class at cap, type and grade evolve and survive reload', () => {
  const p = new CharacterProgression('mage', null, 30);
  assert.ok(p.advance('spirit'));
  for (let i = 0; i < 120; i++) p.onKill('normal');
  p.levelTo(150);
  assert.deepEqual(p.routes(), []);
  assert.equal(p.spiritGrade, 5);
  assert.ok(p.choose('water'));
  const restored = new CharacterProgression('mage', JSON.parse(JSON.stringify(p.s)), p.s.level);
  assert.equal(restored.spiritName, '정령왕 물 정령');
  assert.equal(restored.s.rank, 'spirit');
});
test('rune and demon paths reach their own fourth tiers; archlich only follows lich', () => {
  for (const route of [
    ['arcanist', 'runeMage', 'runeMaster'],
    ['darkMage', 'warlock', 'demonContractor'],
    ['darkMage', 'necromancer', 'lich'],
  ]) {
    const p = new CharacterProgression('mage', null, 30);
    for (const [i, rank] of route.entries()) {
      p.levelTo([30, 80, 150][i]);
      assert.ok(p.advance(rank));
    }
    assert.equal(p.advance('archlich'), false);
    for (let i = 0; i < 50; i++) p.onKill('normal');
    assert.equal(p.advance('archlich'), route[2] === 'lich');
  }
  assert.deepEqual(
    Object.values(mageJobsData)
      .filter((r) => r.hidden)
      .map((r) => r.id),
    ['archlich'],
  );
});
test('normal knight progression counts real combat, has no training shortcuts and persists hidden locks', () => {
  const p = new CharacterProgression('knight');
  p.levelTo(4);
  assert.equal(p.advance('knight'), false);
  for (let i = 0; i < 3; i++) p.onKill('normal');
  assert.ok(p.advance('knight'));
  assert.deepEqual(p.actions(), []);
  assert.equal(p.choose('train'), false);
  assert.ok(p.choose('수락'));
  assert.equal(p.advance('death'), false);
  p.onKill('boss');
  assert.ok(p.advance('death'));
  p.levelTo(150);
  assert.equal(p.s.level, 4);
  const restored = new CharacterProgression('knight', p.s, 4);
  assert.equal(restored.maxTrainingLevel, 4);
});
test('legacy character migration retains level without importing a trial character', () => {
  assert.equal(new CharacterProgression('knight', null, 80).s.rank, 'knight');
  assert.equal(new CharacterProgression('mage', null, 80).s.rank, 'mage');
  const p = new CharacterProgression(
    'mage',
    { rank: 'spirit', level: Infinity, spiritType: '<script>', spiritBond: NaN },
    200,
  );
  assert.equal(p.s.level, 150);
  assert.equal(p.spiritGrade, 1);
  assert.equal(p.s.spiritType, 'fire');
});
for (const rank of Object.keys(mageJobsData))
  test(`${rank}: skills spend mana, deal damage, summon, and enforce cooldown`, () => {
    const p = { x: 0, y: 0, dir: 0 },
      target = { x: 20, y: 0, hp: 1e8, maxHp: 1e8, def: 10 };
    const c = new SkillAndPhaseController(
      { rank, level: 150, spiritType: 'fire', spiritGrade: 5 },
      {
        player: p,
        targets: () => [target],
        allies: () => [],
        utility: () => true,
        random: () => 1,
        move: (s, x, y) => {
          s.x += x;
          s.y += y;
        },
      },
    );
    assert.ok(Number.isFinite(c.stats.atk));
    for (let i = 0; i < c.loadout.length; i++) {
      const skill = c.loadout[i];
      if (!skill) continue;
      c.resource = c.resourceMax;
      c.recovery = 0;
      c.cooldowns.clear();
      const hp = target.hp;
      assert.ok(c.cast(i, target), `${rank}: ${skill.name}: ${c.lastError}`);
      if (skill.coef) assert.ok(target.hp < hp);
      assert.equal(c.cast(i, target), false);
    }
    if (c.loadout.some((s) => s?.id === 'summon')) assert.ok(c.summons.length > 0);
    c.tick(1);
    assert.ok(Number.isFinite(p.hp) && Number.isFinite(p.mp));
  });
test('official armor break makes archlich killable and respawn restores the full gauge', () => {
  const p = { x: 0, y: 0, dir: 0, pots: [10, 10] };
  const progression = new CharacterProgression('mage', { rank: 'lich' }, 150);
  const e = {
    p,
    progression,
    map: { blocked: () => false, spawn: { x: 0, y: 0 } },
    monsters: [],
    sync: { id: 'local' },
    events: { log() {} },
    battleFx() {},
    kill() {},
  };
  const f = new KnightField(e);
  const target = { type: 'archlich', homeX: 20, homeY: 0 };
  f.respawnEnemy(target);
  f.controller.strike(target, { id: 'test', coef: 1e6 });
  assert.equal(target.hpInvulnerable, false);
  f.controller.strike(target, { id: 'test', coef: 1e6 });
  assert.equal(target.hp, 0);
  assert.equal(progression.s.souls, 1);
  f.respawnEnemy(target);
  assert.equal(target.hpInvulnerable, true);
  assert.equal(target.armorGauge, target.maxArmorGauge);
});
