import test from 'node:test';
import assert from 'node:assert/strict';
import { SkillAndPhaseController } from '../src/core/SkillAndPhaseController.js';
import { knightJobsData } from '../src/core/knightJobsData.js';
import { KnightField } from '../src/core/KnightField.js';
import { KnightTrial } from '../src/core/KnightTrial.js';

function arena(rank, overrides = {}) {
  const player = { x: 0, y: 0, dir: 0 },
    target = {
      name: '훈련 마족',
      id: 'unit',
      type: 'demon',
      x: 0,
      y: 15,
      hp: 1e7,
      maxHp: 1e7,
      def: 0,
    },
    ally = { x: 2, y: 4 };
  const world = {
    player,
    targets: () => [target],
    allies: () => [ally],
    random: () => 0.99,
    utility: () => true,
    move: (t, x, y) => {
      t.x += x;
      t.y += y;
    },
    relocate: (t, x, y) => Object.assign(t, { x, y }),
  };
  const c = new SkillAndPhaseController({ rank, level: 80, statLevel: 100, ...overrides }, world);
  const step = (n) => {
    for (let i = 0; i < Math.round(n * 60); i++) c.tick(1 / 60);
  };
  function cast(i) {
    c.combat = 6;
    c.resource = 100;
    c.recovery = 0;
    assert.ok(c.cast(i, target), c.lastError);
  }
  return { player, target, c, step, cast, ally };
}
for (const rank of Object.keys(knightJobsData)) {
  test(rank + '의 모든 고유 스킬·궁극기가 실행기에 연결된다', () => {
    for (const slot of [1, 2, 3, 4, 5]) {
      const { c, cast, target, step } = arena(rank);
      const skill = c.loadout[slot];
      if (!skill) continue;
      if (skill.shape === 'passive') {
        assert.equal(c.cast(slot, target), false);
        continue;
      }
      if (skill.requiresBuff) cast(5);
      cast(slot);
      assert.equal(c.visual.skill, skill.name);
      step(0.15);
      assert.ok(Number.isFinite(c.hp) && Number.isFinite(c.resource) && Number.isFinite(target.hp));
    }
  });
}
test('성기사 노마나 · 실제 교전 중에만 기도 채널 충전 및 성역 범위 버프', () => {
  const { c, target, ally, step } = arena('paladin');
  assert.equal(c.stats.maxMp, 0);
  assert.equal(c.cast(1, target), false);
  assert.ok(c.cast(0, target));
  step(0.2);
  assert.ok(c.cast(1, target));
  step(2.2);
  assert.ok(c.resource > 0);
  c.resource = 100;
  assert.ok(c.cast(5, target));
  assert.equal(ally.auras.sanctuary.mods.def, 0.3);
  assert.equal(c.stats.def, Math.round((10 + 80 * 3 + 100 * 2.5) * 1.3 * 1.3 * 100) / 100);
});
test('듀라한 두 번 부활 후 머리만 타격 가능, 60초 종료 뒤 쿨타임 복구', () => {
  const { c, step, target } = arena('dullahan');
  const fatal = () => c.damageTaken(1e9, { unavoidable: true });
  fatal();
  assert.equal(c.phase, 2);
  assert.equal(c.stats.def, 0);
  assert.equal(c.control('stun'), false);
  fatal();
  assert.equal(c.phase, 3);
  assert.ok(c.head);
  const hp = c.hp;
  fatal();
  assert.equal(c.hp, hp);
  assert.ok(c.cast(1, target));
  assert.ok(c.cast(1, target));
  assert.equal(c.cooldown(c.loadout[1]), 0);
  step(60.1);
  assert.ok(c.cooldown(c.loadout[1]) > 0);
  c.damageTaken(1e9, { part: 'head', unavoidable: true });
  assert.equal(c.phase, 1);
  assert.equal(c.head, null);
});
test('듀라한 다단 480%, 그림자 다섯 타격과 무적, 아크리치 게이지 재생', () => {
  const { c, cast, step, target } = arena('dullahan');
  const hp = target.hp;
  cast(2);
  step(0.65);
  assert.equal(hp - target.hp, 4 * Math.round(c.stats.atk * 1.2));
  const a = arena('shadow');
  a.cast(5);
  const saved = a.c.hp;
  a.c.damageTaken(9000);
  assert.equal(a.c.hp, saved);
  const max = a.target.hp;
  a.step(0.8);
  assert.equal(max - a.target.hp, 5 * Math.round(a.c.stats.atk * 1.4));
  const b = arena('knight');
  Object.assign(b.target, {
    hpInvulnerable: true,
    armorGauge: 20000,
    maxArmorGauge: 20000,
    gaugeMinHit: 20,
    gaugeRegenPerSec: 5,
  });
  b.cast(1);
  assert.equal(b.target.hp, b.target.maxHp);
  const gauge = b.target.armorGauge;
  assert.ok(gauge < 20000);
  b.step(1);
  assert.ok(b.target.armorGauge > gauge);
});
test('영혼 수확 · 가속 감쇠 · 숨은 직업의 독립 스탯 성장 · 소환수 피해', () => {
  const { c, cast, step, target } = arena('death', { statLevel: 199, level: 35 });
  cast(5);
  assert.ok(c.stats.effectiveStatLevel > 200);
  const peak = c.tempStatLevel;
  step(1);
  assert.ok(c.tempStatLevel < peak);
  cast(2);
  const before = target.hp;
  step(2);
  assert.ok(target.hp < before);
  for (let i = 0; i < 4; i++) c.onKill(target);
  assert.equal(c.level, 35);
  assert.equal(c.statLevel, 200);
});
test('바스티온 이동 고정·불사 한 번·혈액 갑옷 초과 흡혈 보호막', () => {
  const a = arena('bastion');
  a.cast(1);
  assert.equal(a.c.canMove, false);
  a.cast(5);
  a.c.damageTaken(1e9, { unavoidable: true });
  assert.equal(a.c.hp, 1);
  a.step(1);
  a.c.damageTaken(1e9, { unavoidable: true });
  assert.equal(a.c.hp, 1);
  a.step(2.1);
  a.c.damageTaken(1e9, { unavoidable: true });
  assert.equal(a.c.hp, a.c.maxHp);
  const b = arena('hell');
  b.cast(2);
  b.cast(1);
  assert.ok(b.c.shield > 0);
  assert.ok(b.c.shield <= b.c.maxHp * 0.25);
});
test('전투 프리셋은 필드 실행기에 적용되고 아크리치와 일반 리치 처치를 구분한다', () => {
  const p = { x: 10, y: 20, level: 1, dir: 0, pots: [1, 1] };
  const e = {
    p,
    trial: new KnightTrial(),
    map: { blocked: () => false, spawn: { x: 0, y: 0 } },
    monsters: [],
    sync: { id: 'local' },
    events: { hud() {}, save() {}, log() {}, previewActive: () => true },
    battleFx() {},
    move() {},
    kill() {},
    reward() {},
  };
  const f = new KnightField(e);
  f.select({ rank: 'shadow', level: 149, statLevel: 120 });
  f.setTarget('archlich');
  f.record('armor', f.dummy);
  assert.equal(e.trial.s.liches, 0);
  f.setTarget('lich');
  f.kill(f.dummy);
  assert.equal(e.trial.s.liches, 1);
  assert.equal(e.knight.statLevel, 120);
});
