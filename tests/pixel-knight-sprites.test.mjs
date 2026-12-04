import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pixelKnightSprites,
  PIXEL_KNIGHT_LAYERS,
  knightLayerOrder,
  samplePixelMotion,
  pixelScale,
} from '../src/graphics/pixelKnightSprites.js';
import { knightJobsData } from '../src/core/knightJobsData.js';
import { SkillAndPhaseController } from '../src/core/SkillAndPhaseController.js';

test('all playable knight ranks have six independent parts, four shading levels and six core motions', () => {
  assert.deepEqual(Object.keys(pixelKnightSprites).sort(), Object.keys(knightJobsData).sort());
  for (const s of Object.values(pixelKnightSprites)) {
    assert.ok(s.geometry.bodyToHead >= 2.3 && s.geometry.bodyToHead <= 2.5);
    assert.deepEqual(Object.keys(s.parts).sort(), [...PIXEL_KNIGHT_LAYERS].sort());
    assert.equal(
      new Set(['outline', 'shadow', 'midtone', 'highlight'].map((k) => s.palette[k])).size,
      4,
    );
    for (const key of ['idle', 'walk', 'attack', 'skill', 'ultimate', 'revive']) {
      assert.ok(s.motions[key]?.duration > 0, s.id + '/' + key);
      assert.ok(s.motions[key]?.pose, s.id + '/' + key);
    }
    assert.ok(Object.isFrozen(s.parts));
  }
});
test('rear-facing equipment sits behind the cape; every direction composites each part exactly once', () => {
  for (let dir = 0; dir < 8; dir++) {
    const order = knightLayerOrder(dir);
    assert.deepEqual([...order].sort(), [...PIXEL_KNIGHT_LAYERS].sort());
    if (dir >= 3 && dir <= 5) assert.ok(order.indexOf('weapon') < order.indexOf('cape'));
    else assert.ok(order.indexOf('weapon') > order.indexOf('armor'));
  }
  assert.deepEqual(knightLayerOrder(-1), knightLayerOrder(7));
});
test('contact holds the same sprite frame and resumes continuously within the original duration', () => {
  const def = { duration: 720, hitStop: 48 };
  const contact = (720 - 48) * 0.43;
  const begin = samplePixelMotion(def, contact + 1);
  const end = samplePixelMotion(def, contact + 47);
  assert.equal(begin.hitStopped, true);
  assert.equal(begin.progress, end.progress);
  assert.equal(begin.frame, end.frame);
  assert.equal(samplePixelMotion(def, contact + 49).hitStopped, false);
  assert.ok(samplePixelMotion(def, contact + 49).progress > end.progress);
  assert.equal(samplePixelMotion(def, 720).progress, 1);
  assert.equal(samplePixelMotion({ duration: 1000, hitStop: 0 }, 430).hitStopped, false);
});
test('preview scales remain whole art pixels at every input', () => {
  for (const value of [undefined, 0, 1, 1.8, 2.99, 4, 8, 99, NaN]) {
    const scale = pixelScale(value);
    assert.ok(Number.isInteger(scale) && scale >= 1 && scale <= 8);
  }
});
test('Dullahan reaches the real head-only phase and its 60-second window expires', () => {
  const player = { x: 0, y: 0, dir: 6 };
  const c = new SkillAndPhaseController(
    { rank: 'dullahan', level: 150, statLevel: 100 },
    { player, targets: () => [], random: () => 0.99 },
  );
  c.damageTaken(1e9, { unavoidable: true });
  assert.equal(c.phase, 2);
  c.damageTaken(1e9, { unavoidable: true });
  assert.equal(c.phase, 3);
  assert.ok(c.head.x < player.x, 'head is behind an east-facing body');
  assert.equal(c.noCooldown, 60);
  const hp = c.hp;
  assert.equal(c.damageTaken(100, { part: 'body', unavoidable: true }), 0);
  assert.equal(c.hp, hp);
  c.damageTaken(100, { part: 'head', unavoidable: true });
  assert.ok(c.head.hp < hp);
  for (let i = 0; i < 3601; i++) c.tick(1 / 60);
  assert.equal(c.noCooldown, 0);
  assert.ok(c.cooldown(c.loadout[1]) > 0);
});
