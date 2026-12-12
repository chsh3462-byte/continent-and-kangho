'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=globalThis;
for(const file of ['spells','thief-combat','combat','world/world-data','world-runtime','advancement','campaign'])require('../game/'+file+'.js');
const C=CaladorCampaign,A=CaladorAdvancement;
function character(rank,level,stats={},extra={}){
  return C.create({version:1,level,progress:{rank,history:['adventurer',rank],statLevel:1,thiefRecord:stats,...extra}});
}
function battle(run,enc,stats={},outcome='victory'){
  const kills=enc.enemies.map(e=>({id:e.id}));
  return C.resolve(run,{outcome,stats:{kills,thief:stats}},enc,()=>0);
}
function roundTrip(run){
  const box={setItem(k,v){this.data=v;},getItem(){return this.data;}};
  C.save(run,box);return C.load(box);
}
function certify(run,id,stats){
  const enc=C.trialEncounter(run,id);assert.ok(enc,id);
  const award=battle(run,enc,stats);assert.ok(award.passed,id);
  assert.deepEqual([award.xp,award.gold,award.statExp],[0,0,0]);return enc;
}
test('novice guild trial, level, location and saved evidence gate first promotion',()=>{
  const r=C.create();
  assert.deepEqual(r.progress.routes().map(([k])=>k),['knight','mage','thief']);
  C.travel(r,'guild');assert.equal(C.promote(r,'thief'),false);
  const enc=C.trialEncounter(r,'guildExam');
  assert.equal(enc.trainingJob,'thief');assert.equal(r.player.jobId,'adventurer');
  assert.equal(battle(r,enc,{},'retreat').passed,false);
  assert.equal(C.resolve(r,{outcome:'victory',stats:{kills:enc.enemies}},enc).passed,undefined);
  certify(r,'guildExam');assert.equal(C.promote(r,'thief'),false);
  const saved=roundTrip(r);saved.progress.levelTo(4);saved.sync();
  C.travel(saved,'academy');assert.equal(C.promote(saved,'thief'),false);
  C.travel(saved,'guild');assert.equal(C.promote(saved,'thief'),true);
  assert.equal(C.promote(saved,'thief'),false);
  assert.equal(C.trialEncounter(saved,'guildExam'),null);
  assert.equal(C.nameOf(saved.player.jobId),'도적');
});
test('messenger, poison crafting and decoy certifications expose the three Lv30 branches',()=>{
  const a=character('thief',30);C.travel(a,'guild');
  assert.ok(C.perform(a,'letterTake'));assert.equal(C.perform(a,'letterDeliver'),false);
  C.travel(a,'archive');assert.ok(C.perform(a,'letterDeliver'));C.travel(a,'guild');
  assert.ok(C.perform(a,'letterReport'));assert.ok(C.promote(a,'assassin'));
  const v=character('thief',30);C.travel(v,'guild');
  assert.equal(C.trialEncounter(v,'venomExam'),null);
  assert.ok(C.perform(v,'venomBrew'));assert.equal(battle(v,C.trialEncounter(v,'venomExam')).passed,false);
  certify(v,'venomExam',{poisonDamage:30});assert.ok(C.promote(v,'venomancer'));
  const t=character('thief',30);C.travel(t,'guild');
  assert.equal(battle(t,C.trialEncounter(t,'trapExam')).passed,false);
  certify(t,'trapExam',{decoys:1});assert.ok(C.promote(t,'trickster'));
  assert.equal(C.promote(t,'assassin'),false);
});
test('all five third ranks and each fourth-rank parent edge are reachable, including direct Trickster',()=>{
  const cases=[
    ['assassin','nightblade',{ambushes:8}],['assassin','phantom_dagger',{multiHits:1}],
    ['venomancer','bloodweaver',{bleedApplications:16}],['venomancer','venomlord',{poisonDamage:2000}],
    ['trickster','shadowwalker',{stealths:5,evades:8}]
  ];
  for(const [from,to,stats] of cases){
    const r=character(from,80);C.travel(r,'guild');assert.equal(C.promote(r,to),false);
    if(to==='phantom_dagger')certify(r,'speedExam',stats);
    else battle(r,C.worldEncounter(r,'1-1','normal',()=>0),stats);
    assert.ok(C.promote(roundTrip(r),to),to);
  }
  for(const [target,rule] of Object.entries(A.thiefJobsData).filter(([,r])=>r.level===150 && !r.hidden)){
    for(const parent of rule.parents){
      const r=character(parent,149);C.travel(r,'guild');assert.equal(C.promote(r,target),false);
      r.progress.levelTo(150);r.sync();assert.ok(C.promote(r,target),target+' from '+parent);
    }
  }
});
test('hidden ceremonies need the correct fourth rank, genuine combat evidence, the location, and victory',()=>{
  for(const [target,id,site,stats] of [
    ['nightstalker','nightTrial','darkSanctum',{ambushes:18,evades:20}],
    ['abyssal_reaper','abyssRite','abyss',{crits:24,poisonDamage:4000,executions:3}]
  ]){
    const r=character('shadow_lord',150);C.travel(r,site);assert.equal(C.trialEncounter(r,id),null);
    const enc=C.worldEncounter(r,'1-1','normal',()=>0);
    battle(r,enc,stats,'defeat');assert.equal(C.trialEncounter(r,id),null);
    const won=C.worldEncounter(r,'1-1','normal',()=>0);battle(r,won,stats);battle(r,won,stats);
    assert.equal(r.progress.s.thiefRecord[Object.keys(stats)[0]],Object.values(stats)[0]);
    C.travel(r,site);assert.equal(C.promote(r,target),false);
    assert.equal(battle(r,C.trialEncounter(r,id),{},'defeat').passed,false);
    certify(r,id);const s=roundTrip(r);assert.ok(C.promote(s,target),target);
    const after=roundTrip(s);assert.ok(after.player.levelLocked);assert.equal(after.progress.routes().length,0);
    after.progress.s.statLevel=199;after.player.statXp=50000;
    const gain=battle(after,C.worldEncounter(after,'1-1','normal',()=>0));
    assert.equal(gain.xp,0);assert.equal(after.player.level,150);assert.equal(after.player.statLevel,200);
  }
  const blocked=character('illusion_master',150,{crits:24,poisonDamage:4000,executions:3});
  C.travel(blocked,'abyss');assert.equal(C.trialEncounter(blocked,'abyssRite'),null);
});
test('old saves initialize counters, practice preserves real job and cannot pay global XP or be rescored',()=>{
  const r=character('illusion_master',150);C.travel(r,'guild');
  const lesson=certify(r,'drillVeil',{stealths:1,evades:2,ambushes:1});
  assert.equal(lesson.trainingJob,'thief');assert.equal(r.player.jobId,'illusion_master');
  battle(r,lesson,{evades:5});assert.equal(r.progress.s.thiefRecord.evades,2);
  assert.ok(C.trialEncounter(r,'drillVeil'));assert.equal(r.player.gold,0);assert.equal(r.player.wins,0);
  const old=C.create({version:1,level:85,progress:{rank:'runeMage',history:['mage','arcanist','runeMage']}});
  assert.equal(old.player.jobId,'runeMage');assert.equal(old.progress.s.thiefRecord.evades,0);
});
test('actual battle engine certifies every turn-based test with the loaned or original skill set',async()=>{
  const cases=[
    ['guildExam','adventurer',4,'guild','quick_dagger',{},[]],
    ['venomExam','thief',30,'guild','poison_dagger',{},['venomBrew']],
    ['trapExam','thief',30,'guild','decoy_double',{},[]],
    ['speedExam','assassin',80,'guild','phantom_dance',{},[]],
    ['nightTrial','shadow_lord',150,'darkSanctum','basic',{ambushes:18,evades:20},[]],
    ['abyssRite','venom_avatar',150,'abyss','basic',{crits:24,poisonDamage:4000,executions:3},[]]
  ];
  for(const [id,rank,level,site,skill,record,worldTrials] of cases){
    const run=character(rank,level,record,{worldTrials});C.travel(run,site);
    const enc=C.trialEncounter(run,id);assert.ok(enc,id);
    const engine=CaladorCombat.create({player:{...run.player,jobId:enc.trainingJob},encounter:enc,rng:()=>.77});
    await engine.start();
    assert.ok(await engine.act(skill),skill);
    for(let i=0;i<65 && !engine.state.outcome;i++){
      const next=engine.commands().find(a=>a.enabled && a.id===skill && skill!=='decoy_double');
      assert.ok(await engine.act(next?.id||'basic'),id);
    }
    const result=engine.result();engine.dispose();
    assert.equal(result.outcome,'victory',id);assert.ok(C.resolve(run,result,enc).passed,id);
    assert.equal(run.player.jobId,rank);
  }
});
