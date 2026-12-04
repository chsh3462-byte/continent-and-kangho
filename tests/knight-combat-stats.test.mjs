import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLoadout, knightJobsById, knightJobsData } from '../src/core/knightJobsData.js';
import {
  calculateDamage,
  computeStats,
  decaySoulStacks,
  mergeModifiers,
  regenArmorGauge,
  resolveDamage,
} from '../src/core/CombatStatEngine.js';

const at = (rank, mods = {}, hpRatio = 1) => computeStats(rank, 100, 80, 0, 1, mods, hpRatio);
const load = (rank, slot) => getLoadout(rank)[slot];
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' ≠ ' + expected);
const unarmored = { hp: 10000, maxHp: 10000, def: 0 };

test('all eighteen canonical IDs resolve to the requested HP / attack / defense and legal loadouts', () => {
  const triples = [
    [110, 110, 110],
    [125, 115, 130],
    [145, 125, 155],
    [175, 145, 185],
    [130, 145, 130],
    [145, 175, 145],
    [130, 125, 120],
    [145, 155, 135],
    [165, 185, 150],
    [175, 125, 170],
    [220, 135, 210],
    [120, 130, 115],
    [150, 150, 125],
    [180, 180, 140],
    [125, 160, 120],
    [135, 195, 125],
    [165, 185, 155],
    [160, 175, 165],
  ];
  assert.equal(Object.keys(knightJobsData).length, 18);
  for (const [rank, job] of Object.entries(knightJobsData)) {
    assert.equal(knightJobsById[job.id], job);
    assert.deepEqual(
      [job.hpMultiplier, job.atkMultiplier, job.defMultiplier].map((v) => Math.round(v * 100)),
      triples[job.id - 1],
    );
    const bar = getLoadout(rank);
    assert.equal(bar.length, 10);
    assert.equal(bar[0].id, 'basic');
    assert.ok(bar[5] && bar[6] && bar[7] && bar[8] && bar[9], rank);
    for (const s of job.skills.concat(bar.filter(Boolean))) {
      assert.ok(s.id && s.name && s.shape);
      assert.ok(
        [s.coef, s.cost, s.cd, s.duration, s.range].every((v) => Number.isFinite(v) && v >= 0),
      );
    }
    assert.ok(job.specialTraits.condition);
    assert.equal(job.specialTraits.levelLocked, job.id === 17 || job.id === 18);
  }
  assert.equal(knightJobsById[13].name, '혈기사');
  assert.deepEqual(getLoadout('cadet').slice(1, 6), [null, null, null, null, null]);
});

test('growth clamps both permanent axes separately; only Death Knight can exceed 200', () => {
  const normal = computeStats('knight', 999, 900, 25);
  assert.equal(normal.level, 150);
  assert.equal(normal.effectiveStatLevel, 200);
  assert.equal(normal.maxHp, Math.round((500 + 150 * 45 + 200 * 30) * 1.1));
  const ghost = computeStats('death', 108, 200, 25.5);
  assert.equal(ghost.effectiveStatLevel, 225.5);
  close(ghost.atk, Math.round((20 + 108 * 4.5 + 225.5 * 3.5) * 1.85 * 100) / 100);
  assert.ok(ghost.atk > computeStats('death', 108, 200).atk);
  assert.ok(decaySoulStacks(20, 1) - 20 < decaySoulStacks(2, 1) - 2);
  close(decaySoulStacks(25, 4), decaySoulStacks(decaySoulStacks(25, 2), 2));
  close(decaySoulStacks(25, 4, 0.5), decaySoulStacks(25, 2));
  assert.equal(decaySoulStacks(2, 10000), 0);
});

