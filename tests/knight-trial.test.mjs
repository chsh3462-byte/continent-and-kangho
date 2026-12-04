import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KnightTrial, RANKS } from '../src/core/KnightTrial.js';

const act = (t, ...ids) => {
  for (const id of ids) assert.equal(t.act(id), true, id);
};
const promote = (t, id) => assert.equal(t.advance(id), true, id);
function knight() {
  const t = new KnightTrial();
  assert.equal(t.advance('knight'), false);
  act(t, 'train');
  assert.equal(t.advance('knight'), false);
  act(t, 'basic');
  promote(t, 'knight');
  return t;
}
function branch(id, place) {
  const t = knight();
  act(t, 'train');
  assert.equal(t.advance(id), false);
  act(t, place);
  promote(t, id);
  return t;
}
test('the 16 regular entries and 2 hidden classes each have a reachable route', () => {
  assert.equal(Object.keys(RANKS).length - 1, 18);
  const t = branch('paladin', '성국');
  act(t, 'train', 'holyQuest');
  const judge = new KnightTrial(structuredClone(t.s));
  promote(t, 'templar');
  act(t, 'train');
  assert.equal(t.s.rank, 'crusader');
  promote(judge, 'inquisitor');
  for (let i = 0; i < 3; i++) act(judge, 'demons');
  assert.equal(judge.canAdvance('highInquisitor'), false);
  act(judge, 'demons');
  promote(judge, 'highInquisitor');

  for (const choice of ['slay', 'pact']) {
    const d = branch('warlord', '무한 전쟁터');
    act(d, 'train', choice);
    promote(d, 'dragon');
    const ultimate = d.ultimate;
    act(d, 'train');
    promote(d, 'dragonLord');
    assert.equal(d.ultimate, ultimate);
  }
  const j = branch('warlord', '무한 전쟁터');
  act(j, 'train', 'damage', 'damage');
  assert.equal(j.s.damage, 10000);
  assert.equal(j.canAdvance('juggernaut'), false);
  j.onDamage(1);
  promote(j, 'juggernaut');
  act(j, 'boss', 'guard');
  assert.equal(j.s.survived, 0);
  act(j, 'train');
  assert.equal(j.s.level, 149);
  for (let i = 0; i < 5; i++) act(j, 'boss');
  act(j, 'train');
  promote(j, 'bastion');

  const b = branch('black', '이교도 은신처');
  act(b, 'train', 'oath');
  const shadow = new KnightTrial(structuredClone(b.s));
  promote(b, 'hell');
  for (let i = 0; i < 5; i++) act(b, 'drain');
  act(b, 'train');
  assert.equal(b.s.rank, 'blood');
  act(shadow, 'absorb', 'absorb', 'absorb');
  assert.equal(shadow.canAdvance('shadow'), false);
  act(shadow, 'train');
  promote(shadow, 'shadow');
  for (let i = 0; i < 5; i++) act(shadow, 'liches');
  act(shadow, 'train');
  assert.equal(shadow.s.rank, 'phantom');
});
test('choices are exclusive; hidden levels stay fixed after resume', () => {
  for (const [choice, event, id] of [
    ['accept', 'ordeal', 'death'],
    ['refuse', 'breakArmor', 'dullahan'],
  ]) {
    const t = knight();
    act(t, choice);
    assert.equal(t.act(choice === 'accept' ? 'refuse' : 'accept'), false);
    assert.equal(t.canAdvance(id), false);
    act(t, event);
    promote(t, id);
    const saved = new KnightTrial(JSON.parse(JSON.stringify(t.s)));
    saved.levelTo(150);
    assert.equal(saved.s.level, 4);
    assert.equal(saved.routes().length, 0);
    assert.equal(saved.s.rank, id);
  }
});
test('mixed XP blocks the demon-only route', () => {
  const t = branch('paladin', '성국');
  act(t, 'train', 'holyQuest');
  promote(t, 'inquisitor');
  t.levelTo(81, '필드');
  for (let i = 0; i < 4; i++) act(t, 'demons');
  assert.equal(t.s.level, 150);
  assert.equal(t.canAdvance('highInquisitor'), false);
});
