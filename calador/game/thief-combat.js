/* Calador thief/assassin v1, slides 1–8. All clocks below count combat turns. */
(function(global) {
  'use strict';
  const jobs={};
  const skill=(id,name,energyCost,cd,mult,thiefStyle,description,extra={})=>({
    id,name,energyCost,cd,mult,thiefStyle,description,...extra
  });
  function job(id,name,cost,passiveName,passiveDescription,traits,first,second,ult) {
    jobs[id]={id,name,cost,thief:true,hp:.84,def:.76,atk:1,spd:.15,crit:0,evasion:0,
      passiveName,passiveDescription,...traits,skills:[first,second],ultimate:{...ult,id:'ultimate',ult:true}};
  }
  const all={area:'all'};
  job('thief','도적',100,'날렵한 발놀림','속도 +15%, 치명률 +10%. 회피 후 다음 공격 피해 +15%.',{crit:.10},
    skill('quick_dagger','급습 단검',25,1,1.55,'dash','물리 155%, 약점 표식 +1.',{marks:1}),
    skill('smoke_evasion','연막 회피',20,3,0,'stealth','2턴 회피 +25%, 1턴 은신.',{stealth:1,buff:{evasion:.25},turns:2}),
    skill('shadow_flurry','그림자 난무',40,0,.8,'flurry','단일 80% × 3연타.',{hits:3}));
  job('assassin','암살자',140,'급소 간파','치명률 +18%, 치명피해 +25%. 은신 기습 피해 +35%.',{crit:.18,critDmg:.25},
    skill('stealth_incision','은신 절개',30,2,0,'stealth','은신 후 다음 내 턴에 지정 대상에게 치명 강화 230% 절개.',{stealth:2,prepareStrike:true}),
    skill('heart_pierce','심장 찌르기',35,2,2.10,'execute','단일 210%, 소모한 약점 표식당 +25%.',{consumeMark:.25}),
    skill('shadow_execution','그림자 처형',50,0,3.4,'execute','단일 340%. 체력 25% 이하 대상에게 처형 피해 보너스.',{finisher:.25}));
  job('venomancer','맹독술사',140,'맹독 조율','맹독 +1턴, 독 피해 +25%, 중독 대상 적중률 +15%.',{poisonPower:.25,poisonDuration:1},
    skill('poison_dagger','독 단검 투척',25,1,1.6,'throw','단일 160%, 맹독 1중첩(3턴).',{poison:1}),
    skill('poison_mist','독안개 살포',35,3,0,'poison','적 전체에 맹독 1중첩, 치유량 35% 감소.',{...all,poison:1,healBlock:.35,turns:3}),
    skill('plague_burst','역병 폭발',50,0,2.8,'poison','적 전체에 중첩 비례 280~400% 독 폭발.',{...all,plagueBurst:true}));
  job('trickster','트릭스터',140,'기만 술수','회피 +20%, 속도 +20%. 디버프 대상 피해 +20%.',{spd:.20,evasion:.20},
    skill('decoy_double','미끼 분신',25,3,0,'decoy','2턴간 단일 공격을 대신 받는 미끼 분신.',{clones:1,decoy:true,turns:2}),
    skill('confusion_trap','혼란의 덫',30,2,1.75,'mark','단일 175%, 2턴 명중 -20%, 행동 지연.',{deb:{accuracy:-.2},delay:true,turns:2}),
    skill('phantom_farce','환영 교란극',50,0,2.2,'decoy','전체 220%, 2턴 혼란·명중 저하, 아군 속도 +15%.',{...all,deb:{confuse:.35,accuracy:-.2},buff:{spd:.15},turns:2}));
  job('nightblade','나이트블레이드',200,'어둠의 칼날','공격 +45%, 치명률 +25%, 치명피해 +35%. 은신 회피 시 130% 반격.',{atk:1.45,crit:.25,critDmg:.35},
    skill('shadow_leap','그림자 도약',30,2,0,'stealth','은신 진입, 2턴 치명피해 +30%.',{stealth:2,buff:{critDamage:.3},turns:2}),
    skill('vital_sever','급소 절단',40,2,2.9,'ambush','단일 290%, 표식 3개 이상이면 방어력 35% 무시.',{sever:true}),
    skill('midnight_edge','흑야의 일섬',60,0,3.4,'ambush','단일 절단. 은신 중에는 460% 확정 치명타.',{hiddenMult:4.6,stealthCrit:true}));
  job('phantom_dagger','팬텀대거',190,'질풍 단검술','속도 +35%, 치명률 +20%. 다단 적중 시 표식 +1.',{spd:.35,crit:.2},
    skill('phantom_dance','환영 연무',35,2,1.05,'flurry','단일 105% × 4연타.',{hits:4}),
    skill('space_leap','공간 비약',30,3,0,'evade','2턴 회피 +30%, 속도 +25%, 지정 대상 표식 +2.',{buff:{evasion:.3,spd:.25},marks:2,turns:2}),
    skill('thousand_blades','천검 난무',55,0,1.25,'flurry','무작위 적에게 바람 단검 125% × 6연타.',{hits:6,random:true,element:'WIND'}));
  job('bloodweaver','블러드위버',200,'핏빛 맹약','출혈 피해 +35%. 출혈 대상 흡혈 15%, 중첩당 방어 -5%.',{bleedPower:.35},
    skill('artery_cut','동맥 절개',30,2,2.4,'bleed','단일 240%, 출혈 2중첩(3턴).',{bleed:2}),
    skill('blood_burst','혈흔 폭발',40,3,0,'bleed','출혈을 전부 소모해 중첩당 공격력의 85% 피해.',{burst:'bleed'}),
    skill('crimson_slayer','진홍의 학살자',60,0,2.8,'bleed','전체 280%, 출혈 2중첩, 가한 피해 25% 회복.',{...all,bleed:2,drain:.25}));
  job('venomlord','베놈로드',190,'독성 군주','맹독 상한 7, 독 피해 +45%. 중독된 적 사망 시 인접 적에 맹독 50% 전이.',{poisonCap:7,poisonPower:.45},
    skill('viper_fang','비퍼 팽',30,2,2.35,'poison','단일 235%, 맹독 2중첩(3턴).',{poison:2}),
    skill('venom_chalice','만독의 성배',40,3,0,'poison','전체 맹독 지속 +1턴, 치유 60% 차단.',{...all,extendPoison:true,healBlock:.60,turns:3}),
    skill('abyssal_miasma','심연의 독무',55,0,2.60,'poison','전체 260% 독 피해, 맹독 3중첩.',{...all,poison:3}));
  job('shadowwalker','섀도우워커',190,'그림자 보행','회피 +30%, 은신 유지 기회. 회피 시 120% 반격.',{evasion:.3},
    skill('shadow_double','암영 분신',35,3,0,'decoy','2턴 분신 동행. 공격 적중 시 공격력의 45% 추격.',{clones:1,follow:.45,turns:2}),
    skill('shadow_swap','그림자 교환',25,2,0,'stealth','은신 진입, 지정 대상 명중 -25%(2턴).',{stealth:2,deb:{accuracy:-.25},turns:2}),
    skill('blades_of_night','암흑의 군도',55,0,3,'flurry','전체 300% 암흑·물리, 2턴 아군 회피 +20%.',{...all,buff:{evasion:.2},turns:2,element:'DARK'}));
  job('shadow_lord','그림자 군주',270,'어둠의 지배자','공격 +75%, 치명률 +35%, 치명피해 +55%. 은신 시 단일 회피 80%, 표식 상시 생성.',{atk:1.75,crit:.35,critDmg:.55},
    skill('black_assassin_blade','칠흑의 암살검',35,2,3.9,'ambush','단일 390%(은신 520%), 방어 40% 무시.',{hiddenMult:5.2,pen:.4}),
    skill('shadow_barrier','암영 결계',45,3,0,'stealth','2턴 아군 치명피해 +35%, 은신 진입.',{stealth:2,buff:{critDamage:.35},turns:2}),
    skill('unseen_end','무영의 종말',70,0,4.5,'execute','전체 450%, 각 대상의 약점 표식 전부 기폭.',{...all,consumeMark:.35,element:'DARK'}));
  job('one_strike_slayer','일격필살자',270,'무결점 급소','치명률 +40%, 치명피해 +75%. 표식 5 대상 방어 60% 무시.',{crit:.4,critDmg:.75},
    skill('annihilating_knife','비도 멸절',40,2,4.4,'throw','단일 440%. 표식을 모두 소모해 추가 피해.',{consumeMark:.35}),
    skill('absolute_focus','극한 집중',30,3,0,'mark','다음 공격은 확정 치명타, 치명피해 +40%.',{focus:true}),
    skill('thousand_mile_strike','필살: 천리일격',70,0,6.8,'execute','단일 680%, HP 30% 이하 즉시 처형.',{execute:.3}));
  job('venom_avatar','맹독의 화신',260,'재앙의 독혈','독·출혈 상한 7, 도트 +65%. 중독·출혈 대상 피해 +30%.',{poisonCap:7,bleedCap:7,poisonPower:.65,bleedPower:.65},
    skill('plague_incarnate','역병의 화신',40,2,3.6,'poison','단일 360%, 맹독과 출혈 각각 2중첩.',{poison:2,bleed:2}),
    skill('blood_venom_nova','혈독 대폭발',50,3,0,'poison','모든 적의 맹독·출혈 잔여 피해를 기폭해 중첩 소모.',{...all,burst:'both'}),
    skill('apocalypse_toxin','아포칼립스 톡신',65,0,3.9,'poison','전체 390%, 3턴 매 턴 160% 복합 도트.',{...all,toxin:true}));
  job('illusion_master','환술지배자',260,'환영의 절대자','회피 +40%, 속도 +35%, 적 명중 -25%. 분신 소환 시 받는 피해 -20%.',{evasion:.4,spd:.35},
    skill('mirror_legion','다중 환영군',40,3,0,'decoy','3턴 분신 2체 소환. 매 턴 종료에 각각 협공.',{clones:2,assist:.45,turns:3}),
    skill('reverse_gaze','시선 역전',35,2,0,'decoy','적의 단일 공격을 분신 또는 전열로 유도.',{redirect:true,turns:2}),
    skill('mirage_theatre','신기루 대극장',65,0,3.7,'decoy','전체 370%, 2턴 혼란·행동 지연. 아군 속도 +30%.',{...all,deb:{confuse:.35},delay:true,buff:{spd:.3},turns:2}));
  job('nightstalker','나이트스토커',300,'영원한 그림자','공격 +95%, 속도 +45%, 치명률 +45%, 치명피해 +80%. 시작 은신, 턴 종료 시 50% 재은신.',{atk:1.95,spd:.45,crit:.45,critDmg:.8},
    skill('shadow_hound','그림자 사냥개',35,2,5.2,'ambush','단일 520%, 표식 +2, 은신 유지 판정.',{marks:2,keepHidden:true}),
    skill('formless_veil','무형의 장막',40,3,0,'stealth','2턴 아군 회피 +35%, 적 단일 공격 우선순위 차단.',{buff:{evasion:.35,untargetable:1},turns:2}),
    skill('eternal_assassination','밤의 지배자: 영겁암살',75,0,5.4,'execute','전체 540% 후 지정 대상에게 780% 처형 일격.',{...all,finalStrike:7.8}));
  job('abyssal_reaper','아비설 리퍼',300,'심연의 사신','공격 +105%, 치명피해 +90%, 도트 +75%. HP 25% 이하 또는 디버프 4개 이상인 대상에 +45%.',{atk:2.05,critDmg:.9,poisonPower:.75,bleedPower:.75},
    skill('abyss_scythe','심연의 낫 절단',40,2,5.5,'bleed','단일 550% 관통. 기존 도트 1턴 폭발, 독·출혈 3중첩.',{poison:3,bleed:3,pen:1,burst:'oneTick'}),
    skill('soul_harvest_trap','영혼 수확의 덫',45,3,3.2,'poison','전체 320%, 2턴 치유 80% 차단·공격력 -25%.',{...all,healBlock:.80,deb:{atk:-.25},turns:2,element:'DARK'}),
    skill('reaper_descent','심연의 종말: 사신강림',75,0,6,'execute','전체 600%와 독·출혈 기폭. 처치당 궁극기·기력 환원.',{...all,burst:'both',refundKills:true}));

  // The spec leaves baseline stack coefficients and unstated proc rates tunable.
  const rules=Object.freeze({bleedTick:.16,poisonTick:.18,bleedArmor:.02,poisonHealing:.05,
    dotTurns:3,ambush:1.35,hiddenAmbush:1.6,keepHidden:.5,assassinFinisher:1.5,
    detonationFraction:.75,killEnergy:15,killCharge:35});
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function create(ctx) {
    const {hero,spec,stats,alive,attack,defense,dampen,hurt,heal,mark,value,log,charge,rng,deathChecks}=ctx;
    const id=hero.jobId,record=stats.thief={ambushes:0,stealths:0,evades:0,crits:0,multiHits:0,
      bleedApplications:0,poisonDamage:0,executions:0,marksSpent:0,decoys:0};
    Object.assign(hero,{energy:100,maxEnergy:100,isStealthed:false,stealthTurns:0,cloneCount:0});
    let stealthBorn=-1,clones=null,queued=null,focused=false,riposte=false,lastTarget=null,criticalCount=0;
    function gainEnergy(n){hero.energy=clamp(hero.energy+n,0,100);}
    function stealth(turns){
      if(!hero.isStealthed)record.stealths++;
      hero.isStealthed=true;hero.stealthTurns=Math.max(hero.stealthTurns,turns);stealthBorn=hero.turns;
    }
    if(id==='nightstalker')stealth(1);
    function initEnemy(e){
      e.markStacks=0;e.bleedStacks=0;e.poisonStacks=0;e.bleedTurns=0;e.poisonTurns=0;e.toxinTurns=0;
    }
    ctx.state.enemies.forEach(initEnemy);
    function stacks(t,key,n,turns) {
      const cap=spec[key+'Cap']||5;
      t[key+'Stacks']=clamp((t[key+'Stacks']||0)+n,0,cap);
      t[key+'Turns']=Math.max(t[key+'Turns']||0,turns);
      if(key==='bleed')record.bleedApplications+=n;
    }
    function addMarks(t,n){t.markStacks=clamp((t.markStacks||0)+n,0,5);}
    function wounded(t){return !!(t.bleedStacks||t.poisonStacks||t.toxinTurns);}
    function bonus(t) {
      const debuffs=t.marks.filter(m=>m.negative).length+Number(!!t.bleedStacks)+Number(!!t.poisonStacks)+Number(!!t.markStacks)+Number(!!t.toxinTurns);
      if(id==='trickster' && debuffs)return 1.2;
      if(id==='venom_avatar' && wounded(t))return 1.3;
      if(id==='abyssal_reaper' && (t.hp<=t.maxHp*.25 || debuffs>=4))return 1.45;
      return 1;
    }
    function tickRaw(t,key){
      return attack(hero)*(t[key+'Stacks']||0)*rules[key+'Tick']*(1+(spec[key+'Power']||0));
    }
    function damage(t,raw,pen=0,type='physical',mods={}) {
      if(!raw || !t.hp)return 0;
      ctx.attribute(type==='poison'?'POISON':type==='bleed'?'BLEED':mods.element||'PHYSICAL',
        type==='poison'||type==='bleed'?'dot':type==='clone'?'summon':'physical');
      const done=hurt(t,mods.immediate?t.hp+t.shield:dampen(raw*bonus(t),defense(t),pen),hero,false,{direct:type==='physical',...mods});
      if(type==='poison')record.poisonDamage+=done;
      return done;
    }
    function receipt(t,amount,kind,crit=false){return {id:t.id,damage:amount,crit,kind};}
    function packet(name,skillId,style,targets,extras={}) {
      return {source:'hero',action:name,targets,magic:false,thief:{skillId,style,ambush:false,execution:false,...extras}};
    }
    function debuff(a,t) {
      if(a.deb||a.healBlock||a.delay)mark(t,a.id,a.turns||2,{...a.deb,thiefHealBlock:a.healBlock||0,spd:a.delay?-.35:0},true);
      if(a.delay){
        const i=ctx.state.queue.indexOf(t.id);
        if(i>=0)ctx.state.queue.push(...ctx.state.queue.splice(i,1));
      }
    }
    function onKill(t) {
      if(id!=='venomlord'||!t.poisonStacks)return;
      const n=Math.max(1,Math.floor(t.poisonStacks/2));
      for(const near of alive())if(Math.abs(near.index-t.index)===1)stacks(near,'poison',n,Math.max(1,t.poisonTurns));
    }
    function critical() {
      record.crits++;criticalCount++;charge(15);
      if(id==='phantom_dagger' && criticalCount%6===0)charge(20);
    }
    function detonation(t,mode,results) {
      for(const key of ['poison','bleed']){
        if(!t.hp||!t[key+'Stacks']||mode==='bleed' && key!=='bleed')continue;
        const raw=mode==='bleed'?t.bleedStacks*.85*attack(hero):tickRaw(t,key)*(mode==='both'?t[key+'Turns']*rules.detonationFraction:1);
        results.push(receipt(t,damage(t,raw,0,key),key));
        if(mode!=='oneTick'){t[key+'Stacks']=0;t[key+'Turns']=0;}
      }
    }
    function action(a,chosen,automatic=false) {
      const basic=a.id==='basic', hits=[],perTarget=new Map(),kills=new Set();
      const wasHidden=hero.isStealthed,style=a.thiefStyle||(basic?'dash':'evade');
      const event=packet(a.name,a.id,style,hits);event.ultimate=!!a.ult;
      if(a.ult)hero.ult=0;
      if(!automatic){
        gainEnergy(-(a.energyCost||0)+(basic?15:0));
        if(a.cd)hero.cd[a.id]=a.cd+1;
      }
      lastTarget=chosen;
      if(a.id==='guard'){stats.defenses++;mark(hero,'guard',1,{damageReduction:.48});}
      if(a.stealth)stealth(a.stealth);
      if(a.buff)mark(hero,a.id,a.turns||2,a.buff);
      if(a.focus)focused=true;
      if(a.prepareStrike)queued={target:chosen,turn:hero.turns+1};
      if(a.clones){
        clones={count:a.clones,turns:a.turns,born:hero.turns,decoy:a.decoy,follow:a.follow,assist:a.assist};
        hero.cloneCount=a.clones;record.decoys+=a.clones;
      }
      if(a.redirect)mark(hero,'redirect',a.turns,{redirect:1});
      const group=a.area==='all'?alive():[chosen];
      function strike(t,mult,forcedFinal=false) {
        if(!t?.hp)return false;
        const evade=clamp((t.evasion||0)+value(t,'evasion')-value(hero,'accuracy')-(id==='venomancer' && t.poisonStacks?.15:0),0,.85);
        if(evade && rng()<evade){hits.push({id:t.id,text:'회피'});return false;}
        const ambush=wasHidden && !perTarget.size;
        const marks=t.markStacks||0,critChance=.08+spec.crit+value(hero,'crit')+(ambush?.2:0)+(a.prepared?.25:0);
        const crit=!value(t,'critImmune') && (focused || a.stealthCrit && ambush || rng()<critChance);
        const critMult=1.5+(spec.critDmg||0)+value(hero,'critDamage')+(ambush?.25:0)+(focused?.4:0);
        let coefficient=ambush && a.hiddenMult?a.hiddenMult:mult;
        if(a.consumeMark)coefficient+=marks*a.consumeMark;
        if(a.plagueBurst)coefficient+=Math.min(5,t.poisonStacks||0)*.24;
        const finisher=!!(a.finisher && t.hp<=t.maxHp*a.finisher);
        let pen=a.pen||0;
        if(a.sever && marks>=3)pen=Math.max(pen,.35);
        if(id==='one_strike_slayer' && marks===5)pen=Math.max(pen,.6);
        const raw=attack(hero)*coefficient*(crit?critMult:1)*(ambush && !a.hiddenMult?(id==='nightstalker'?rules.hiddenAmbush:rules.ambush):1)
          *(riposte?1.15:1)*(finisher?rules.assassinFinisher:1);
        const immediate=!!(a.execute && t.hp<=t.maxHp*a.execute);
        const leech=(a.drain||0)+(id==='bloodweaver' && t.bleedStacks?.15:0);
        const n=damage(t,raw,pen,'physical',{immediate,element:a.element});
        hits.push(receipt(t,n,immediate||forcedFinal?'execute':'physical',crit));
        if(a.element==='POISON' || ['venomancer','venomlord','venom_avatar'].includes(id) && (a.poison||a.plagueBurst))record.poisonDamage+=n;
        if(crit)critical();
        if(leech)heal(hero,n*leech);
        if(a.consumeMark && marks){t.markStacks=0;record.marksSpent+=marks;charge(35);}
        if(!t.hp && (immediate||finisher||forcedFinal||a.thiefStyle==='execute'||a.consumeMark))kills.add(t);
        perTarget.set(t,(perTarget.get(t)||0)+1);
        return true;
      }
      for(let i=0;i<(a.hits||1);i++){
        const live=alive(),targets=a.random && live.length?[live[Math.min(live.length-1,Math.floor(rng()*live.length))]]:group;
        for(const t of targets)if(a.mult>0)strike(t,a.mult);
      }
      if(a.finalStrike && chosen.hp>0)strike(chosen,a.finalStrike,true);
      const contacts=[...perTarget.values()].reduce((n,v)=>n+v,0);
      if(contacts>=2)record.multiHits+=contacts;
      if(contacts){
        if(wasHidden) {
          event.thief.ambush=true;record.ambushes++;
          if(id==='nightblade'||id==='nightstalker')charge(25);
          const retain=id==='shadowwalker'||id==='shadow_lord'||a.keepHidden;
          if(!retain||rng()>=rules.keepHidden){hero.isStealthed=false;hero.stealthTurns=0;}
        }
        if(!a.focus)focused=false;riposte=false;
      }
      for(const t of group) {
        if(!t.hp || a.mult && !perTarget.has(t))continue;
        if(a.burst)detonation(t,a.burst,hits);
        if(a.plagueBurst){t.poisonStacks=0;t.poisonTurns=0;}
        if(t.hp<=0){if(a.burst)kills.add(t);continue;}
        if(a.poison)stacks(t,'poison',a.poison,rules.dotTurns+(spec.poisonDuration||0));
        const ordinaryBlade=!!(a.mult && !a.poison && !a.plagueBurst && !a.burst && !a.random && !['poison','decoy'].includes(style));
        if(a.bleed||ordinaryBlade)stacks(t,'bleed',a.bleed||1,rules.dotTurns);
        if(a.extendPoison && t.poisonStacks)t.poisonTurns++;
        if(a.toxin)t.toxinTurns=3;
        const extra=(a.marks||0)+(basic?1:0)+(id==='shadow_lord'&&perTarget.has(t)?1:0);
        if(extra)addMarks(t,extra);
        debuff(a,t);
        if(!perTarget.has(t) && !hits.some(h=>h.id===t.id) && (a.poison||a.marks||a.deb||a.healBlock||a.extendPoison))
          hits.push({id:t.id,kind:a.poison||a.extendPoison?'poison':'mark',statusOnly:true});
      }
      if(id==='phantom_dagger' && (a.hits||1)>1)for(const t of perTarget.keys())if(t.hp)addMarks(t,1);
      if(clones?.follow && contacts && chosen.hp){
        const n=damage(chosen,attack(hero)*clones.follow,0,'clone');
        hits.push(receipt(chosen,n,'clone'));
      }
      if(kills.size){record.executions+=kills.size;event.thief.execution=true;charge(35*kills.size);}
      if(a.refundKills){
        const count=group.filter(t=>!t.hp).length;
        gainEnergy(count*rules.killEnergy);charge(count*rules.killCharge);
      }
      if(!a.ult && !automatic)charge(basic?(contacts?20:0):a.id==='guard'?15:30);
      deathChecks(a);
      if(hits.some(h=>h.damage))stats.hits.push({category:a.element||'PHYSICAL',damage:hits.reduce((n,h)=>n+(h.damage||0),0)});
      return event;
    }
    function startTurn(unit,canAct) {
      if(unit!==hero)return null;
      gainEnergy(35);
      if(!canAct||!queued||queued.turn>hero.turns)return null;
      const target=queued.target;queued=null;
      if(!target.hp)return null;
      return action({id:'incision_release',name:'은신 절개 · 급소 기습',mult:2.3,thiefStyle:'ambush',prepared:true},target,true);
    }
    function endTurn(unit) {
      const hits=[];
      if(unit===hero){
        if(clones && clones.turns>0){
          const target=lastTarget?.hp?lastTarget:alive()[0];
          if(clones.assist && target)for(let i=0;i<clones.count && target.hp;i++)
            hits.push(receipt(target,damage(target,attack(hero)*clones.assist,0,'clone'),'clone'));
          // Assist on the casting turn counts as the first of the specified three volleys.
          if((clones.assist||clones.born<hero.turns) && --clones.turns===0){clones=null;hero.cloneCount=0;}
        }
        if(hero.isStealthed && stealthBorn<hero.turns && --hero.stealthTurns<=0)hero.isStealthed=false;
        if(id==='nightstalker' && rng()<.5)stealth(1);
        if(!hits.length)return null;
        deathChecks(null);return packet('환영 분신 협공','clone_assist','decoy',hits);
      }
      for(const key of ['poison','bleed'])if(unit.hp && unit[key+'Stacks']>0){
        const n=damage(unit,tickRaw(unit,key),0,key);hits.push(receipt(unit,n,key));charge(8);
        // Spread before expiry so a fatal final tick can still infect a neighbour.
        if(!unit.hp)deathChecks(null);
        if(--unit[key+'Turns']<=0){unit[key+'Turns']=0;unit[key+'Stacks']=0;}
      }
      if(unit.hp && unit.toxinTurns>0){
        const raw=attack(hero)*1.6*(1+Math.max(spec.bleedPower||0,spec.poisonPower||0));
        hits.push(receipt(unit,damage(unit,raw,0,'poison'),'poison'));unit.toxinTurns--;charge(8);
      }
      if(!hits.length)return null;
      deathChecks(null);const poison=hits.some(h=>h.kind==='poison'),bleed=hits.some(h=>h.kind==='bleed');
      return packet(poison && bleed?'맹독 · 출혈':poison?'맹독':'출혈','thief_dot',poison?'poison':'bleed',hits);
    }
    function enemyAvoids(enemy,area,hits){
      if(!area && (clones?.decoy||value(hero,'untargetable')||value(hero,'redirect'))){
        const redirect=value(hero,'redirect'),front=redirect && !clones?alive().find(t=>t!==enemy && !t.row):null;
        hits.push({id:'hero',text:redirect?'시선 역전':clones?'분신':'은신'});
        if(front){
          ctx.attribute('PHYSICAL','enemy');
          hits.push(receipt(front,hurt(front,dampen(attack(enemy),defense(front)),enemy), 'redirect'));
          deathChecks(null);
        }
        return true;
      }
      if(value(enemy,'confuse') && rng()<value(enemy,'confuse')){hits.push({id:'hero',text:'혼란'});return true;}
      const stealthBonus=!area && hero.isStealthed?.35:0;
      const chance=spec.evasion+value(hero,'evasion')-value(enemy,'accuracy')+stealthBonus+(id==='illusion_master'?.25:0);
      const probability=!area && id==='shadow_lord' && hero.isStealthed?Math.max(.8,chance):chance;
      if(probability<=0 || rng()>=clamp(probability,0,1))return false;
      record.evades++;charge(20);addMarks(enemy,1);
      hits.push({id:'hero',text:'회피'});if(id==='thief')riposte=true;
      const counter=id==='shadowwalker'?1.2:id==='nightblade'&&hero.isStealthed?1.3:0;
      if(counter && enemy.hp){
        hits.push(receipt(enemy,damage(enemy,attack(hero)*counter), 'counter'));deathChecks(null);
      }
      return true;
    }
    const areaNames=/광역|전체|파동|폭풍|노바|파멸|차원 붕괴|지반 분쇄|불길|브레스|성광의 비|화염 포효|지진|대륙 압살|지옥불 휩쓸기|용의 숨결/;
    return {action,startTurn,endTurn,onKill,initEnemy,enemyAvoids,
      delayedDue:()=>!!(queued && queued.target.hp>0 && queued.turn<=hero.turns),
      followDue:unit=>unit===hero?!!(clones?.assist && alive().length):!!(unit.hp && (wounded(unit))),
      isArea:a=>!!a.area||areaNames.test(a.name),
      incoming:area=>(area && hero.isStealthed?.8:1)*(id==='illusion_master'&&hero.cloneCount?.8:1),
      defLoss:t=>(t.bleedStacks||0)*(id==='bloodweaver'?.05:rules.bleedArmor),
      healing:t=>1-Math.max(value(t,'thiefHealBlock'),(t.poisonStacks||0)*rules.poisonHealing)};
  }
  global.CaladorThiefCombat=Object.freeze({jobs,rules,create});
})(globalThis);