test('knight mitigation, HP buffs and crit-independent base damage follow the formulas', () => {
  const knight = at('knight'),
    shield = at('knight', load('knight', 2).buff);
  assert.ok(shield.def > knight.def);
  assert.equal(shield.damageReduction, 0.25);
  const resolve = at('knight', load('knight', 5).buff);
  close(resolve.atk, knight.atk * 1.2);
  assert.equal(resolve.maxHp, Math.round(knight.maxHp * 1.15));
  const attack = { atk: 100, armorPen: 0.25, bonusDmgRate: 0.2 };
  const enemy = { def: 100 };
  assert.equal(calculateDamage(attack, enemy, load('knight', 1)), Math.round((180 * 100) / 175));
  assert.equal(calculateDamage(attack, { def: 100000 }, 1, { minDamageFloor: 12 }), 12);
  assert.equal(calculateDamage(attack, enemy, load('knight', 2)), 0);
});

test('holy jobs use only sacred power and retain a usable prayer, sanctuary affects allies', () => {
  for (const rank of ['paladin', 'templar', 'crusader', 'inquisitor', 'highInquisitor']) {
    assert.equal(at(rank).maxMp, 0);
    assert.equal(at(rank).maxResource, 100);
    assert.equal(load(rank, 6).id, 'prayer');
    assert.ok(load(rank, 6).combatOnly);
  }
  const field = load('paladin', 5);
  assert.deepEqual(field.buff, field.allies);
  assert.equal(field.allies.hpRegen * field.duration, 0.24);
  assert.equal(load('paladin', 2).cost, 25);
  assert.equal(load('templar', 1).shieldHp, 0.2);
  assert.equal(load('crusader', 2).debuff.stun, 1.5);
  assert.equal(at('crusader', load('crusader', 1).buff).damageReduction, 0.5);
});

test('holy judgment respects species, mark cap, penetration and shielded execute', () => {
  const attacker = { atk: 100, armorPen: 0.2 };
  const condemn = load('inquisitor', 2);
  assert.equal(calculateDamage(attacker, unarmored, condemn, { targetType: 'demon' }), 338);
  assert.equal(calculateDamage(attacker, unarmored, condemn), 260);
  assert.equal(calculateDamage(attacker, { def: 100 }, load('inquisitor', 5)), Math.round(420 / 1.6));
  const purge = load('highInquisitor', 1);
  assert.equal(calculateDamage(attacker, unarmored, purge), 380);
  assert.equal(calculateDamage(attacker, unarmored, purge, { brandStacks: 9 }), 520);
  assert.equal(load('highInquisitor', 3).id, 'brand');
  const enhanced = at('highInquisitor', load('highInquisitor', 5).buff);
  assert.equal(enhanced.armorPen, 0.6);
  const target = { hp: 250, maxHp: 1000 };
  assert.equal(resolveDamage({ atk: 5, executeBelow: 0.3 }, target, 1).hpDamage, 250);
  assert.equal(
    resolveDamage({ atk: 5, executeBelow: 0.3 }, { ...target, shield: 10 }, 1).hpDamage,
    0,
  );
});

test('warlord, dragon and dragon commander buffs follow the original slay or pact choice', () => {
  assert.equal(at('warlord', load('warlord', 1).buff).moveSpeed, 1.15);
  assert.equal(getLoadout('dragon', '용인화')[5].id, 'dragonForm');
  assert.equal(getLoadout('dragon', '용의 축복')[5].id, 'dragonBlessing');
  assert.equal(getLoadout('dragonLord', '용인화')[3].requiresBuff, 'trueDragonForm');
  assert.equal(getLoadout('dragonLord', '용의 축복')[3], null);
  assert.equal(getLoadout('dragonLord', 'pact')[5].id, 'trueDragonBlessing');
  assert.equal(getLoadout('dragonLord', 'slay')[5].buff.armorPen, 0.3);
  assert.equal(getLoadout('dragon', 'pact')[5].buff.critDmg, 0.4);
  assert.equal(load('dragonLord', 2).allies.atk, 0.25);
  assert.equal(load('dragonLord', 2).debuff.atk, -0.25);
});

