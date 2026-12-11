'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=globalThis;
for(const mod of ['spells','world/world-data','world-runtime','advancement','combat','campaign']) require('../game/'+mod+'.js');
const C=CaladorCampaign;
function character(rank,level,progress={},player={}) {
  return C.create({version:1,level,progress:{rank,statLevel:1,history:[rank],...progress},...player});
}
function battle(r,zone,mode='boss',stats={},outcome='victory',rng=()=>0) {
  const encounter=C.worldEncounter(r,zone,mode,rng);
  assert.ok(encounter,'접근 가능한 구역 '+zone);
  const kills=encounter.enemies.map(e=>({id:e.id,...(stats.killInfo || {})}));
  const result={outcome,stats:{kills,...stats}};
  const rewards=C.resolve(r,result,encounter,rng);
  return {rewards,encounter,result};
}
function siteAct(r,site,id) {C.travel(r,site);assert.ok(C.perform(r,id),id);}
function promote(r,id,site) {C.travel(r,site);assert.ok(C.promote(r,id),id);}
function roundTrip(r) {
  const storage={setItem(k,v){this.raw=v},getItem(){return this.raw}};
  C.save(r,storage);return C.load(storage);
}
test('normal game boots as an adventurer and actual combat pays roster-specific rewards once',async()=>{
  const r=C.create();siteAct(r,'academy','academyStart');
  assert.equal(r.player.zoneId,'1-1');
  const enc=C.worldEncounter(r,'1-1','normal',()=>0);
  const b=CaladorCombat.create({player:r.player,encounter:enc,rng:()=>.8});
  await b.start();assert.ok(r.player.isCombatLocked);
  for(let t=0;t<30 && !b.state.outcome;t++) await b.act('trainingBolt');
  const res=b.result();assert.equal(res.outcome,'victory');
  b.dispose();
  const gains=C.resolve(r,res,enc,()=>0);
  assert.equal(gains.xp,enc.enemies[0].exp);assert.equal(gains.statExp,enc.enemies[0].statExp);
  assert.ok(r.progress.s.academyHits);assert.equal(r.player.wins,1);
  assert.equal(C.resolve(r,res,enc).xp,0);assert.equal(r.player.wins,1);
  assert.equal(C.selectZone(r,'7-3'),false);assert.equal(C.worldEncounter(r,'7-3','boss'),null);
  assert.equal(r.player.zoneId,'1-1');
});
test('first jobs require named exams, site and prior training; no legacy site battle bypass',()=>{
  const m=character('adventurer',12,{academyDone:true});C.travel(m,'academy');
  assert.equal(C.promote(m,'mage'),false);
  battle(m,'1-3','normal');assert.equal(C.promote(m,'mage'),false);
  const {rewards}=battle(m,'1-3');assert.equal(rewards.scrolls.length,1);
  assert.equal(C.useScroll(m,rewards.scrolls[0].id),false);
  C.travel(m,'barracks');assert.equal(C.promote(m,'mage'),false);
  promote(m,'mage','academy');assert.equal(CaladorSpells.usable(m.player).length,2);
  const k=character('adventurer',10,{basic:true});C.travel(k,'barracks');
  assert.equal(C.promote(k,'knight'),false);battle(k,'1-2');promote(k,'knight','barracks');
  assert.ok(k.player.inventory.some(i=>i.id==='proof.knightExam'));
});
test('level 30 elemental promotion uses three spell hits and the altar before zone 4-2 opens',async()=>{
  const early=character('mage',29,{fireHits:1,iceHits:1,lightningHits:1});
  siteAct(early,'altar','resonance');
  assert.equal(C.promote(early,'elementalist'),false);
  const r=character('mage',30);
  C.travel(r,'altar');
  assert.equal(C.canEnterZone(r,'4-2').allowed,false);
  for(const category of ['FIRE','ICE','LIGHTNING']){
    assert.equal(C.perform(r,'resonance'),false);
    const id=category+'-1-01';
    assert.ok(CaladorSpells.learn(r.player,id));
    assert.ok(CaladorSpells.equip(r.player,id,0));
    const enc=C.worldEncounter(r,'1-1','normal',()=>0);
    const engine=CaladorCombat.create({player:r.player,encounter:enc,rng:()=>.8});
    await engine.start();
    assert.ok(await engine.act(id));
    assert.equal(engine.result().outcome,'victory');
    const result=engine.result();engine.dispose();C.resolve(r,result,enc);
  }
  assert.equal(r.player.level,30);
  assert.equal(C.promote(r,'elementalist'),false);
  siteAct(r,'altar','resonance');C.travel(r,'academy');
  assert.equal(C.promote(r,'elementalist'),false);
  promote(r,'elementalist','altar');
  assert.equal(r.progress.s.worldTrials.includes('elementTrial'),false);
});
test('advanced elemental, rune and dark jobs require their named guardian',()=>{
  const e=character('elementalist',110,{elementalChains:29});
  battle(e,'2-5','normal',{hits:[{category:'FIRE',damage:50,chain:true}]});C.travel(e,'altar');
  assert.equal(C.promote(e,'elementalMaster'),false);battle(e,'4-3');promote(e,'elementalMaster','altar');
  for(const route of ['elementalMaster','archmage']){
    const s=character(route,150,{truthStarted:true});battle(s,'5-3');
    siteAct(s,'altar','truthFinish');promote(s,'sage','altar');assert.equal(s.player.sageLegacy,route);
  }
  const r=character('runeMage',150,{runeChains:49});
  battle(r,'5-3','boss',{hits:[{category:'SPECIAL',runeChain:true,damage:0}]});promote(r,'runeMaster','tower');
  const w=character('warlock',150,{cursedKills:100});siteAct(w,'abyss','abyssTrialStart');
  battle(w,'6-4');siteAct(w,'abyss','abyssTrialFinish');promote(w,'demonContractor','abyss');
  const n=character('darkMage',95,{soulFragments:50});
  siteAct(n,'graveyard','necroRitual');assert.ok(!n.player.inventory.some(i=>i.id==='soulFragment'));
  battle(n,'6-3');promote(n,'necromancer','graveyard');
  n.progress.s.level=150;n.sync();siteAct(n,'shrine','destroyRelic');siteAct(n,'shrine','phylactery');
  assert.equal(C.promote(n,'lich'),false);battle(n,'7-2');promote(n,'lich','shrine');
});
test('at max level the third absorption requires another victorious encounter, even after a reload at stat 200',()=>{
  let r=character('black',150,{absorbs:2,statLevel:200});
  C.travel(r,'hideout');
  const third=battle(r,'1-1','normal',{absorbs:2});
  assert.equal(r.progress.s.absorbLevel,150);
  assert.equal(r.progress.s.absorbs,4);
  C.resolve(r,third.result,third.encounter);
  assert.equal(C.promote(r,'shadow'),false);
  r=roundTrip(r);
  for(const outcome of ['defeat','retreat']){
    battle(r,'1-1','normal',{},outcome);
    assert.equal(C.promote(r,'shadow'),false);
  }
  battle(r,'1-1','normal',{kills:[]});
  assert.equal(C.promote(r,'shadow'),false);
  battle(r,'1-1','normal');
  r=roundTrip(r);
  assert.equal(r.player.statLevel,200);
  promote(r,'shadow','hideout');
});
test('older capped black knight saves can earn the next-win exception; pre-cap absorptions still need a level-up',()=>{
  const legacy=character('black',150,{absorbs:3,absorbLevel:150});
  C.travel(legacy,'hideout');
  assert.equal(C.promote(legacy,'shadow'),false);
  battle(legacy,'1-1','normal');
  promote(legacy,'shadow','hideout');
  const regular=character('black',149,{absorbs:2});
  C.travel(regular,'hideout');
  battle(regular,'1-1','normal',{absorbs:1});
  battle(regular,'1-1','normal');
  assert.equal(regular.player.level,149);
  assert.equal(C.promote(regular,'shadow'),false);
  regular.player.xp=C.cost(149)-1;
  battle(regular,'1-1','normal');
  assert.equal(regular.player.level,150);
  promote(regular,'shadow','hideout');
});
test('only normal LICH victims count for Archlich, and Valak must be killed after the 100th soul',()=>{
  const r=character('lich',150,{lichSouls:99});C.travel(r,'throne');
  battle(r,'7-3');assert.equal(r.progress.s.lichSouls,99);
  battle(r,'7-4');assert.equal(C.perform(r,'awaken'),false);
  const elite=battle(r,'7-2','elite').encounter;
  assert.equal(r.progress.s.lichSouls,99+elite.enemies.filter(e=>e.rank==='normal' && e.raceTags.includes('LICH')).length);
  battle(r,'7-2','normal');assert.ok(r.progress.s.lichSouls>=100);
  assert.equal(C.perform(r,'awaken'),false);
  battle(r,'7-3');siteAct(r,'throne','awaken');promote(r,'archlich','throne');
  assert.ok(r.player.levelLocked);assert.ok(C.canEnterZone(r,'8-1').allowed);
  const rewards=battle(r,'8-1').rewards;assert.equal(rewards.xp,0);assert.ok(rewards.statExp>0);
  const saved=roundTrip(r);assert.equal(saved.player.zoneId,'8-1');assert.ok(saved.player.scrolls.length);
});
test('Valak choice persists on retreat, only Valak clears or survival can finish each knight branch',()=>{
  const accept=character('knight',150);C.travel(accept,'throne');
  assert.equal(C.perform(accept,'수락'),false);
  battle(accept,'7-3','boss',{valakOffer:'accept',kills:[]},'retreat');
  const saved=roundTrip(accept);assert.equal(saved.player.valakOffer,'accept');
  battle(saved,'7-2');assert.equal(C.promote(saved,'death'),false);
  battle(saved,'7-3');promote(saved,'death','throne');
  const refuse=character('knight',150);battle(refuse,'7-3','boss',{valakOffer:'refuse',kills:[],lowestDefensePercent:20},'defeat');
  assert.equal(refuse.progress.s.worldTrials.includes('valakRefusedTrial'),false);
  battle(refuse,'7-3','boss',{kills:[],lowestDefensePercent:20},'retreat');promote(refuse,'dullahan','throne');
});
test('Ignyrak and Colossus are encounter specific and the contract awards no boss drops',()=>{
  for(const choice of ['slay','contract']){
    const k=character('warlord',100);C.travel(k,'battlefield');
    assert.equal(C.perform(k,'용의 축복'),false);battle(k,'3-3','normal');
    assert.equal(C.promote(k,'dragon'),false);
    const stats=choice==='contract'?{dragonChoice:choice,kills:[]}:{dragonChoice:choice};
    const {rewards}=battle(k,'3-3','boss',stats);
    if(choice==='contract')assert.deepEqual(rewards.items,[]);
    promote(k,'dragon','battlefield');assert.equal(k.player.dragonChoice,choice);
  }
  const j=character('juggernaut',150);C.travel(j,'battlefield');
  battle(j,'3-2','boss',{defenses:0,colossusHits:8});assert.equal(C.promote(j,'bastion'),false);
  battle(j,'3-4','boss',{defenses:1,colossusHits:10});assert.equal(C.promote(j,'bastion'),false);
  battle(j,'3-4','boss',{defenses:0,colossusHits:5,kills:[]},'retreat');promote(j,'bastion','battlefield');
});
test('spirit-specific contract grades, elective empty slots and scrolls survive reload',()=>{
  const r=character('mage',50,{spiritCores:8});siteAct(r,'forest','communion');
  battle(r,'4-1');promote(r,'spirit','forest');
  const contract='spiritContract.water.2';
  assert.ok(C.useItem(r,contract));assert.equal(r.player.spiritId,'water');assert.equal(r.player.spiritGrade,2);
  assert.ok(CaladorSpells.unequip(r.player,3));assert.ok(!roundTrip(r).player.equippedSpells[3]);
  assert.ok(C.perform(r,'fire'));assert.equal(r.player.spiritGrade,1);
  assert.ok(C.perform(r,'water'));assert.equal(r.player.spiritGrade,2);
  assert.ok(!C.useItem(r,contract));
  r.player.scrolls.push({id:'ICE-1-01',name:'얼음 화살',amount:2});
  assert.ok(C.useScroll(r,'ICE-1-01'));assert.equal(C.useScroll(r,'ICE-1-01'),false);
  assert.equal(roundTrip(r).player.scrolls.find(s=>s.id==='ICE-1-01').amount,1);
  assert.ok(r.player.learnedSpells.includes('ICE-1-01'));
});
test('race-tag counters distinguish mixed hunts and demon-only Gehenna, and losses give no loot',()=>{
  const r=character('inquisitor',145,{pure:true,demons:99});
  battle(r,'2-5');assert.ok(r.progress.s.pure);assert.ok(r.progress.s.demons>=100);
  assert.ok(r.player.raceKills.DEMON>=2);battle(r,'1-1');assert.equal(r.progress.s.pure,false);
  const loss=character('mage',40);
  for(const outcome of ['retreat','defeat']) assert.deepEqual(battle(loss,'1-3','boss',{},outcome).rewards,{xp:0,statExp:0,gold:0,items:[],scrolls:[]});
  assert.equal(loss.player.gold,0);assert.equal(loss.player.wins,0);
  const templar=character('templar',149,{}, {xp:C.cost(149)-1});battle(templar,'2-5');assert.equal(templar.player.jobId,'crusader');
});
