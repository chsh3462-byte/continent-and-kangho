'use strict';
(() => {
  const { CharacterProgression, SITES, RANKS, mageJobsData, SPIRIT_GRADES } = CaladorAdvancement;
  const SAVE_KEY = 'calador.turn.campaign.v1';
  const encounters = {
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
    academy:'입문 의뢰를 받고 연습 마력탄을 3회 적중한 뒤 보고하세요.',
    barracks:'토벌 의뢰를 받고 몬스터 3마리를 처치한 뒤 기사로 전직하세요.',
    altar:'화염·빙결·번개로 각각 적중한 뒤 원소 공명 시험을 보고하세요.',
    forest:'정령핵으로 계약을 맺고, 정령계 시련을 통해 등급을 높이세요.',
    tower:'마력 회로 조율과 고대 룬 석판 해독을 진행하세요.',
    archive:'마족에게서 금서 조각을 모아 금기 마도서를 해독하세요.',
    graveyard:'망자의 영혼 파편을 모아 네크로맨서 의식을 치르세요.',
    abyss:'악마와 계약하거나 심연의 군주 시련에 도전하세요.',
    shrine:'생명의 성물과 영혼 성물함을 다루는 거점입니다.',
    throne:'아크리치의 제안과 리치 전용 각성 의식이 기다립니다.',
    holy:'성국에 입문하고 마족을 토벌해 신성 계보를 진행하세요.',
    battlefield:'전장의 시련을 통해 용과 계약하거나 직접 토벌하세요.',
    hideout:'마기 흡수와 뱀파이어 로드의 맹세를 진행하세요.'
  };
  const bosses = new Set(['boss','dragon','holyGuardian','elementGuardian','abyssLord','spiritGuardian','vampire']);
  const int=(v,lo,hi,fallback=lo)=> Number.isFinite(v) ? Math.min(hi,Math.max(lo,Math.floor(v))) : fallback;
  const cost = level => 40 + 8 * level;
  const nameOf = id => RANKS[id]?.name || mageJobsData[id]?.name || '모험가';
  function create(saved) {
    const raw = saved?.version===1 ? saved : {};
    const level=int(raw.level,1,150);
    const progress=new CharacterProgression('adventurer',raw.progress,level);
    const player={
      version:1, name:'모험가', level, xp:int(raw.xp,0,2000), statXp:int(raw.statXp,0,1e7),
      gold:int(raw.gold,0,1e9), wins:int(raw.wins,0,1e8), site:Object.hasOwn(SITES,raw.site)?raw.site:'academy',
      learnedSpells:Array.isArray(raw.learnedSpells)?raw.learnedSpells.filter(id=>CaladorSpells.get(id)):[],
      equippedSpells:Array.isArray(raw.equippedSpells)?raw.equippedSpells.slice(0,5):[],
      spiritGrant:typeof raw.spiritGrant==='string'?raw.spiritGrant:'',
      tempStatLevel:int(raw.tempStatLevel,0,1e6),
      visited:Array.isArray(raw.visited)?[...new Set(raw.visited.filter(id=>Object.hasOwn(SITES,id)))]:['academy'],
      journal:Array.isArray(raw.journal)?raw.journal.filter(v=>typeof v==='string').slice(-12):[],
      hpFraction:raw.hpFraction===0.8?0.8:1, mpFraction:raw.mpFraction===0.8?0.8:1
    };
    const sync=()=>{
      const s=progress.s;
      Object.assign(player,{level:s.level,statLevel:s.statLevel,jobId:s.rank,levelLocked:progress.hidden,
        spiritGrade:s.spiritRank,spiritId:s.spiritType,contracts:s.contracts,spiritContracts:s.contracts,dragonRoute:s.dragon==='용의 축복'?'contract':'slay',sageLegacy:s.sageLegacy});
      if(player.jobId==='spirit')CaladorSpells.grantContract(player);
    };
    sync();
    return {player,progress,sync};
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
  function encounter(run) {
    const p=run.player, [name,kind]=encounters[p.site], tough=bosses.has(kind);
    const atk=20+p.level*4.5+p.statLevel*3.5;
    const enemy={id:kind,name,kind,isBoss:tough, maxHp:Math.round(atk*(tough?7.2:3.7)),atk:Math.round(atk*(tough?1.7:0.96)),def:Math.floor(5+p.level*0.62),spd:tough?15:8};
    const enemies=[enemy];
    if(p.level>=30 && ['archive','holy','battlefield','hideout'].includes(p.site)){
      const kind=p.site==='holy'||p.site==='archive'?'demon':'wolf';
      enemies.push({id:'escort',name:kind==='demon'?'마족 정찰병':'검은 늑대',kind,row:1,maxHp:Math.round(enemy.maxHp*.4),atk:Math.round(atk*.55),def:2,spd:9});
    }
    return {name,enemies,siteId:p.site,xp:Math.ceil(cost(p.level)*(p.level<4?1.4:tough?1.15:.87)),gold:tough?24:12};
  }
  function actions(run) {
    const p=run.player, pr=run.progress,s=pr.s, site=p.site;
    const list=pr.questOptions().filter(a=>a.site===site);
    const add=(id,label,ready=true)=>list.push({id,label,ready,site});
    if(s.rank==='warlord'&&site==='battlefield'&&!s.dragon) add('용의 축복','비룡과 계약 · 용의 축복');
    if(s.rank==='black'&&site==='hideout'&&!s.oath) add('충성 맹세','뱀파이어 로드에게 충성 맹세',s.vampireKills>0);
    if(pr.job==='knight'&&!pr.hidden&&site==='throne'&&!s.offer) {add('수락','아크리치의 제안 수락');add('거부','아크리치의 제안 거부');}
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
  function resolve(run,result,originalEncounter) {
    const p=run.player,pr=run.progress,s=pr.s, stats=result.stats||{};
    p.hpFraction=1;p.mpFraction=1;
    if(p.jobId==='death')p.tempStatLevel=int(stats.tempStatLevel,0,1e6);
    if(result.outcome!=='victory')return {xp:0,gold:0};
    const before=p.level;
    for(const hit of stats.hits||[]) {
      const cat=String(hit.category||'').toLowerCase();
      if(hit.runeChain && !hit.damage && s.rank==='runeMage')s.runeChains++;
      pr.recordSpell({skill:{id:hit.trainingBolt?'trainingBolt':'spell',element:cat==='special'?'arcane':cat},
        damage:hit.damage,chain:!!hit.chain,runeChain:!!hit.runeChain});
    }
    const kills=stats.kills||[];
    for(const kill of kills) {
      const element=String(kill.element||'').toLowerCase();
      pr.onKill(kill.kind,{zone:p.site,cursed:kill.cursed,element:element==='special'?'arcane':element});
    }
    pr.onDamage(Number(stats.damageTaken)||0);
    for(let i=0;i<(stats.absorbs||0);i++)pr.onAbsorb();
    for(let i=0;i<(stats.drains||0);i++)pr.onDrain();
    if (s.rank==='juggernaut' && !stats.defenses && stats.bossHits>=5) s.survived=Math.max(s.survived,stats.bossHits);
    if (s.offer==='거부' && Number.isFinite(stats.lowestDefensePercent)) s.defense=Math.min(s.defense,stats.lowestDefensePercent);
    const xp=originalEncounter.xp, gold=originalEncounter.gold;
    p.wins++;p.gold+=gold;
    if(!pr.hidden) {
      p.xp+=xp;
      while(s.level<pr.maxTrainingLevel && p.xp>=cost(s.level)) {
        const step=cost(s.level);
        pr.levelTo(s.level+1,kills.length>0&&kills.every(k=>k.kind==='demon')?'마족':'사냥');
        p.xp-=step;
      }
      if(s.level>=pr.maxTrainingLevel)p.xp=Math.min(p.xp,cost(s.level)-1);
    }
    p.statXp+=xp;
    while(s.statLevel<200 && p.statXp>=50+s.statLevel*6){p.statXp-=50+s.statLevel*6;s.statLevel++;}
    if(s.statLevel>=200)p.statXp=0;
    pr.autoAdvance();run.sync();
    log(run,originalEncounter.name+' 격파'+(before!==p.level?' · Lv.'+p.level:''));
    if(pr.job==='mage' && originalEncounter.enemies.some(e=>e.isBoss)){
      const unknown=CaladorSpells.all.filter(spell=>!p.learnedSpells.includes(spell.id) && !CaladorSpells.learnReason(p,spell));
      if(unknown.length){const scroll=unknown[p.wins%unknown.length];CaladorSpells.learn(p,scroll.id);log(run,'전리품 마도서 · '+scroll.name);}
    }
    return {xp,gold};
  }
  window.CaladorCampaign={create,save,load,travel,encounter,actions,perform,promote,resolve,log,cost,nameOf,encounters,quests,SAVE_KEY};
})();