test('juggernaut passive and bastion HP-defense scaling affect actual damage', () => {
  const jug = at('juggernaut');
  assert.equal(jug.maxHp, Math.round((500 + 100 * 45 + 80 * 30) * 1.75 * 1.2));
  assert.equal(jug.critTakenReduction, 0.3);
  const crit = calculateDamage(
    { atk: 100, critDmg: 2 },
    { critTakenReduction: jug.critTakenReduction },
    1,
    { critical: true },
  );
  assert.equal(crit, 140);
  assert.equal(calculateDamage({ atk: 100, def: 100 }, unarmored, load('juggernaut', 1)), 319);
  const bastion = { atk: 5, def: 50, hp: 250 };
  assert.equal(calculateDamage(bastion, unarmored, load('bastion', 2)), 1050);
  assert.equal(at('bastion', load('bastion', 1).buff).moveSpeed, 0);
});

test('dark, blood and shadow-line skills retain their HP, resource, crit and multi-hit semantics', () => {
  assert.ok(load('black', 1).onHitResource > 0);
  assert.equal(at('hell').lifesteal, 0.15);
  assert.equal(load('hell', 1).hpCost, 0.05);
  assert.equal(at('blood').lifesteal, 0.25);
  close(at('blood', {}, 0).atk, at('blood').atk * 1.45);
  assert.equal(load('blood', 4).id, 'bloodSlash');
  assert.equal(at('blood', load('blood', 5).buff).freeHpCost, true);
  assert.equal(at('shadow').critRate, 0.25);
  const combo = load('shadow', 5);
  assert.equal(calculateDamage({ atk: 100 }, unarmored, combo) * combo.hits, 700);
  assert.equal(at('phantom').evasion, 0.25);
  assert.equal(load('phantom', 1).armorPen, 0.35);
});

test('Dullahan revivals replace defense and reroute only head hits; Arch Lich armor absorbs hits independently', () => {
  const body = computeStats('dullahan', 150, 200, 0, 3, { def: 0.8 });
  assert.equal(body.def, 0);
  assert.equal(body.atkSpeed, 1.5);
  assert.equal(body.ccImmune, true);
  assert.equal(body.cooldownMultiplier, 0.6);
  close(computeStats('dullahan', 150, 200, 0, 2).atk, (20 + 150 * 4.5 + 200 * 3.5) * 2.3);
  const attacker = { atk: 100 };
  assert.equal(resolveDamage(attacker, body, 1).hpDamage, 0);
  assert.equal(resolveDamage(attacker, body, 1, { indirect: true }).hpDamage, 0);
  assert.equal(resolveDamage(attacker, body, 1, { headHit: true }).hpDamage, 100);
  const dance = load('dullahan', 2);
  assert.equal(calculateDamage(attacker, unarmored, dance) * dance.hits, 480);
  const lich = {
    hpInvulnerable: true,
    armorGauge: 80,
    maxArmorGauge: 100,
    gaugeMinHit: 30,
    gaugeRegenPerSec: 9,
  };
  assert.equal(resolveDamage(attacker, lich, 0.2).gaugeDamage, 0);
  const impact = resolveDamage(attacker, lich, 5);
  assert.equal(impact.gaugeDamage, 80);
  assert.equal(impact.hpDamage, 0);
  assert.equal(regenArmorGauge(lich, 1), 89);
  assert.equal(regenArmorGauge(lich, 6), 100);
  assert.equal(lich.armorGauge, 80);
  const shield = resolveDamage(attacker, { shield: 60, hp: 15 }, 1);
  assert.deepEqual([shield.shieldDamage, shield.hpDamage], [60, 15]);
});

test('active effects merge without mutating the source and strongest penetration wins', () => {
  const guard = { def: 0.2, damageReduction: 0.2, armorPen: 0.4 };
  const active = mergeModifiers(guard, { def: 0.15, damageReduction: 0.5, armorPen: 0.3 });
  close(active.damageReduction, 0.6);
  close(active.def, 0.35);
  assert.equal(active.armorPen, 0.4);
  assert.equal(guard.def, 0.2);
});
