'use strict';
const assert=require('node:assert/strict');
const zones=Object.values(require('../game/world/world.json').ZoneEncounterDB);
require('../game/spells.js');
require('../game/combat.js');
const {create}=globalThis.CaladorCombat;
const lookup=id=>zones.find(z=>z.id===id);
function build(zoneId,player={},options={}) {
  const z=lookup(zoneId),boss=z.fieldBoss;
  const templates=[...z.normalMonsters,...z.eliteMonsters,...boss.members];
  const members=boss.formation.map(({monsterId,row},i)=>{
    const unit=templates.find(m=>m.id===monsterId);
    return {...unit,id:unit.id+'@'+i,monsterId:unit.id,row,...options.overrides};
  });
  return create({player:{jobId:'knight',level:150,statLevel:100,...player},
    encounter:{name:boss.name,zoneId,triggerIds:boss.triggerIds,enemies:members},rng:()=>.9});
}
async function run() {
  let total=0;
  for(const z of zones) {
    const b=build(z.id,{jobId:'mage'},{overrides:{atk:1,maxHp:1e6,spd:1}});
    await b.start();
    const names=new Set();
    for(let turn=0;turn<6;turn++) {
      for(const u of b.state.enemies.filter(e=>e.hp)) {
        const intention=b.intent(u);
        assert.ok(intention?.name && Number.isFinite(intention.power),z.id);
        names.add(intention.name);
      }
      await b.act('guard');assert.ok(b.state.hero.hp>0,z.id);
    }
    assert.ok(names.size>1,z.id+' should telegraph distinct actions');
    total+=z.fieldBoss.members.length;b.dispose();
  }
  let b=build('3-3',{jobId:'warlord'});await b.start();
  assert.ok(b.commands().some(a=>a.id==='contractDragon'));
  await b.act('contractDragon');assert.equal(b.result().outcome,'victory');assert.equal(b.stats.dragonChoice,'contract');
  assert.equal(b.stats.kills.length,0);
  b=build('3-3',{jobId:'warlord'},{overrides:{maxHp:1,atk:1}});
  await b.start();
  while(!b.state.outcome) await b.act('basic');
  assert.equal(b.stats.dragonChoice,'slay');assert.equal(b.stats.kills.length,4);
  const dragon=b.stats.kills.find(k=>k.monsterId==='z3-3-b1');assert.ok(dragon.raceTags.includes('DRAGON'));
  assert.equal(dragon.id,'z3-3-b1@0');assert.equal(dragon.rank,'boss');assert.equal(dragon.damageSource,'physical');
  b=build('3-3',{jobId:'warlord',dragonChoice:'slay'});await b.start();assert.ok(!b.commands().some(a=>a.id==='contractDragon'));
  b=build('3-4',{jobId:'juggernaut'});await b.start();
  for(let i=0;i<5;i++) await b.act('basic',b.state.enemies.find(e=>e.hp && !e.isBoss)?.id);
  // The first five landed direct boss attacks count independently of all three escorts.
  assert.ok(b.stats.colossusHits>=5);assert.equal(b.stats.defenses,0);
  assert.equal(b.stats.bossHitsById['z3-4-b1'],b.stats.colossusHits);
  await b.act('brace');assert.equal(b.stats.defenses,1);
  b=build('7-3',{jobId:'knight'});await b.start();
  assert.deepEqual(b.commands().map(a=>a.id),['acceptValak','refuseValak']);
  await b.act('refuseValak');await b.act('basic');
  assert.equal(b.stats.valakOffer,'refuse');assert.ok(b.stats.lowestDefensePercent<=20);
  assert.ok(b.state.enemies[0].shield>=0);assert.ok(b.retreat());
  b=build('7-3',{jobId:'lich'});await b.start();assert.ok(!b.commands().some(a=>a.choice==='accept'));
  b=build('7-2',{jobId:'warlord'},{overrides:{atk:1,maxHp:10}});
  await b.start();await b.act('basic');assert.equal(b.state.enemies[0].hp,1);
  await b.act('breakRelic');await b.act('breakRelic');await b.act('basic');assert.equal(b.result().outcome,'victory');
  b=build('8-4',{jobId:'archlich'},{overrides:{atk:1,maxHp:30}});
  await b.start();await b.act('basic');assert.equal(b.state.enemies[0].phase,2);assert.equal(b.state.enemies[0].hp,20);
  await b.act('basic');assert.equal(b.state.enemies[0].phase,3);assert.equal(b.state.enemies[0].hp,10);
  b.state.hero.ult=b.state.hero.ultCost;assert.equal(b.commands().find(a=>a.ult).reason,'궁극기 봉인');
  assert.equal(await b.act('ultimate'),false);assert.equal(b.state.hero.ult,b.state.hero.ultCost);
  await b.act('basic');assert.equal(b.result().outcome,'victory');
  let initialHp;
  for(const spell of ['FIRE-1-01','ICE-1-01']) {
    const e={id:'flame',name:'원소 표적',element:'FIRE',maxHp:10000,atk:1,def:0,spd:1};
    b=create({player:{jobId:'mage',level:4,statLevel:1,learnedSpells:[spell],equippedSpells:[spell]},encounter:{enemies:[e]},rng:()=>.9});
    await b.start();await b.act(spell);
    const ratio=b.stats.hits[0].damage/CaladorSpells.get(spell).mult;
    if(initialHp!==undefined) assert.ok(ratio>initialHp);else initialHp=ratio;
  }
  console.log(zones.length+' zones, '+total+' named bosses, rank/formation AI, elemental weakness, peaceful contract, unique kill metadata, Colossus trial, Valak offer and three-phase final boss verified.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});

