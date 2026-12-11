'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const database=require('../game/world/world.json');
require('../game/world/world-data.js');
require('../game/spells.js');
require('../game/world-runtime.js');
const W=CaladorWorld;
const endgame={level:150,statLevel:200,levelLocked:true};
test('offline database matches the canonical JSON; the full level and stat ranges are covered',()=>{
  assert.deepEqual(CaladorWorldData.WorldRegionDB,database.WorldRegionDB);
  assert.deepEqual(CaladorWorldData.ZoneEncounterDB,database.ZoneEncounterDB);
  assert.equal(W.zones.length,36);
  assert.equal(new Set(W.zones.map(z=>z.id)).size,36);
  assert.equal(W.regions.length,8);
  for(const r of W.regions){
    const related=W.zones.filter(z=>z.regionId===r.id);
    assert.ok(related.length>=4 && related.length<=5);
    assert.deepEqual(related.map(z=>z.id),r.zoneIds);
  }
  for(let level=1;level<=150;level++){
    assert.ok(W.zones.some(z=>z.regionId!=='r8' && z.minLevel<=level && z.maxLevel>=level),'level '+level);
  }
  for(let stat=1;stat<=200;stat++){
    assert.ok(W.zones.some(z=>z.regionId==='r8' && z.recommendedStatLevel[0]<=stat && z.recommendedStatLevel[1]>=stat));
  }
});
test('every weighted composition spawns legal units in rows and pays independent reward totals',()=>{
  for(const z of W.zones){
    for(const mode of Object.keys(W.modes)){
      const pool=mode==='boss'?[{weight:1,members:z.fieldBoss.formation}]:mode==='normal'?z.normalPools:z.elitePools;
      const total=pool.reduce((s,p)=>s+p.weight,0);
      let prior=0;
      for(const p of pool){
        const enc=W.encounter(endgame,z.id,mode,()=> (prior+p.weight/2)/total); prior+=p.weight;
        assert.equal(enc.zoneId,z.id);
        assert.equal(enc.enemies.length,p.members.length);
        assert.ok(enc.enemies.length>=1 && enc.enemies.length<=5);
        if(z.regionId==='r3')assert.ok(enc.enemies.length>=4);
        assert.equal(new Set(enc.enemies.map(e=>e.id)).size,enc.enemies.length);
        assert.equal(enc.xp,enc.enemies.reduce((s,e)=>s+e.exp,0));
        assert.equal(enc.statExp,enc.enemies.reduce((s,e)=>s+e.statExp,0));
        for(const e of enc.enemies){
          assert.ok(e.monsterId && [0,1].includes(e.row) && e.maxHp>0 && e.patternId && e.element);
          assert.ok(e.exp>=0 && e.statExp>0 && e.def>=0 && e.raceTags.length);
          if(z.id==='2-5')assert.ok(e.raceTags.includes('DEMON'));
          for(const rule of e.spellScrollDrops){
            assert.ok(CaladorSpells.all.some(s=>rule.tiers.includes(s.tier)&&rule.categories.includes(s.category)));
          }
        }
      }
    }
  }
});
test('Abyssos access requires hidden career, level 150 and relevant entry stat level',()=>{
  assert.equal(W.encounter({level:149,statLevel:200,levelLocked:true},'8-1','normal'),null);
  assert.equal(W.encounter({...endgame,levelLocked:false},'8-1','boss'),null);
  assert.equal(W.encounter({...endgame,statLevel:159},'8-4','boss'),null);
  assert.ok(W.encounter({...endgame,statLevel:160},'8-4','boss'));
  assert.equal(W.encounter(endgame,'bad-zone','normal'),null);
  assert.equal(W.encounter(endgame,'1-1','typo'),null);
});
test('drop only for defeated encounter members, once per unique spawn, from the declared scroll pool',()=>{
  const enc=W.encounter(endgame,'1-3','boss');
  const enemy=enc.enemies.find(e=>e.isBoss);
  const single=W.rollDrops(enc,[{id:enemy.id}],()=>0);
  assert.deepEqual(W.rollDrops(enc,[{id:enemy.id},{id:enemy.id},{id:'summon'}],()=>0),single);
  assert.ok(single.items.length && single.scrolls.length);
  assert.equal(CaladorSpells.get(single.scrolls[0].id).tier,1);
  assert.deepEqual(W.rollDrops(enc,[],()=>0),{items:[],scrolls:[]});
});
