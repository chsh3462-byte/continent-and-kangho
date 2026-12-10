'use strict';
const assert=require('node:assert/strict');
require('../game/spells.js');
require('../game/combat.js');
const {create,jobs,dampen}=globalThis.CaladorCombat;
const target={id:'test',name:'수호자',maxHp:100000,atk:1,def:0,spd:1};
function setup(jobId='adventurer',extra={},enemy=target,more={}) {
  return create({player:{jobId,level:150,statLevel:100,...extra},encounter:{enemies:[enemy]},rng:()=>.8,...more});
}
async function check() {
  assert.equal(dampen(100,100),50);assert.equal(dampen(100,100,1),100);
  assert.equal(Object.keys(jobs).length,34);
  let b=setup('adventurer',{hpFraction:.8,mpFraction:.8});
  assert.equal(b.state.hero.hp,Math.round(b.state.hero.maxHp*.8));assert.equal(b.state.hero.mp,Math.round(b.state.hero.maxMp*.8));
  await b.start();assert.equal(await b.act('trainingBolt'),true);assert.equal(b.stats.hits[0].trainingBolt,true);
  b=setup('adventurer',{}, {...target,maxHp:5});
  await b.start();await b.act('basic');assert.equal(b.result().outcome,'victory');assert.equal(b.stats.kills.length,1);
  const transitions=[];let finishFx;
  b=setup('knight',{},target,{animate:()=>new Promise(r=>finishFx=r),update:s=>transitions.push(s.phase)});
  await b.start();const pending=b.act('heavyStrike');
  assert.equal(b.state.phase,'ANIMATION_QUEUE');assert.equal(await b.act('basic'),false);finishFx();
  await new Promise(r=>setImmediate(r));finishFx();await pending;
  assert.equal(b.state.phase,'INPUT_WAIT');assert.ok(transitions.includes('TURN_END'));
  assert.equal(b.commands().find(a=>a.id==='heavyStrike').enabled,false);
  const turn=b.state.hero.turns;assert.equal(await b.act('heavyStrike'),false);assert.equal(b.state.hero.turns,turn);
  b=setup('paladin');await b.start();assert.equal(b.state.hero.maxMp,0);
  const h=b.state.hero;h.hp=Math.round(h.maxHp*.6);h.power=0;
  assert.equal(await b.act('holySlash'),false);await b.act('prayer');
  assert.equal(h.power,50);assert.ok(h.hp>h.maxHp*.68);assert.ok(h.ult>=35);
  b=setup('dragon',{dragonRoute:'contract'});await b.start();b.state.hero.ult=200;
  await b.act('ultimate');assert.ok(b.state.hero.marks.some(m=>m.values.transform));assert.equal(b.state.hero.ult,0);
  await b.act('basic');assert.equal(b.state.hero.ult,0);
  b=setup('death',{tempStatLevel:20});await b.start();await b.act('guard');assert.equal(b.state.hero.temp,13);
  b=setup('dullahan',{}, {...target,maxHp:1000000,atk:500000});await b.start();await b.act('basic');
  assert.equal(b.state.hero.phase,2);await b.act('basic');assert.equal(b.state.hero.phase,3);assert.equal(b.state.hero.noCooldownTurns,6);
  const head=b.state.hero.head;b.state.enemies[0].atk=1;
  await b.act('demonicSlash');assert.equal(b.state.hero.hp,b.state.hero.maxHp);assert.ok(head.hp<head.maxHp);
  assert.equal(b.commands().find(a=>a.id==='demonicSlash').enabled,true);assert.equal(b.state.hero.noCooldownTurns,5);
  b.state.enemies[0].atk=500000;await b.act('basic');assert.equal(b.result().outcome,'defeat');
  b=setup('juggernaut',{}, {...target,kind:'boss',isBoss:true});await b.start();
  for(let i=0;i<5;i++) await b.act('basic');
  assert.equal(b.stats.bossHits,5);assert.equal(b.stats.defenses,0);assert.ok(b.stats.lowestDefensePercent<=20);
  await b.act('brace');assert.equal(b.stats.defenses,1);
  for(const [id,job] of Object.entries(jobs)) {
    b=setup(id,{}, {...target,maxHp:1e8});await b.start();
    for(const skill of job.skills) {b.state.hero.power=100;assert.ok(await b.act(skill.id),id+' '+skill.name);}
    b.state.hero.ult=b.state.hero.ultCost;b.state.hero.power=100;
    if(id==='runeMage') await b.act('rune');
    assert.ok(await b.act('ultimate'),id+' 궁극기');
    assert.equal(b.state.hero.ult<jobs[id].cost,true);
  }
  const spells=globalThis.CaladorSpells;
  for(const s of spells.all) {
    const profile={learnedSpells:[s.id],equippedSpells:[s.id],spiritGrade:4,spiritId:'fire'};
    b=setup('archlich',profile);await b.start();
    assert.equal(b.commands().find(a=>a.id===s.id)?.enabled,true,s.id);
    await b.act(s.id);assert.ok(Number.isFinite(b.state.hero.hp)&&Number.isFinite(b.state.enemies[0].hp),s.id);
  }
  b=setup('mage',{level:4,learnedSpells:['FIRE-1-01'],equippedSpells:['FIRE-1-01']});await b.start();
  assert.ok(await b.act('FIRE-1-01'));assert.ok(b.stats.hits[0].damage>0);
  assert.ok(!b.state.enemies[0].marks.some(m=>m.id.includes('burn'))); // The Lv.4 bolt deals direct damage.
  const fire=setup('mage',{level:7,learnedSpells:['FIRE-1-02'],equippedSpells:['FIRE-1-02']},target,{rng:()=>.1});
  await fire.start();await fire.act('FIRE-1-02');
  assert.ok(fire.state.enemies[0].marks.some(m=>m.id.includes('burn')));
  assert.equal(await b.act('ICE-1-01'),false);assert.ok(b.retreat());assert.equal(b.result().xp,0);
  console.log('34 combat profiles, 450 individual casts, ultimate costs and phases, shield/HP targeting, turn order, resource and cooldown gates verified.');
}
check().catch(e=>{console.error(e);process.exitCode=1;});
