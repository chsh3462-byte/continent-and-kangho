'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
global.window=globalThis;
for(const mod of ['spells','advancement','combat','campaign'])require('../game/'+mod+'.js');
const C=CaladorCampaign;
function character(rank,level,progress={},player={}) {
  return C.create({version:1,level,progress:{rank,statLevel:1,history:[rank],...progress},...player});
}
const win=(run,stats={})=>C.resolve(run,{outcome:'victory',stats},C.encounter(run));
function siteAct(r,site,id) {C.travel(r,site);assert.ok(C.perform(r,id),id);}
function promote(r,id,site) {C.travel(r,site);assert.ok(C.promote(r,id),id);}
test('actual battle issues study hits, counters and both first promotions are location gated',async()=>{
  const r=C.create();
  siteAct(r,'academy','academyStart');
  for(let battle=0;battle<3;battle++){
    const enc=C.encounter(r), b=CaladorCombat.create({player:r.player,encounter:enc,rng:()=>.8});
    await b.start();assert.ok(r.player.isCombatLocked);
    for(let t=0;t<20&&!b.state.outcome;t++)await b.act('trainingBolt');
    assert.equal(b.result().outcome,'victory');C.resolve(r,b.result(),enc);b.dispose();
  }
  siteAct(r,'academy','academyFinish');
  C.travel(r,'barracks');assert.equal(C.promote(r,'mage'),false);
  promote(r,'mage','academy');assert.equal(CaladorSpells.usable(r.player).length,2);
  const k=character('adventurer',4);siteAct(k,'barracks','barracksStart');
  assert.equal(C.promote(k,'knight'),false);
  win(k,{kills:[{kind:'wolf'},{kind:'wolf'},{kind:'wolf'}]});promote(k,'knight','barracks');
});
test('fixed spirit career, contracts, explicit unequip persisted, grade gates and king trial',()=>{
  const r=character('mage',30,{spiritCores:100});
  siteAct(r,'forest','communion');promote(r,'spirit','forest');
  assert.equal(r.progress.routes().length,0);
  assert.equal(CaladorSpells.usable(r.player).length,2);
  assert.ok(CaladorSpells.unequip(r.player,3));r.sync();assert.ok(!r.player.equippedSpells[3]);
  const store={setItem(k,v){this.data=v},getItem(){return this.data}};C.save(r,store);
  const restored=C.load(store);assert.ok(!restored.player.equippedSpells[3]);
  assert.equal(C.perform(r,'spiritUpgrade'),false);
  r.progress.s.level=60;r.sync();assert.ok(C.perform(r,'spiritUpgrade'));
  r.progress.s.level=100;r.sync();assert.ok(C.perform(r,'spiritUpgrade'));
  r.progress.s.level=130;r.sync();assert.equal(C.perform(r,'spiritUpgrade'),false);
  siteAct(r,'forest','spiritTrialStart');win(r,{kills:[{kind:'spiritGuardian'}]});
  siteAct(r,'forest','spiritTrialFinish');assert.equal(r.player.spiritGrade,4);
});
test('element, rune and dark routes accept earned evidence, inherit both sage origins and require lich for hidden',()=>{
  for(const rank of ['archmage','elementalMaster']){
    const r=character(rank,150,{truthStarted:true});C.travel(r,'altar');
    win(r,{kills:[{kind:'elementGuardian'}]});siteAct(r,'altar','truthFinish');promote(r,'sage','altar');
    assert.equal(r.player.sageLegacy,rank);
  }
  const e=character('elementalist',80,{elementalChains:29});win(e,{hits:[{category:'FIRE',damage:50,chain:true}]});promote(e,'elementalMaster','altar');
  const rune=character('runeMage',150,{runeChains:49});win(rune,{hits:[{category:'SPECIAL',damage:0,runeChain:true}]});promote(rune,'runeMaster','tower');
  const n=character('darkMage',80,{soulFragments:49});C.travel(n,'graveyard');win(n,{kills:[{kind:'lich'}]});siteAct(n,'graveyard','necroRitual');promote(n,'necromancer','graveyard');
  n.progress.s.level=150;n.sync();siteAct(n,'shrine','destroyRelic');siteAct(n,'shrine','phylactery');promote(n,'lich','shrine');
  C.travel(n,'throne');assert.equal(C.promote(n,'archlich'),false);
  win(n,{kills:[{kind:'holyGuardian'}]});siteAct(n,'throne','awaken');promote(n,'archlich','throne');assert.ok(n.player.levelLocked);
  const w=character('darkMage',80);siteAct(w,'abyss','warlockPact');promote(w,'warlock','abyss');assert.equal(w.player.hpFraction,.8);
  w.progress.s.level=150;w.progress.s.cursedKills=99;w.sync();win(w,{kills:[{kind:'demon',cursed:true}]});
  siteAct(w,'abyss','abyssTrialStart');win(w,{kills:[{kind:'abyssLord'}]});siteAct(w,'abyss','abyssTrialFinish');promote(w,'demonContractor','abyss');
  C.travel(w,'throne');assert.equal(C.promote(w,'archlich'),false);
});
test('templar auto promotion, guarded boss disqualification, death pact lock and late stat experience storage',()=>{
  const t=character('templar',149,{}, {xp:C.cost(149)-1});win(t);assert.equal(t.player.jobId,'crusader');
  const j=character('juggernaut',150);C.travel(j,'battlefield');win(j,{bossHits:9,defenses:1});assert.equal(C.promote(j,'bastion'),false);
  win(j,{bossHits:5,defenses:0});promote(j,'bastion','battlefield');
  const h=character('knight',31);siteAct(h,'throne','수락');win(h,{kills:[{kind:'boss'}]});promote(h,'death','throne');
  const before=h.player.statLevel,lockedLevel=h.player.level;win(h,{tempStatLevel:5});assert.equal(h.player.level,lockedLevel);assert.ok(h.player.statLevel>before);assert.equal(h.player.tempStatLevel,5);
  const d=character('knight',31);siteAct(d,'throne','거부');win(d,{lowestDefensePercent:18});promote(d,'dullahan','throne');assert.ok(d.player.levelLocked);
  const save={setItem(k,v){this.raw=v},getItem(){return this.raw}};d.player.statXp=1100;C.save(d,save);assert.equal(C.load(save).player.statXp,1100);
});
test('no rewards on retreat or defeat; display and engine use the same encounter',()=>{
  const r=C.create(),enc=C.encounter(r);
  for(const outcome of ['retreat','defeat']){assert.deepEqual(C.resolve(r,{outcome,stats:{}},enc),{xp:0,gold:0});}
  assert.equal(r.player.wins,0);assert.equal(r.player.gold,0);
  const higher=character('elementalist',36);C.travel(higher,'battlefield');assert.equal(C.encounter(higher).enemies.length,2);
});
