'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
require('../game/spells.js');
const db = globalThis.CaladorSpells;
const fresh = (jobId,level,other = {}) => ({jobId,level,learnedSpells:[],equippedSpells:[],...other});

test('every printed spell cell matches v5 in tier and spell-number order',() => {
  const raw = db.all.map(s => '[Lv.'+s.reqLevel+'] '+s.name+' ('+s.target+')\n'+s.description).join('\n');
  assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),
    'b32d4c03e9d8917147d026f37bab8a4dfbdb2e2755069915b72cb8d66ff161c3');
  assert.equal(db.all.length,450);
  assert.equal(new Set(db.all.map(s => s.id)).size,450);
  for (const category of Object.keys(db.categories)) for(let tier=1;tier<=5;tier++) {
    const entries=db.all.filter(s=>s.category===category && s.tier===tier);
    assert.equal(entries.length,10);
    assert.ok(entries.every(s=>s.mpCost===[10,25,45,70,105][tier-1] && (s.mult>0 || s.effects.length) && db.get(s.id)===s));
  }
});
test('job and level gate study, and higher promotions preserve learned spells',() => {
  const p=fresh('adventurer',150);
  assert.equal(db.learn(p,'FIRE-1-01'),false);
  p.jobId='mage';p.level=4;
  assert.equal(db.learn(p,'FIRE-1-01'),true);
  assert.equal(db.learn(p,'FIRE-1-01'),true);
  assert.equal(db.learn(p,'ICE-1-02'),false);
  p.level=150;
  assert.equal(db.learn(p,'FIRE-4-01'),false);
  for(const [job,maxSlots,maxTier] of [['mage',2,1],['elementalist',3,2],['archmage',4,3],['sage',5,5],['archlich',5,5]]) {
    p.jobId=job;
    assert.equal(db.limits(p).maxSlots,maxSlots);
    assert.equal(db.limits(p).maxTier,maxTier);
  }
  assert.equal(db.learn(p,'FIRE-5-01'),true);
  assert.deepEqual(p.learnedSpells,['FIRE-1-01','FIRE-5-01']);
});
test('five slots, duplicate prevention, permanent learning and battle snapshot',() => {
  const p=fresh('runeMaster',150);
  for(const [index,category] of ['FIRE','ICE','LIGHTNING','EARTH','WIND'].entries()) {
    const id=category+'-5-01';
    assert.ok(db.learn(p,id));
    assert.ok(db.equip(p,id,index));
  }
  assert.equal(db.equip(p,'FIRE-5-01',4),false);
  assert.equal(db.equip(p,'FIRE-5-01',5),false);
  const ids=db.startBattle(p);
  assert.equal(db.startBattle(p),ids);
  assert.ok(Object.isFrozen(ids) && ids.length===5);
  assert.equal(db.learn(p,'BUFF-1-01'),false);
  assert.equal(db.unequip(p,1),false);
  assert.equal(db.equip(p,'FIRE-5-01',0),false);
  p.equippedSpells[2]=null;
  assert.deepEqual(db.usable(p).map(s=>s.id),ids);
  db.endBattle(p);
  assert.equal(db.unequip(p,1),true);
  assert.equal(db.usable(p).length,3);
  assert.equal(p.learnedSpells.length,5);
});
test('spirit contract adds two restricted slots, spirit king unlocks forbidden books',() => {
  const p=fresh('spirit',150,{spiritId:'water',spiritGrade:1});
  assert.equal(db.limits(p).maxSlots,5);
  assert.equal(db.learn(p,'SPIRIT-5-01'),false);
  for(const id of ['SPIRIT-1-06','SPIRIT-1-07','BUFF-1-01']) assert.ok(db.learn(p,id));
  assert.equal(db.equip(p,'BUFF-1-01',3),false);
  assert.equal(db.equip(p,'SPIRIT-1-06',3),false);
  assert.equal(db.equip(p,'SPIRIT-1-07',4),true);
  p.spiritGrade=4;
  assert.ok(db.learn(p,'SPIRIT-5-01'));
  assert.ok(db.equip(p,'SPIRIT-5-01',3));
  p.spiritId='';
  assert.equal(db.limits(p).maxSlots,3);
  assert.deepEqual(db.usable(p),[]);
  assert.ok(p.learnedSpells.includes('SPIRIT-5-01'));
});
test('base ratios, multi-hit, ally support, penetration and target-dependent damage',() => {
  assert.equal(db.get('FIRE-2-05').mult,2.85);
  assert.equal(db.get('FIRE-2-05').hits,3);
  assert.equal(db.get('FIRE-5-07').mult,7);
  assert.equal(db.get('FIRE-5-07').hits,5);
  assert.equal(db.get('BUFF-1-06').mult,0);
  assert.deepEqual(db.get('BUFF-1-06').effects.map(e=>[e.kind,e.value]),[['heal',.18]]);
  const target={hp:80,maxHp:100,marks:[]}, context={caster:{},target,targets:[target],value:()=>0};
  assert.equal(db.hitMods(db.get('FIRE-1-09'),context).pen,.1);
  assert.equal(db.hitMods(db.get('FIRE-3-09'),context).bonus,0);
  target.hp=35;
  assert.equal(db.hitMods(db.get('FIRE-3-09'),context).bonus,.4);
});
