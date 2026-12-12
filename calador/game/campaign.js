'use strict';
(() => {
  const { CharacterProgression, SITES, RANKS, mageJobsData, thiefJobsData, SPIRIT_GRADES } = CaladorAdvancement;
  const SAVE_KEY = 'calador.turn.campaign.v1';
  const encounters = {
    guild:['길드의 파수 인형','training','시험관 렌의 길드 실기 상대입니다.'],
    darkSanctum:['밤의 그림자','shadow','파수꾼 누아가 불러낸 시련의 상대입니다.'],
    academy: ['마력 훈련 인형', 'training', '문양이 빛날 때 연습 마력탄을 시험하세요.'],
    barracks: ['훈련장 늑대', 'wolf', '사관학교 토벌 의뢰에 포함되는 훈련 상대입니다.'],
    altar: ['원소 수호자', 'elementGuardian', '원소의 제단을 지키는 시련의 수호자입니다.'],
    forest: ['정령 수호자', 'spiritGuardian', '첫 정령핵과 정령계 시련의 증표를 얻을 수 있습니다.'],
    tower: ['고대 마력 골렘', 'golem', '석판의 비전 문자가 새겨진 골렘입니다.'],
    archive: ['서고의 마족', 'demon', '금서 조각을 품은 서고의 파수꾼입니다.'],
    graveyard: ['묘지의 리치', 'lich', '영혼 파편을 얻을 수 있는 일반 리치입니다.'],
    abyss: ['심연의 군주', 'abyssLord', '워록의 마지막 전직 시련을 지키는 군주입니다.'],
    shrine: ['성기사단장', 'holyGuardian', '리치의 왕좌 의식에 필요한 성국 수호자입니다.'],
    throne: ['왕좌의 시련 기사', 'boss', '아크리치가 제시한 시련의 마지막 상대입니다.'],
    holy: ['침입한 마족', 'demon', '성국 수호와 단죄관의 마족 토벌 대상입니다.'],
    battlefield: ['전장의 비룡', 'dragon', '토벌하면 용인화의 길이 열립니다.'],
    hideout: ['뱀파이어 로드', 'vampire', '흑기사에게 충성의 맹세를 요구하는 군주입니다.']
  };
  const quests = {
    guild:'모험가는 길드 시험에 합격하고 Lv.4에 도적으로 전직할 수 있습니다. 분과 실기에서는 시험용 장비와 기술을 빌립니다.',
    darkSanctum:'4차 도적은 은신 기습과 회피 경험을 쌓은 뒤, 밤의 시련을 통과해 나이트스토커로 각성합니다.',
    academy:'입문 의뢰를 받고 연습 마력탄을 3회 적중하세요. Lv.4부터 1-3의 시험관 그리모어를 쓰러뜨리고 학원에서 전직할 수 있습니다.',
    barracks:'토벌 의뢰로 몬스터 3마리를 처치하세요. Lv.4부터 1-2의 수석 교관 가렌을 쓰러뜨리고 사관학교에서 전직할 수 있습니다.',
    altar:'화염·빙결·번개로 각각 적중한 뒤 원소 공명 시험을 보고하세요.',
    forest:'정령핵으로 계약을 맺고, 정령계 시련을 통해 등급을 높이세요.',
    tower:'마력 회로 조율과 고대 룬 석판 해독을 진행하세요.',
    archive:'마족에게서 금서 조각을 모아 금기 마도서를 해독하세요.',
    graveyard:'망자의 영혼 파편을 모아 네크로맨서 의식을 치르세요.',
    abyss:'악마와 계약하거나 심연의 군주 시련에 도전하세요. 4차 암살·맹독 계열은 금기 의식으로 아비설 리퍼에 도전할 수 있습니다.',
    shrine:'생명의 성물과 영혼 성물함을 다루는 거점입니다.',
    throne:'아크리치의 제안과 리치 전용 각성 의식이 기다립니다.',
    holy:'성국에 입문하고 마족을 토벌해 신성 계보를 진행하세요.',
    battlefield:'전장의 시련을 통해 용과 계약하거나 직접 토벌하세요.',
    hideout:'마기 흡수와 뱀파이어 로드의 맹세를 진행하세요.'
  };
  const fieldTrials = {
    '1-2':['knightExam'],'1-3':['mageExam'],'2-1':['paladinExam'],'2-4':['holyExam'],
    '3-1':['warlordExam'],'3-3':['dragonChoice'],'3-4':['bastionTrial'],'3-5':['dragonLordTrial'],
    '4-1':['spiritCommunion'],'4-2':['elementTrial'],'4-3':['archmageTrial'],'4-4':['spiritKingTrial'],'4-5':['spiritKingTrial'],
    '5-1':['arcaneTrial'],'5-2':['runeTablet'],'5-3':['truthTrial','runeMasterTrial'],
    '6-1':['darkOath'],'6-2':['vampireOath'],'6-3':['necroRitual'],'6-4':['abyssTrial'],
    '7-2':['phylactery'],'7-3':['archlichAwakening','archlichOffer'],'7-4':['holyGuardian'],
  };
  const resources={spiritCore:['spiritCores','정령핵'],grimoirePage:['bookPages','금서 조각'],soulFragment:['soulFragments','망자의 영혼 파편']};
  function syncMaterials(p,s) {
    const records=new Map(p.inventory.map(item=>[item.id,item]));
    for(const [id,[field,name]] of Object.entries(resources)) {
      if(s[field]>0) records.set(id,{id,name,amount:s[field]});
      else records.delete(id);
    }
    p.inventory=[...records.values()];
  }
  const contractId = /^spiritContract\.(fire|water|wind|earth|light|dark)\.([1-4])$/;
  function readBag(raw,accept = () => true) {
    const out=new Map();
    for(const item of Array.isArray(raw)?raw:[]) {
      if(!item || typeof item.id!=='string' || !item.id || !accept(item.id)) continue;
      const n=int(item.amount,0,1e8,0);
      if(!n) continue;
      const old=out.get(item.id);
      if(old) old.amount=Math.min(1e8,old.amount+n);
      else out.set(item.id,{id:item.id,name:String(item.name || item.id).slice(0,90),amount:n});
    }
    return [...out.values()];
  }
  const int=(v,lo,hi,fallback=lo)=> Number.isFinite(v) ? Math.min(hi,Math.max(lo,Math.floor(v))) : fallback;
  const cost = level => 40 + 8 * level;
  const nameOf = id => RANKS[id]?.name || mageJobsData[id]?.name || thiefJobsData[id]?.name || '모험가';
  function create(saved) {
    const raw = saved?.version===1 ? saved : {};
    const level=int(raw.level,1,150);
    const progress=new CharacterProgression('adventurer',raw.progress,level);
    const gradeMap={};
    for(const id of progress.s.contracts) {
      gradeMap[id]=int(raw.spiritGrades?.[id],1,4,id===progress.s.spiritType?progress.s.spiritRank:1);
    }
    const player={
      version:1, name:'모험가', level, xp:int(raw.xp,0,2000), statXp:int(raw.statXp,0,1e7),
      gold:int(raw.gold,0,1e9), wins:int(raw.wins,0,1e8), site:Object.hasOwn(SITES,raw.site)?raw.site:'academy',
      learnedSpells:Array.isArray(raw.learnedSpells)?raw.learnedSpells.filter(id=>CaladorSpells.get(id)):[],
      equippedSpells:Array.isArray(raw.equippedSpells)?raw.equippedSpells.slice(0,5):[],
      spiritGrant:typeof raw.spiritGrant==='string'?raw.spiritGrant:'',
      tempStatLevel:int(raw.tempStatLevel,0,1e6),
      worldVersion:1,zoneId:typeof raw.zoneId==='string' ? raw.zoneId:'1-1',
      visitedZones:Array.isArray(raw.visitedZones)?[...new Set(raw.visitedZones.filter(id=>typeof id==='string'))]:['1-1'],
      raceKills:Object.fromEntries(Object.entries(raw.raceKills || {}).filter(([tag,n])=>/^[A-Z_]+$/.test(tag) && Number.isSafeInteger(n) && n>=0)),
      inventory:readBag(raw.inventory),scrolls:readBag(raw.scrolls,id=>CaladorSpells.get(id)),spiritGrades:gradeMap,
      visited:Array.isArray(raw.visited)?[...new Set(raw.visited.filter(id=>Object.hasOwn(SITES,id)))]:['academy'],
      journal:Array.isArray(raw.journal)?raw.journal.filter(v=>typeof v==='string').slice(-12):[],
      hpFraction:raw.hpFraction===0.8?0.8:1, mpFraction:raw.mpFraction===0.8?0.8:1
    };
    for(const [id,[field]] of Object.entries(resources)) {
      const amount=player.inventory.find(item=>item.id===id)?.amount || 0;
      progress.s[field]=Math.max(amount,progress.s[field]);
    }
    const sync=()=>{
      const s=progress.s;
      syncMaterials(player,s);
      Object.assign(player,{level:s.level,statLevel:s.statLevel,jobId:s.rank,levelLocked:progress.hidden,
        spiritGrade:s.spiritRank,spiritId:s.spiritType,contracts:s.contracts,spiritContracts:s.contracts,dragonRoute:s.dragon==='용의 축복'?'contract':s.dragon==='용인화'?'slay':'',
        dragonChoice:s.dragon==='용의 축복'?'contract':s.dragon==='용인화'?'slay':'',
        valakOffer:s.offer==='수락'?'accept':s.offer==='거부'?'refuse':'',sageLegacy:s.sageLegacy});
      if(player.jobId==='spirit') {
        player.spiritGrades[s.spiritType]=s.spiritRank;
        CaladorSpells.grantContract(player);
      }
    };
    sync();
    const run={player,progress,sync,resolved:new WeakSet(),trialEncounters:new WeakMap()};
    if(globalThis.CaladorWorld && !canEnterZone(run,player.zoneId).allowed) player.zoneId='1-1';
    player.visitedZones=[...new Set([...player.visitedZones,player.zoneId])];
    return run;
  }
  function save(run,storage=localStorage) {
    storage.setItem(SAVE_KEY,JSON.stringify({...run.player,isCombatLocked:false,progress:run.progress.s}));
  }
  function load(storage=localStorage) {
    const raw=storage.getItem(SAVE_KEY);
    return create(raw?JSON.parse(raw):undefined);
  }
  function log(run,message) {
    run.player.journal.push(message);
    run.player.journal=run.player.journal.slice(-12);
  }
  function travel(run,id) {
    if (!Object.hasOwn(SITES,id)) return;
    run.player.site=id;
    if (!run.player.visited.includes(id)) run.player.visited.push(id);
    const choices={holy:'성국',battlefield:'무한 전쟁터',hideout:'이교도 은신처'};
    if (choices[id]) run.progress.choose(choices[id],id);
  }
  function canEnterZone(run,id) {
    return globalThis.CaladorWorld.access(run.player,id);
  }
  function selectZone(run,id) {
    if(!canEnterZone(run,id).allowed) return false;
    run.player.zoneId=id;
    if(!run.player.visitedZones.includes(id)) run.player.visitedZones.push(id);
    return true;
  }
  function worldEncounter(run,id,mode='normal',rng=Math.random) {
    if(!selectZone(run,id)) return null;
    return globalThis.CaladorWorld.encounter(run.player,id,mode,rng);
  }
  function encounter(run) { return worldEncounter(run,run.player.zoneId,'normal'); }
  const thiefTrials={
    guildExam:{name:'길드 입문 시험',site:'guild',job:'thief',rank:'adventurer',goal:'연습용 단검을 빌려 파수 인형을 제압하세요. 급습 단검과 연막 회피를 사용할 수 있습니다.'},
    venomExam:{name:'독약 제조 시험',site:'guild',job:'venomancer',rank:'thief',level:30,needs:'venomBrew',metric:'poisonDamage',goal:'제조한 독약을 독 단검 투척으로 맞혀 맹독 피해를 발생시킨 뒤 승리하세요.'},
    trapExam:{name:'교란·함정 시험',site:'guild',job:'trickster',rank:'thief',level:30,metric:'decoys',goal:'미끼 분신으로 상대를 교란하고 승리하세요.'},
    speedExam:{name:'연타·속도 시련',site:'guild',job:'phantom_dagger',rank:'assassin',level:80,metric:'multiHits',goal:'환영 연무로 다단 타격을 적중시키고 승리하세요.'},
    nightTrial:{name:'밤의 시련',site:'darkSanctum',target:'nightstalker',goal:'현재 직업으로 파수꾼이 불러낸 밤의 그림자를 꺾으세요.'},
    abyssRite:{name:'심연의 금기 의식',site:'abyss',target:'abyssal_reaper',goal:'현재 직업으로 의식에 응한 심연의 사자를 쓰러뜨리세요.'},
    drillVeil:{name:'은신·회피 실습',site:'guild',job:'thief',repeat:true,goal:'연막 회피 후 기습하세요. 승리하면 실제 은신·기습·회피 횟수가 기록됩니다.'},
    drillVenom:{name:'맹독 실습',site:'guild',job:'venomancer',repeat:true,goal:'독 단검 투척으로 중독시키세요. 승리하면 실제 맹독 피해가 기록됩니다.'},
    drillExecute:{name:'치명·처형 실습',site:'guild',job:'assassin',repeat:true,goal:'약점 표식을 모아 심장 찌르기로 소모하고, 상대가 약해지면 그림자 처형을 쓰세요.'}
  };
  function trainingOptions(run){
    const s=run.progress.s;
    return Object.entries(thiefTrials).flatMap(([id,trial])=>{
      if(run.player.site!==trial.site || s.worldTrials.includes(id))return [];
      if(trial.rank && s.rank!==trial.rank || trial.repeat && (run.progress.job!=='thief'||run.progress.hidden))return [];
      const target=thiefJobsData[trial.target];
      if(target && !target.parents.includes(s.rank))return [];
      const min=target?.level || trial.level || 1;
      let reason=s.level<min?'Lv.'+min+' 필요':'';
      if(!reason && trial.needs && !s.worldTrials.includes(trial.needs))reason='먼저 시험 독약을 제조하세요.';
      if(!reason && target && Object.entries(target.metrics).some(([k,n])=>s.thiefRecord[k]<n))reason=run.progress.condition(trial.target);
      return [{id,name:trial.name,goal:trial.goal,ready:!reason,reason,repeat:!!trial.repeat}];
    });
  }
  function trialEncounter(run,id){
    if(run.player.isCombatLocked || !trainingOptions(run).some(q=>q.id===id && q.ready))return null;
    const tr=thiefTrials[id],p=run.player;
    const strength=20+p.level*4.5+p.statLevel*3.5;
    const name=id==='nightTrial'?'밤의 그림자':id==='abyssRite'?'심연의 사자':'길드의 파수 인형';
    const enemy={id:'trial-opponent',monsterId:tr.target?'specter':'training',name,kind:tr.target?'specter':'training',
      rank:'normal',row:0,hp:Math.round(strength*(tr.target?15:id==='guildExam'?3.2:8)),
      atk:Math.round(strength*(tr.target?1.55:.72)),def:Math.round(5+p.level*.28),spd:18+p.level*.22,raceTags:[]};
    const enc={name:tr.name,siteId:tr.site,mode:'training',xp:0,gold:0,trainingId:id,trainingJob:tr.job||p.jobId,enemies:[enemy]};
    run.trialEncounters.set(enc,id);return enc;
  }
  function scoreTrial(run,result,enc,empty){
    const id=run.trialEncounters.get(enc),trial=thiefTrials[id];
    if(!trial || run.resolved.has(enc) || !['victory','retreat','defeat'].includes(result?.outcome))return empty;
    run.resolved.add(enc);
    const victory=result.outcome==='victory' && matchedKills(enc,result.stats?.kills).length===enc.enemies.length;
    const stats=result.stats?.thief || {};
    if(victory)run.progress.recordThief(stats);
    const passed=victory && (!trial.metric || int(stats[trial.metric],0,1e9)>0);
    if(passed && !trial.repeat)earn(run.progress.s,id);
    const message=passed?(trial.repeat?'실습 기록 완료':'시험 통과')+' · '+trial.name:
      victory?'실기 목표 미달 · '+trial.goal:'실기 중단 · '+trial.name;
    log(run,message);run.sync();return {...empty,training:true,passed,message};
  }
  function spend(bag,entry) {
    if(--entry.amount===0) bag.splice(bag.indexOf(entry),1);
  }
  function useScroll(run,id) {
    const p=run.player,entry=p.scrolls.find(item=>item.id===id);
    if(!entry || p.learnedSpells.includes(id) || !CaladorSpells.learn(p,id)) return false;
    spend(p.scrolls,entry);log(run,CaladorSpells.get(id).name+' 스크롤 해독');
    return true;
  }
  function useItem(run,id) {
    const p=run.player,s=run.progress.s,entry=p.inventory.find(item=>item.id===id);
    if(!entry || p.isCombatLocked) return false;
    if(id==='spiritDivineContract') {
      const spell='SPIRIT-5-01';
      if(p.learnedSpells.includes(spell) || !CaladorSpells.learn(p,spell)) return false;
    } else {
      const parts=contractId.exec(id);
      if(!parts || p.jobId!=='spirit') return false;
      const [,element,rawGrade]=parts, grade=Number(rawGrade);
      if(s.contracts.includes(element) && p.spiritGrades[element]>=grade) return false;
      if(!s.contracts.includes(element)) s.contracts.push(element);
      p.spiritGrades[element]=Math.max(p.spiritGrades[element] || 1,grade);
      s.spiritType=element;s.spiritRank=p.spiritGrades[element];run.sync();
    }
    spend(p.inventory,entry);log(run,entry.name+' 사용');
    return true;
  }
  function actions(run) {
    const p=run.player, pr=run.progress,s=pr.s, site=p.site;
    const list=pr.questOptions().filter(a=>a.site===site);
    const add=(id,label,ready=true)=>list.push({id,label,ready,site});

    if(s.rank==='black'&&site==='hideout'&&!s.oath) add('충성 맹세','뱀파이어 로드에게 충성 맹세',s.vampireKills>0);

    return list;
  }
  function perform(run,id) {
    const q=actions(run).find(a=>a.id===id);
    if (!q?.ready) return false;
    const p=run.player;
    const vitals={hp:p.hpFraction,maxHp:1,resource:p.mpFraction,resourceMax:1,syncVitals(){
      p.hpFraction=this.hp; p.mpFraction=this.resource;
    }};
    if(!run.progress.choose(id,p.site,vitals))return false;
    if(Object.hasOwn(CaladorAdvancement.SPIRITS || {},id) && p.jobId==='spirit') run.progress.s.spiritRank=p.spiritGrades[id] || 1;
    run.sync();log(run,q.label);return true;
  }
  function promote(run,id) {
    if(!run.progress.advance(id,run.player.site))return false;
    run.sync();
    const p=run.player;
    if(id==='mage') ['SPECIAL-1-01','FIRE-1-01'].forEach((spell,i)=>{
      CaladorSpells.learn(p,spell); CaladorSpells.equip(p,spell,i);
    });
    log(run,nameOf(id)+' 전직');return true;
  }
  function matchedKills(enc,reported) {
    const roster=new Map(enc.enemies.map(unit=>[unit.id,unit]));
    const list=[];
    for (const kill of reported || []) {
      const unit=roster.get(kill.id);
      if(!unit) continue;
      roster.delete(kill.id);
      list.push({...kill,monsterId:unit.monsterId,kind:unit.kind,rank:unit.rank || unit.role,
        raceTags:unit.raceTags || [],isBoss:unit.isBoss,template:unit});
    }
    return list;
  }
  function earn(s,id) {
    if(!s.worldTrials.includes(id))s.worldTrials.push(id);
  }
  function applyTrial(run,result,enc,complete) {
    const p=run.player,s=run.progress.s,st=result.stats||{};
    const boss=enc.mode==='boss' && enc.enemies.some(m=>m.isBoss);
    if(!boss) return [];
    const allowed=fieldTrials[enc.zoneId] || [];
    const triggers=(enc.triggerIds || []).filter(id=>allowed.includes(id));
    const survived=['victory','retreat'].includes(result.outcome);
    const valak=triggers.includes('archlichOffer');
    if(valak && run.progress.job==='knight' && !run.progress.hidden && !s.offer) {
      const choice={accept:'수락',refuse:'거부'}[st.valakOffer];
      if(choice) {s.offer=choice;log(run,'발라크의 제안 '+choice);}
    }
    if(valak && s.offer==='거부' && survived && Number.isFinite(st.lowestDefensePercent) && st.lowestDefensePercent<=20) {
      s.defense=Math.min(s.defense,st.lowestDefensePercent);earn(s,'valakRefusedTrial');
    }
    if(triggers.includes('bastionTrial') && s.rank==='juggernaut' && survived && st.defenses===0) {
      const colossus=enc.enemies.find(enemy=>enemy.isBoss);
      const contacts=st.colossusHits ?? st.bossHitsById?.[colossus.monsterId] ?? st.bossHitsById?.[colossus.id] ?? 0;
      if(contacts>=5) {s.survived=Math.max(5,s.survived);earn(s,'bastionTrial');}
    }
    if(result.outcome!=='victory') return [];
    if(triggers.includes('dragonChoice') && s.rank==='warlord' && !s.dragon) {
      if(st.dragonChoice==='contract') s.dragon='용의 축복';
      if(complete && st.dragonChoice==='slay') s.dragon='용인화';
      if(s.dragon) {earn(s,'dragonChoice');log(run,'이그니라크 · '+s.dragon);}
    }
    if(!complete) return [];
    for(const id of triggers) {
      if(['dragonChoice','bastionTrial','archlichOffer','archlichAwakening'].includes(id)) continue;
      earn(s,id);
    }
    if(valak && run.progress.job==='knight' && s.offer==='수락') {s.trial=true;earn(s,'valakAcceptedTrial');}
    if(triggers.includes('archlichAwakening') && s.rank==='lich' && s.lichSouls>=100) earn(s,'archlichAwakening');
    return triggers;
  }
  function resolve(run,result,enc,rng=Math.random) {
    const empty={xp:0,statExp:0,gold:0,items:[],scrolls:[]};
    if(enc?.trainingId)return scoreTrial(run,result,enc,empty);
    if(!enc || !enc.zoneId || !enc.enemies?.length || run.resolved.has(enc) || !['victory','defeat','retreat'].includes(result?.outcome)) return empty;
    run.resolved.add(enc);
    const p=run.player, pr=run.progress, s=pr.s, st=result.stats || {};
    p.hpFraction=1;p.mpFraction=1;
    if(p.jobId==='death') p.tempStatLevel=int(st.tempStatLevel,0,1e6);
    const kills=matchedKills(enc,st.kills);
    const complete=kills.length===enc.enemies.length;
    const triggers=applyTrial(run,result,enc,complete);
    run.sync();
    if(result.outcome!=='victory') return empty;
    const peaceful=enc.zoneId==='3-3' && enc.mode==='boss' && st.dragonChoice==='contract';
    if(!complete && !peaceful) return empty;
    if(complete)pr.recordThief(st.thief);
    const levelBefore=p.level;
    for(const hit of st.hits || []) {
      const cat=String(hit.category || '').toLowerCase();
      if(hit.runeChain && !hit.damage && s.rank==='runeMage')s.runeChains++;
      pr.recordSpell({skill:{id:hit.trainingBolt?'trainingBolt':'spell',element:cat==='special'?'arcane':cat},
        damage:hit.damage,chain:!!hit.chain,runeChain:!!hit.runeChain});
    }
    for(const kill of kills) {
      const tags=kill.raceTags;
      const kind=s.rank==='shadow' && tags.includes('LICH')?'lich':tags.includes('DEMON')?'demon':tags.includes('LICH')?'lich':kill.kind;
      const element=String(kill.element || '').toLowerCase();
      pr.onKill(kind,{zoneId:enc.zoneId,rank:kill.rank,raceTags:tags,cursed:kill.cursed,
        triggers:kill.isBoss?triggers:[],element:element==='special'?'arcane':element});
      if(kill.isBoss && kind!=='boss') s.bosses++;
      for(const tag of tags) if(/^[A-Z_]+$/.test(tag)) p.raceKills[tag]=(p.raceKills[tag] || 0)+1;
    }
    pr.onDamage(int(st.damageTaken,0,1e9));
    // Only a victory after the third absorption can replace the impossible Lv.151.
    if(complete && s.rank==='black' && s.absorbLevel===150 && s.absorbs>=3) s.cappedAbsorbVictory=true;
    for(let i=0;i<int(st.absorbs,0,10000);i++)pr.onAbsorb();
    for(let i=0;i<int(st.drains,0,10000);i++)pr.onDrain();
    const xp=pr.hidden?0:kills.reduce((n,k)=>n+int(k.template.exp,0,1e8),0);
    const statExp=kills.reduce((n,k)=>n+int(k.template.statExp,0,1e8),0);
    const gold=complete?int(enc.gold,0,1e8):Math.round(kills.reduce((n,k)=>n+int(k.template.exp,0,1e8),0)*.16);
    p.wins++;p.gold+=gold;
    if(!pr.hidden) {
      p.xp+=xp;
      const demonHunt=kills.length>0 && kills.every(k=>k.raceTags.includes('DEMON'));
      while(s.level<pr.maxTrainingLevel && p.xp>=cost(s.level)) {
        const step=cost(s.level);
        pr.levelTo(s.level+1,demonHunt?'마족':'사냥');
        p.xp-=step;
      }
      if(s.level>=pr.maxTrainingLevel)p.xp=Math.min(p.xp,cost(s.level)-1);
    }
    p.statXp+=statExp;
    while(s.statLevel<200 && p.statXp>=50+s.statLevel*6) {p.statXp-=50+s.statLevel*6;s.statLevel++;}
    if(s.statLevel>=200)p.statXp=0;
    const drops=globalThis.CaladorWorld.rollDrops(enc,kills,rng);
    for(const item of drops.items) if(Object.hasOwn(resources,item.id)) s[resources[item.id][0]]+=item.amount;
    p.inventory=readBag([...p.inventory,...drops.items]);
    p.scrolls=readBag([...p.scrolls,...drops.scrolls],id=>CaladorSpells.get(id));
    pr.autoAdvance();run.sync();
    log(run,enc.name+(peaceful?' 공명 의식 완료':' 승리')+(levelBefore!==p.level?' · Lv.'+p.level:''));
    if(drops.items.length || drops.scrolls.length) log(run,'전리품 · '+[...drops.items,...drops.scrolls].map(it=>it.name+' ×'+it.amount).join(', '));
    return {xp,statExp,gold,items:drops.items,scrolls:drops.scrolls};
  }
  window.CaladorCampaign={create,save,load,travel,canEnterZone,selectZone,worldEncounter,encounter,trainingOptions,trialEncounter,actions,perform,promote,resolve,useItem,useScroll,log,cost,nameOf,encounters,quests,SAVE_KEY};
})();
