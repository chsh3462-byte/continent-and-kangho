'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../game/battle-effects.js');
const E=globalThis.CaladorBattleEffects;
const target=(id,damage,extra={})=>({id,damage,...extra});
const event=(style,targets,extra={})=>({action:'도적 기술',targets,thief:{style,...extra}});

test('resolved ambush, throwing, decoy, and ongoing damage use separate movements',()=>{
  const tx=(style,targets,extra)=>E.profile(event(style,targets,extra),{},{});
  const victim=target('e1',40);
  assert.equal(tx('dash',[victim]).melee,true);
  assert.equal(tx('dash',[victim],{ambush:true}).technique,'ambush');
  const throwHit=tx('throw',[victim],{ambush:true});
  assert.equal(throwHit.delivery,'knife');assert.equal(throwHit.melee,false);assert.equal(throwHit.ambush,true);
  assert.equal(tx('decoy',[]).self,true);
  assert.equal(tx('poison',[{...victim,kind:'poison'}]).delivery,'tick');
  assert.equal(tx('flurry',[{...victim,kind:'clone'}]).delivery,'clone');
  assert.equal(tx('evade',[{...victim,kind:'counter'}]).technique,'ambush');
  assert.equal(E.profile({action:'강타',targets:[victim]},{}).technique,'heavy');
});

test('multi-hit order and target survive aggregation, including evade and counter',()=>{
  const receipts=[
    target('a',34),target('b',18,{crit:true}),{id:'hero',text:'회피'},
    target('a',30,{kind:'counter'}),target('c',63,{crit:true}),target('c',125,{kind:'execute'})
  ];
  const t=E.hitTimeline(event('flurry',receipts));
  assert.deepEqual(t.beats.map(b=>b.receipt),receipts);
  assert.deepEqual(t.beats.map(b=>b.id),['a','b','hero','a','c','c']);
  assert.deepEqual(t.beats.map(b=>b.hold),[0,96,0,0,96,120]);
  for(const b of t.beats){
    assert.equal(E.hitMoment(t,b.start).beat.index,b.index);
    if(b.hold){
      assert.equal(E.hitMoment(t,b.freezeAt+1).progress,E.hitMoment(t,b.freezeAt+b.hold-1).progress);
      assert.equal(E.hitMoment(t,b.freezeAt+1).holding,true);
      assert.equal(E.frozenBetween(t,b.freezeAt-8,b.freezeAt+b.hold+5),b.hold);
      assert.equal(E.frozenBetween(t,b.freezeAt+1,b.freezeAt+9),8);
    }
  }
  assert.equal(E.frozenBetween(t,-200,t.duration+200),312);
  assert.equal(E.hitMoment({beats:[]},50),null);
});

test('one critical execution reserves a single 120ms hitstop at its actual contact',()=>{
  const t=E.hitTimeline(event('execute',[target('x',52,{crit:true})],{execution:true}));
  assert.equal(t.beats[0].hold,120);
  assert.equal(t.beats[0].receipt.damage,52);
  assert.equal(E.hitMoment(t,t.beats[0].end-1).holding,false);
});