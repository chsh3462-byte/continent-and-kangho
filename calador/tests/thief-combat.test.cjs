'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../game/spells.js');
require('../game/thief-combat.js');
require('../game/combat.js');
const {jobs}=CaladorThiefCombat;
const ordinary={name:'훈련 대상',maxHp:500000,atk:100,def:0,spd:1,patternId:'strike'};
async function setup(jobId,enemyOverrides=[{}],rng=()=>.98) {
  const events=[];
  const b=CaladorCombat.create({player:{jobId,level:80,statLevel:30},rng,
    encounter:{enemies:enemyOverrides.map((e,i)=>({...ordinary,id:'unit'+i,...e}))},
    animate(e,s){events.push({...e,energy:s.hero.energy,ult:s.hero.ult,
      enemies:s.enemies.map(t=>({hp:t.hp,phase:t.phase}))});}});
  await b.start();return {b,h:b.state.hero,enemies:b.state.enemies,events};
}
function own(events,id){return events.find(e=>e.source==='hero' && e.thief?.skillId===id);}

test('15 profiles expose all 45 named skills, resource gates, costs and cooldowns through actual turns',async()=>{
  assert.equal(Object.keys(CaladorCombat.jobs).length,49);
  assert.deepEqual(Object.values(jobs).map(j=>j.cost),[100,140,140,140,200,190,200,190,190,270,270,260,260,300,300]);
  for(const spec of Object.values(jobs)){
    assert.equal(spec.skills.length,2);assert.ok(spec.passiveName && spec.passiveDescription);
    for(const cmd of [...spec.skills,spec.ultimate]){
      const {b,h,events}=await setup(spec.id);
      const actual=()=>b.commands().find(e=>e.id===cmd.id);
      assert.equal(h.maxMp,0);assert.equal(h.maxEnergy,100);
      h.ult=h.ultCost-1;
      if(cmd.ult){assert.equal(actual().enabled,false);assert.equal(b.gauge(),Math.floor(h.ult*100/h.ultCost));}
      h.ult=h.ultCost;h.energy=cmd.energyCost-1;
      assert.equal(actual().reason,'기력 부족');assert.equal(await b.act(cmd.id),false);
      h.energy=100;assert.equal(await b.act(cmd.id),true);
      const first=own(events,cmd.id);assert.ok(first,spec.id+'/'+cmd.name);
      assert.equal(first.energy,100-cmd.energyCost);assert.equal(actual().energyCost,cmd.energyCost);
      assert.equal(h.energy,Math.min(100,135-cmd.energyCost));if(cmd.cd)assert.equal(actual().enabled,false);
      assert.ok(h.ult<=h.ultCost);
    }
  }
});
test('a basic attack restores 15 energy, 35 at turn start, and builds target-specific stacks',async()=>{
  const {b,h,enemies,events}=await setup('thief',[{},{}]);h.energy=0;
  await b.act('basic','unit1');
  assert.equal(own(events,'basic').energy,15);assert.equal(h.energy,50);
  assert.equal(enemies[0].markStacks,0);assert.equal(enemies[1].markStacks,1);
  assert.equal(enemies[1].bleedStacks,1);assert.equal(enemies[1].bleedTurns,2);
  const dot=own(events,'thief_dot');assert.equal(dot.targets[0].kind,'bleed');
  assert.ok(dot.targets[0].damage>0);
});
test('smoke persists through the enemy action, eligible hit consumes stealth, miss keeps it',async()=>{
  const {b,h,enemies,events}=await setup('thief',[{}],()=>.1);
  await b.act('smoke_evasion');assert.equal(h.isStealthed,true);assert.equal(b.stats.thief.evades,1);
  assert.equal(enemies[0].markStacks,1);
  await b.act('quick_dagger');assert.equal(own(events,'quick_dagger').thief.ambush,true);
  assert.equal(h.isStealthed,false);assert.equal(b.stats.thief.ambushes,1);
  const missed=await setup('nightstalker',[{evasion:.8}],()=>.1);
  await missed.b.act('shadow_hound');assert.equal(own(missed.events,'shadow_hound').targets[0].text,'회피');
  assert.equal(missed.b.stats.thief.ambushes,0);assert.equal(missed.h.isStealthed,true);
});
test('reserved incision lands on its chosen enemy next turn with a separate awaitable event',async()=>{
  const {b,events}=await setup('assassin',[{},{}]);
  await b.act('stealth_incision','unit1');const cast=own(events,'stealth_incision'),second=own(events,'incision_release');
  assert.equal(cast.targets.length,0);assert.ok(events.indexOf(second)>events.indexOf(cast)+1);
  assert.equal(second.thief.ambush,true);assert.equal(second.targets[0].id,'enemy-1');
  assert.equal(second.energy,100);assert.equal(events.filter(e=>e.thief?.skillId==='incision_release').length,1);
});
test('mark finishers consume only on contact and use the selected target’s individual stacks',async()=>{
  const run=await setup('assassin',[{},{}]);run.enemies[0].markStacks=2;run.enemies[1].markStacks=5;
  await run.b.act('heart_pierce','unit1');const e=own(run.events,'heart_pierce');
  assert.equal(run.enemies[0].markStacks,2);assert.equal(run.enemies[1].markStacks,0);
  assert.equal(run.b.stats.thief.marksSpent,5);assert.equal(e.ult,65);
  assert.equal(e.targets[0].damage,Math.round(run.h.atk*(2.1+5*.25)));
});
test('charged skills earn crit and execution points and boss phase barriers still hold',async()=>{
  const crit=await setup('thief',[{}],()=>0);crit.h.ult=100;
  await crit.b.act('ultimate');const e=own(crit.events,'ultimate');
  assert.equal(e.targets.length,3);assert.ok(e.targets.every(x=>x.crit));assert.equal(e.ult,45);
  const one=await setup('one_strike_slayer');one.h.ult=270;one.enemies[0].hp=100000;one.enemies[0].shield=50000;
  one.enemies[0].marks.push({id:'armor',turns:5,born:0,values:{damageReduction:.8}});
  await one.b.act('ultimate');assert.equal(one.b.result().outcome,'victory');
  assert.ok(own(one.events,'ultimate').thief.execution);assert.equal(one.b.stats.thief.executions,1);
  const boss=await setup('one_strike_slayer',[{patternId:'chaosPhases',rank:'boss',maxHp:150}]);boss.h.ult=270;
  await boss.b.act('ultimate');
  assert.deepEqual(own(boss.events,'ultimate').enemies[0],{phase:2,hp:100});
  const reply=boss.events.findIndex(e=>e.source===boss.enemies[0].id);
  const bleed=boss.events.findIndex(e=>e.thief?.skillId==='thief_dot');
  assert.ok(reply>=0 && bleed>reply,'boss acts before the separate end-of-turn bleed');
  assert.deepEqual(boss.events[bleed].enemies[0],{phase:3,hp:50});
});
test('phantom daggers validate per-hit charge, six actual random contacts and one mark per target',async()=>{
  const {b,h,events,enemies}=await setup('phantom_dagger',[{},{},{}],()=>0);h.ult=190;
  await b.act('ultimate','unit2');const e=own(events,'ultimate');
  assert.equal(e.targets.length,6);assert.equal(e.ult,110);assert.equal(b.stats.thief.multiHits,6);
  assert.deepEqual(enemies.map(t=>t.markStacks),[1,0,0]);assert.equal(b.stats.thief.crits,6);
});
test('stack caps, venom spread and blood detonation use the target’s own live stacks',async()=>{
  const v=await setup('venomlord',[{},{},{}]);const target=v.enemies[1];
  target.poisonStacks=6;target.poisonTurns=3;await v.b.act('viper_fang','unit1');assert.equal(target.poisonStacks,7);
  target.hp=1;await v.b.act('basic','unit1');
  assert.equal(target.hp,0);assert.equal(v.enemies[0].poisonStacks,3);assert.equal(v.enemies[2].poisonStacks,3);
  const blood=await setup('bloodweaver');blood.enemies[0].bleedStacks=3;blood.enemies[0].bleedTurns=3;
  await blood.b.act('blood_burst');const e=own(blood.events,'blood_burst');
  assert.equal(e.targets[0].damage,Math.round(blood.h.atk*.85*3));assert.equal(blood.enemies[0].bleedStacks,0);
  const both=await setup('venom_avatar');Object.assign(both.enemies[0],{poisonStacks:4,poisonTurns:3,bleedStacks:2,bleedTurns:2});
  await both.b.act('blood_venom_nova');assert.deepEqual(own(both.events,'blood_venom_nova').targets.map(t=>t.kind),['poison','bleed']);
  assert.equal(both.enemies[0].bleedStacks+both.enemies[0].poisonStacks,0);
});
test('poison heals less, applies on the recipient turn end and expires after the full duration',async()=>{
  const {b,enemies,events}=await setup('venomancer',[{patternId:'mend'}]);
  await b.act('poison_dagger');assert.equal(enemies[0].poisonTurns,3);
  const first=own(events,'thief_dot');assert.ok(first.targets[0].damage>0);assert.equal(b.stats.thief.poisonDamage,first.targets[0].damage+own(events,'poison_dagger').targets[0].damage);
  await b.act('poison_mist');assert.equal(enemies[0].poisonStacks,2);
  assert.equal(own(events,'poison_mist').targets[0].statusOnly,true);
  for(let i=0;i<3;i++)await b.act('guard');assert.equal(enemies[0].poisonStacks,0);
});
test('stealth protects against single attacks while wide attacks still land at 80 percent damage',async()=>{
  const one=await setup('shadow_lord',[{}],()=>.70);await one.b.act('shadow_barrier');
  assert.equal(one.b.stats.thief.evades,1);assert.equal(one.h.hp,one.h.maxHp);
  const area={patternId:'fireDarkCleave',atk:2000},open=await setup('shadow_lord',[area]),hidden=await setup('shadow_lord',[area]);
  await open.b.act('basic');await hidden.b.act('shadow_barrier');
  const received=r=>r.events.find(e=>e.source==='enemy-0').targets[0].damage;
  assert.ok(Math.abs(received(hidden)/received(open)-.8)<.01);
});
test('illusions intercept single contacts, counter on genuine eviction, and resolve three joint volleys',async()=>{
  const trick=await setup('trickster');await trick.b.act('decoy_double');assert.equal(trick.h.cloneCount,1);
  assert.ok(trick.events.some(e=>e.targets.some(t=>t.text==='분신')));assert.equal(trick.h.hp,trick.h.maxHp);
  const sw=await setup('shadowwalker',[{}],()=>0);await sw.b.act('shadow_swap');
  assert.ok(sw.events.some(e=>e.targets.some(t=>t.kind==='counter'&&t.damage>0)));assert.ok(sw.b.stats.thief.evades);
  const il=await setup('illusion_master');await il.b.act('mirror_legion');await il.b.act('guard');await il.b.act('guard');
  const events=il.events.filter(e=>e.thief?.skillId==='clone_assist');
  assert.equal(events.length,3);assert.ok(events.every(e=>e.targets.length===2));assert.equal(il.h.cloneCount,0);
});
test('hidden ultimates use designated-target execution or real kill refunds',async()=>{
  const n=await setup('nightstalker',[{},{},{}]);assert.equal(n.h.isStealthed,true);n.h.ult=300;
  await n.b.act('ultimate','unit2');assert.deepEqual(own(n.events,'ultimate').targets.map(x=>x.id),['enemy-0','enemy-1','enemy-2','enemy-2']);
  const r=await setup('abyssal_reaper',[{maxHp:10},{maxHp:10},{}]);r.h.ult=300;
  await r.b.act('ultimate');const e=own(r.events,'ultimate');assert.equal(e.energy,55);assert.ok(e.ult>=70);
  assert.equal(r.b.stats.kills.length,2);
});
