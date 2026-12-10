/* Calador turn combat. The same classic script runs in Pages and in the offline package. */
(function (global) {
  'use strict';
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const round = Math.round;
  const elemental = ['FIRE', 'ICE', 'LIGHTNING', 'EARTH', 'WIND'];
  const sacred = ['paladin', 'templar', 'crusader', 'inquisitor', 'highInquisitor'];
  const mages = new Set();
  const jobs = {};
  const skill = (id, name, mult, cd, extra = {}) => ({ id, name, mult, cd, ...extra });
  const stance = (id, name, cd, turns, buffs, extra) => skill(id, name, 0, cd, { turns, buffs, ...extra });
  function job(id, name, hp, atk, def, cost, skills, ultimate, traits = {}) {
    jobs[id] = { id, name, hp, atk, def, cost, skills, ultimate: {...ultimate,id:'ultimate',ult:true}, ...traits };
  }
  const strike = skill('basic','일반 공격',1,0);
  const defend = stance('guard','방어',0,1,{damageReduction:.48},{defensive:true});
  const prayer = skill('prayer','기도',0,0,{heal:.1,power:40,charge:35});
  const focus = skill('focus','마력 호흡',0,0,{mana:.18,charge:12});
  job('adventurer','모험가',1,1,1,100,
    [skill('quick','돌려 베기',1.65,1),skill('trainingBolt','기초 마력탄',1.4,0,{category:'SPECIAL',mp:4})],
    skill('resolve','모험가의 일격',2.5,0));
  job('knight','기사',1,1.1,1.1,100,[
    skill('heavyStrike','강타',1.5,1),stance('raiseShield','방패 올리기',3,2,{damageReduction:.25,def:.15},{defensive:true,charge:25})],
    stance('oath','기사단의 결의',0,3,{atk:.2,def:.2,hp:.15}));
  job('paladin','성기사',1.2,1.15,1.25,140,[
    skill('holySlash','성광 베기',1.8,0,{holy:25,undeadBonus:.25}),skill('layHands','축복의 손길',0,0,{holy:30,heal:.18,cleanse:true})],
    stance('sanctuary','성역 선포',0,3,{def:.3,hpRegen:.05},{holy:70}));
  job('templar','템플러',1.45,1.15,1.55,190,[
    stance('wall','신성 방벽',0,2,{def:.25},{holy:35,shield:.2,defensive:true}),skill('lightCombo','빛의 연격',2.2,0,{holy:30,area:'front',debuff:{accuracy:-.15},turns:2})],
    stance('standard','성전의 깃발',0,4,{hp:.25,def:.4},{holy:80,area:'all',debuff:{atk:-.2}}));
  job('crusader','성전 기사단장',1.75,1.3,1.85,250,[
    stance('safeguard','절대 수호진',0,2,{damageReduction:.5,immune:1},{holy:45,defensive:true}),skill('heavenStrike','천상의 일격',3.2,0,{holy:40,area:'all',status:'stun',turns:1})],
    stance('immortalKnight','불멸의 성전사',0,4,{hp:.4,def:.6,holyRegen:30},{holy:100,heal:.4}));
  job('inquisitor','단죄관',1.2,1.45,1.15,190,[
    skill('brand','이단 낙인',0,0,{holy:25,debuff:{def:-.2,vulnerability:.15},turns:3}),skill('judgment','단죄의 검',2.6,0,{holy:35})],
    skill('thunderJudge','심판의 낙뢰',4.2,0,{area:'adjacent',pen:.4,holy:80}),{pen:.2,undeadBonus:.25});
  job('highInquisitor','대심문관',1.35,1.75,1.3,260,[
    skill('absolve','죄악 청산',3.8,0,{holy:40}),skill('chains','신벌의 사슬',0,0,{holy:35,status:'root',dot:1.2,turns:2})],
    skill('lastJudge','최후의 대심판',4.8,0,{holy:100,turns:4,buffs:{atk:.45,armorPen:.6},execute:.3}),{pen:.35});
  job('warlord','전쟁군주',1.3,1.25,1.1,140,[
    stance('warcry','전장의 함성',3,3,{atk:.2,spd:.15}),skill('breakthrough','돌파 강타',2,2,{area:'front'})],
    stance('frontline','무한 전선의 패기',0,3,{atk:.3,hp:.15}));
  job('dragon','드래곤 나이트',1.45,1.55,1.35,200,[
    skill('dragonLance','용창 돌격',2.6,2,{area:'line',pen:.2}),stance('scales','화염 비늘 갑주',3,3,{def:.25,reflectAtk:.8},{defensive:true})],
    stance('form','용인화',0,4,{atk:.55,dragonForm:1,transform:1}));
  job('dragonLord','용기사단장',1.65,1.85,1.5,270,[
    skill('wyvern','비룡 강하',4,3,{area:'all',status:'stun',turns:1}),stance('roar','용왕의 포효',3,2,{atk:.25},{area:'all',debuff:{atk:-.25}})],
    stance('form','진·용인화',0,4,{atk:.8,armorPen:.3,dragonForm:1,transform:1}));
  job('juggernaut','저거너트',1.75,1.3,1.7,190,[
    skill('crush','분쇄 돌진',2.2,2,{defScale:1.2}),stance('brace','중갑 버티기',3,2,{damageReduction:.3},{defensive:true})],
    stance('giant','불굴의 거인',0,4,{hp:.35,def:.5,rageStack:1}));
  job('bastion','바스티온',2.2,1.4,2.1,260,[
    stance('anchor','대지 고정',3,3,{damageReduction:.45,anchor:1},{defensive:true}),skill('fortress','요새 파쇄타',3.5,2,{defScale:1.5,hpScale:.15})],
    stance('rampart','난공불락의 성벽',0,4,{hp:.5,def:.8,immortal:1}));
  job('black','흑기사',1.2,1.3,1.1,140,[
    skill('absorb','마기 흡수',1.6,1,{drain:.15,absorb:1,charge:50}),skill('darkStrike','어둠의 일격',1.95,2,{debuffBonus:.2})],
    stance('veil','칠흑의 장막',0,3,{atk:.25,evasion:.2,follow:.4}));
  job('hell','혈기사',1.5,1.5,1.15,190,[
    skill('bloodCut','피의 베기',2.8,1,{sacrifice:.05,drain:.25}),stance('bloodPlate','혈액 갑옷',3,3,{overhealShield:.25},{defensive:true})],
    stance('feast','진홍의 만찬',0,4,{atk:.4,lifesteal:.3,wave:.9}),{drain:.15});
  job('blood','블러드 워든',1.8,1.8,1.3,260,[
    skill('bloodSpear','혈왕의 창',4.1,2,{drain:.4,hpBonus:.08}),skill('bloodRage','혈기 폭주',2.6,3,{sacrifice:.1,buffs:{atk:.35},turns:2,area:'front'})],
    stance('bloodLord','심홍의 군주',0,4,{hp:.4,atk:.6,freeBlood:1,wave:1.5,lifesteal:.3}),{drain:.25});
  job('shadow','섀도우 나이트',1.2,1.6,1.1,190,[
    skill('ambush','그림자 습격',2.7,2,{pierceShield:true,crit:.3}),skill('consume','영혼 잠식',2.1,2,{debuff:{atk:-.2,def:-.15},turns:2,absorb:1})],
    skill('clones','암영 분신난무',7,0,{hits:5,random:true,buffs:{evasion:.5},turns:1}),{crit:.2,spd:.25});
  job('phantom','팬텀 나이트',1.3,1.95,1.2,260,[
    skill('phantomEdge','망령의 일섬',4.5,2,{pen:.35}),stance('ghost','유령화',3,1,{evasion:1,nextCrit:1})],
    stance('ghostArmy','사령 군단의 밤',0,4,{atk:.55,spd:.4,follow:1}),{crit:.3,evasion:.25});
  job('death','데스나이트',1.65,1.85,1.55,300,[
    skill('rot','부패의 저주',0,2,{area:'all',dot:1,debuff:{atk:-.25,def:-.25},status:'curse',turns:3}),stance('revenant','망자 소환',3,3,{summon:1}),skill('frozenBlade','혹한의 룬검',3.6,2,{status:'freeze',turns:1,souls:2})],
    skill('harvest','사신의 영혼 수확',5.5,0,{area:'all',souls:10,buffs:{slowDecay:1},turns:2}));
  job('dullahan','듀라한',1.6,1.75,1.65,300,[
    skill('demonicSlash','마기 참격',3.4,1,{demonic:15,refund:10}),skill('dance','단두대의 춤',4.8,2,{demonic:25,area:'front',hits:3})],
    skill('scream','목 없는 기사의 절규',0,0,{demonic:50,area:'all',status:'fear',fullPower:true,turns:1,buffs:{armorPen:.5},buffTurns:3}));
  function mage(id,name,hp,atk,mp,cost,ultimate) {
    job(id,name,hp,atk,1,cost,[],ultimate,{magic:true,mp}); mages.add(id);
  }
  mage('mage','마법사',1.05,1.15,1.2,100,skill('arcWave','비전 파동',2.2,0,{area:'all',mana:.15}));
  mage('elementalist','원소술사',1.15,1.3,1.35,140,skill('elementStorm','원소 폭풍',3,0,{area:'all',debuff:{vulnerability:.2},turns:2}));
  mage('archmage','아크메이지',1.25,1.6,1.55,200,skill('blast','아케인 대폭발',5,0));
  mage('elementalMaster','엘리멘탈 마스터',1.3,1.5,1.6,190,stance('fusion','원소 융합진',0,3,{fusion:.45}));
  mage('sage','대현자',1.45,1.9,1.85,260,skill('apocalypse','진리의 대마법 · 아포칼립스',6.2,0,{area:'all',mana:.4}));
  mage('spirit','정령술사',1.2,1.35,1.35,180,stance('possess','정령왕 강림 · 빙의',0,3,{spiritMight:.65}));
  mage('arcanist','비전술사',1.15,1.3,1.45,140,skill('reflux','마력 역류',2,0,{area:'all',spentMana:true}));
  mage('runeMage','룬마법사',1.3,1.55,1.65,190,skill('resonance','룬 공명 폭발',0,0,{detonate:1.8,area:'all'}));
  mage('runeMaster','룬 마스터',1.45,1.85,1.9,260,stance('primeRune','태초의 대룬진',0,3,{autoRune:1}));
  mage('darkMage','흑마법사',1.2,1.35,1.3,140,skill('abyss','심연의 장막',1.2,0,{area:'all',status:'curse',dot:.45,mana:.15,turns:3}));
  mage('necromancer','네크로맨서',1.25,1.55,1.5,190,stance('undeadMarch','망자의 행진',0,3,{summon:1.8}));
  mage('lich','리치',1.35,1.85,1.7,260,skill('deathNova','데스 노바',5,0,{area:'all',pen:.35}));
  mage('archlich','아크리치',1.5,2.2,1.9,300,skill('soulCrush','사령 지배 · 영혼 압살',6.5,0,{area:'all',shield:.3}));
  mage('warlock','워록',1.25,1.6,1.5,190,skill('hellgate','지옥문 개방',3.5,0,{area:'all',dot:1,turns:3}));
  mage('demonContractor','악마 계약자',1.4,1.9,1.8,260,skill('demonGod','마신 강림',4.6,0,{area:'all',buffs:{atk:.4},turns:3}));

  function dampen(raw,def,pen=0) { return Math.max(1,round(raw * 100 / (100 + Math.max(0,def) * (1-clamp(pen,0,1))))); }
  function actor(template, id) {
    const maxHp=Math.max(1,round(template.maxHp || template.hp || 60));
    return {...template,id,maxHp,baseHp:maxHp,hp:maxHp,atk:template.atk || 10,def:template.def ?? 5,
      spd:template.spd || 10,marks:[],cd:{},shield:0,turns:0};
  }
  function value(unit,key) { return unit.marks.reduce((n,e)=>n+(e.values[key] || 0),0); }
  function isCursed(unit) { return !!value(unit,'curse') || unit.marks.some(e=>e.negative && e.id.includes('CURSE')); }
  function hasDebuff(unit) { return unit.marks.some(mark=>mark.negative); }
  function updateHpCap(unit) {
    const before=unit.maxHp;
    unit.maxHp=Math.max(1,round(unit.baseHp*(1+value(unit,'hp'))));
    unit.hp=clamp(unit.hp+Math.max(0,unit.maxHp-before),0,unit.maxHp);
  }
  function mark(unit,id,turns,values,negative=false) {
    unit.marks=unit.marks.filter(m=>m.id!==id);
    unit.marks.push({id,turns:Math.max(1,turns || 1),values,negative,born:unit.turns});
    updateHpCap(unit);
  }
  function removeMarks(unit,match,limit=Infinity) {
    let count=0;
    unit.marks=unit.marks.filter(m=>!match(m) || ++count>limit);
    updateHpCap(unit);
  }
  function exactArea(target) {
    if (/전체|광역|필드|영역/.test(target)) return 'all';
    if (/전열/.test(target)) return 'front';
    if (/1열|직선/.test(target)) return 'line';
    if (/인접|소수/.test(target)) return 'adjacent';
    return 'single';
  }
  function create(options={}) {
    const profile=options.player || {}, enc=options.encounter || {}, rng=options.rng || Math.random;
    const jobId=jobs[profile.jobId] ? profile.jobId : 'adventurer';
    const spec=jobs[jobId], level=clamp(Number(profile.level)||1,1,150), stat=clamp(Number(profile.statLevel)||1,1,200);
    const baseAtk=20+level*4.5+stat*3.5;
    const hero=actor({name:profile.name || spec.name,jobId,maxHp:(500+level*45+stat*30)*spec.hp,
      atk:round(baseAtk*spec.atk),def:round((10+level*3+stat*2.5)*spec.def),spd:round((20+level*.3)*(1+(spec.spd || 0)))},'hero');
    const nonMana=sacred.includes(jobId) || jobId==='dullahan';
    hero.maxMp=nonMana ? 0 : round((40+level*2+stat)*(spec.mp || 1));
    hero.mp=hero.maxMp; hero.power=jobId==='dullahan'?100:50;
    hero.ult=0; hero.phase=1; hero.noCooldownTurns=0; hero.runes=[];
    hero.temp=jobId==='death' ? Math.max(0,Number(profile.tempStatLevel)||0) : 0;
    hero.spirit=profile.spiritId || profile.activeSpiritId || profile.spirit?.element || 'fire';
    hero.spiritGrade=clamp(Number(profile.spiritGrade || profile.spirit?.grade)||1,1,5);
    hero.ultCost=jobId==='spirit' ? [180,200,225,250,250][hero.spiritGrade-1] : spec.cost;
    if(jobId==='archlich') hero.shield=round(hero.maxHp*.45);
    const templates=enc.enemies?.length ? enc.enemies : [{name:'훈련용 허수아비',kind:'training',maxHp:Math.max(60,baseAtk*2.2),atk:baseAtk*.65,spd:10}];
    const enemies=templates.map((e,i)=>actor({...e,index:i,row:e.row ?? (i<2 ? 0 : 1),kind:e.kind || 'monster'},'enemy-'+i));
    const aliases=new Map(templates.map((e,i)=>[e.id,enemies[i].id]));
    if(jobId==='dragonLord') enemies.forEach(e=>{e.def=round(e.def*.85);});
    const state={hero,enemies,round:0,phase:'BATTLE_INIT',log:[],activeId:null,outcome:null,queue:[],last:null};
    const stats={kills:[],hits:[],damageTaken:0,drains:0,absorbs:0,bossHits:0,defenses:0,lowestDefensePercent:100,tempStatLevel:hero.temp};
    const grimoire=global.CaladorSpells;
    if(grimoire)grimoire.startBattle(profile);
    const spellList=spec.magic && grimoire ? (grimoire.usable ? grimoire.usable(profile) :
      (profile.equippedSpells || []).map(id=>grimoire.get(id)).filter(Boolean)) : [];
    const lockedSpells=Object.freeze(spellList.slice(0,5).map(s=>Object.freeze({...s})));
    const animate=options.animate || (async()=>{}), notify=()=>options.update?.(state);
    let disposed=false, busy=false, lastElement='', elementCount=0, chainHistory=[], lastSpell=null;
    const shotContext=(target,extra={})=>({target,unit:target,caster:hero,hero,targets:aliveEnemies(),profile,
      turn:state.round,previousElement:lastElement,rng,value,attackValue,defense,isCursed,hasDebuff,speed,
      heal,mana,shield,charge,mark,removeMarks,addStatus,hurt,dampen,addRune,log,state,summonAction,...extra});
    function log(message) { state.log.push(message); if(state.log.length>60) state.log.shift(); }
    function charge(n) {
      if(value(hero,'transform') || hero.blockCharge) return;
      const factor=jobId==='dullahan' ? [1,1.5,2][hero.phase-1] : 1;
      hero.ult=Math.min(hero.ultCost,hero.ult+round(n*factor));
    }
    function aliveEnemies() { return enemies.filter(e=>e.hp>0); }
    function targetById(id) { return enemies.find(e=>e.id===id || e.id===aliases.get(id)); }
    function attackValue(unit) {
      let n=unit.atk;
      if(unit===hero) {
        n+=hero.temp*3.5*spec.atk;
        if(jobId==='blood') n*=1+.45*(1-hero.hp/hero.maxHp);
        if(jobId==='warlord') n*=1+Math.min(.15,.03*aliveEnemies().length);
        if(jobId==='dullahan' && hero.phase===2) n*=2.3;
      }
      return Math.max(1,n*(1+value(unit,'atk')));
    }
    function defense(unit) {return unit===hero && jobId==='dullahan' && hero.phase===2 ? 0 : Math.max(0,unit.def*(1+value(unit,'def')));}
    function gainSoul(n) { if(jobId==='death' && n>0) {hero.temp+=n;charge(12*n);} }
    function heal(unit,n) {
      if(!unit.hp) return;
      const amount=Math.max(0,round(n*(1+value(unit,'healing'))));
      if(value(unit,'healReverse')) {unit.hp=Math.max(0,unit.hp-amount);return;}
      const missing=unit.maxHp-unit.hp;
      unit.hp+=Math.min(missing,amount);
      if(amount>missing && value(unit,'overhealShield')) unit.shield=Math.min(round(unit.maxHp*value(unit,'overhealShield')),unit.shield+amount-missing);
    }
    function mana(n) {hero.mp=clamp(round(hero.mp+n),0,hero.maxMp);}
    function shield(n) {hero.shield=Math.max(hero.shield,round(hero.maxHp*n));}
    function addStatus(unit,key,turns,amount=1) {
      const cc=['stun','root','fear','freeze','silence','confuse'];
      if(cc.includes(key) && (value(unit,'immune') || unit===hero && jobId==='dullahan' && hero.phase===2)) return;
      mark(unit,key,turns,{[key]:amount},true);
    }
    function deathChecks(action) {
      for(const e of enemies) if(e.hp===0 && !e.defeated) {
        e.defeated=true;stats.kills.push({id:templates[e.index].id,kind:e.kind,element:action?.category || '',cursed:isCursed(e)});
        log(e.name+' 격파');charge(30);gainSoul(4);
        if(jobId==='highInquisitor') hero.power=Math.min(100,hero.power+35);
      }
      if(jobId==='dullahan' && hero.phase===3 && hero.head?.hp<=0) hero.hp=0;
      if(hero.hp===0 && jobId==='dullahan' && hero.phase<3) {
        hero.phase++;hero.hp=hero.maxHp;hero.marks=[];updateHpCap(hero);
        if(hero.phase===3) {
          hero.head={id:'rearHead',maxHp:round(hero.maxHp*.55),hp:round(hero.maxHp*.55)};
          hero.noCooldownTurns=6;hero.cd={};log('두 번째 부활 · 본체 무적, 후방 머리 출현');
        } else log('첫 번째 부활 · 방어 0, 행동 최우선');
      } else if(hero.hp===0 && ['necromancer','lich','archlich'].includes(jobId) && !hero.phylactery && hero.mp>0) {
        hero.phylactery=true;hero.mp=0;hero.hp=round(hero.maxHp*.35);log('영혼 성물함 · 마력을 바쳐 부활');
      }
    }
    function hurt(target,n,source,pierce=false,mods={}) {
      if(value(target,'invincible') && !mods.ignoreInvincible) return 0;
      const damage=Math.max(1,round(n*clamp(1-value(target,'damageReduction'),.05,2)*(1+value(target,'vulnerability'))));
      const absorbed=pierce?0:Math.min(target.shield,damage);
      if(absorbed) {target.shield-=absorbed;if(target===hero && jobId==='templar') charge(15);}
      const recipient=target===hero && hero.phase===3 && hero.head ? hero.head : target;
      const actual=Math.min(recipient.hp,damage-absorbed);recipient.hp-=actual;
      if(!recipient.hp && value(target,'immortal') && !mods.ignoreRevive) { recipient.hp=1;removeMarks(target,m=>m.values.immortal,1); }
      if(target===hero && source!==hero) {
        stats.damageTaken+=actual;
        if(source?.isBoss || ['boss','dragon','vampire','holyGuardian','abyssLord'].includes(source?.kind)) stats.bossHits++;
        if(sacred.includes(jobId)) hero.power=Math.min(100,hero.power+10);
        charge(value(hero,'anchor')?35:jobId==='juggernaut'?24:12);
        if(value(hero,'rageStack')) mark(hero,'giantAtk',4,{atk:Math.min(.8,(value(hero,'rageAtk')||0)+.1),rageAtk:Math.min(.8,(value(hero,'rageAtk')||0)+.1)});
        if(source?.hp>0 && !mods.ignoreReflect) {
          const reflect=actual*value(hero,'reflect')+attackValue(hero)*value(hero,'reflectAtk');
          if(reflect>0) source.hp=Math.max(0,source.hp-round(reflect));
        }
      }
      grimoire?.onDamaged?.(shotContext(target,{source,damage:actual}));
      return actual;
    }
    function targets(selected,area) {
      const live=aliveEnemies(), t=selected?.hp ? selected : live[0];
      if(!t) return [];
      if(area==='all') return live;
      if(area==='front') {const row=Math.min(...live.map(e=>e.row));return live.filter(e=>e.row===row);}
      if(area==='line') return live.filter(e=>e.index%2===t.index%2);
      if(area==='adjacent') return live.filter(e=>Math.abs(e.index-t.index)<=1);
      return [t];
    }
    function spellCommand(s) {
      const self=/자신|아군|정령소환|^소환$/.test(s.target);
      return skill(s.id,s.name,s.mult || 0,0,{category:s.category,spell:s,mp:s.mpCost,area:self?'self':exactArea(s.target),
        pen:s.armorPen || 0,hits:Math.max(1,s.hits||1),random:s.target.includes('무작위'),self,description:s.description});
    }
    function allCommands() {
      const list=[strike,defend,...spec.skills,...lockedSpells.map(spellCommand)];
      if(sacred.includes(jobId)) list.push(prayer);
      if(spec.magic) list.push(focus);
      if(['runeMage','runeMaster'].includes(jobId)) list.push(skill('rune','룬 각인',0,0,{rune:1}),skill('detonate','각인 기폭',0,0,{detonate:1.3,area:'all'}));
      if(jobId==='spirit') list.push(skill('switchSpirit','정령 교대',0,0,{switchSpirit:true}));
      const blessing=['contract','blessing','계약'].includes(profile.dragonRoute) && ['dragon','dragonLord'].includes(jobId);
      list.push(blessing ? {...spec.ultimate,name:jobId==='dragon'?'용의 축복':'진·용의 축복',turns:5,buffs:{atk:jobId==='dragon'?.35:.5,def:jobId==='dragon'?.35:.5,hp:jobId==='dragon'?.35:.5,hpRegen:.08,critDamage:.4,damageReduction:jobId==='dragon' ? 0 : .25,transform:1}} : spec.ultimate);
      return list;
    }
    function mpCost(a) {
      const affinity=jobId==='elementalist' && elemental.includes(a.category) ? .85 : 1;
      return Math.max(0,Math.ceil((a.mp || 0)*affinity*Math.max(0,1+value(hero,'manaCost'))));
    }
    function energyCost(a) {return round((a.holy || a.demonic || 0)*(hero.noCooldownTurns>0?.5:1));}
    function commands() {
      return allCommands().map(a=>{
        const cooldown=hero.noCooldownTurns ? 0 : hero.cd[a.id] || 0;
        let reason='';
        if(a.ult && hero.ult<hero.ultCost) reason='충전 '+gauge()+'%';
        else if(cooldown) reason='재사용 '+cooldown+'턴';
        else if(a.detonate && !hero.runes.length) reason='룬 필요';
        else if(mpCost(a)>hero.mp) reason='MP 부족';
        else if(energyCost(a)>hero.power) reason=(a.holy?'신성력':'마기')+' 부족';
        else if(value(hero,'silence') && (a.spell || a.ult)) reason='침묵';
        return {...a,enabled:!reason,reason,mpCost:mpCost(a),energyCost:energyCost(a)};
      });
    }
    function gauge() {return Math.min(100,Math.floor(100*hero.ult/hero.ultCost));}
    function addRune(key,count=1) {
      const cap=jobId==='runeMaster'?5:3;
      for(let i=0;i<count;i++) { if(hero.runes.length===cap) hero.runes.shift();hero.runes.push(key); }
    }
    function summonAction(key,grade,scale=1) {
      const t=aliveEnemies()[0];if(!t) return;
      const coefficient=hero.spiritPowers?.[key];
      const strength=(coefficient ?? (.62+.23*grade))*scale;
      if(key==='water') heal(hero,hero.maxHp*(coefficient ?? (.035+.025*grade))*scale);
      else if(key==='earth') shield((coefficient ?? (.04+grade*.04))*scale);
      else if(key==='wind' && grade===1) mark(hero,'spiritWind',2,{spd:coefficient ?? .12});
      else {
        const area=grade>=3?'all':grade===2?'front':'single';
        for(const e of targets(t,area)) hurt(e,dampen(attackValue(hero)*strength,defense(e)),hero);
        if(key==='dark') addStatus(t,'curse',2);
        if(key==='light') heal(hero,hero.maxHp*.04*scale);
      }
      log('계약 정령의 턴 종료 행동');
    }
    function applySpellEffect(e,target,a,totalDamage) {
      if(e.chance!=null && e.chance<1 && rng()>=e.chance) return;
      const unit=e.side==='self'?hero:target || hero;
      const amount=e.value ?? 1, turns=e.turns || 1, key=e.key || e.kind;
      const id=a.id+'-'+e.kind+'-'+key;
      switch(e.kind) {
        case 'heal': heal(hero,hero.maxHp*amount);break;
        case 'mana': mana(hero.maxMp*amount);break;
        case 'shield':
          if(!value(hero,'antiHealShield')) {
            hero.shield=Math.max(hero.shield,round((key==='mp'?hero.maxMp:hero.maxHp)*amount));
            mark(hero,'spellBarrier',turns,{timedShield:1});
          }
          break;
        case 'cleanse': removeMarks(hero,m=>m.negative,amount);break;
        case 'purge': removeMarks(unit,m=>!m.negative,amount);break;
        case 'stat': mark(unit,id,turns,{[key]:amount},unit!==hero);break;
        case 'status':
          if(e.side==='self') mark(unit,id,turns,{[key]:amount});
          else if(key==='slow') mark(unit,id,turns,{spd:-.2},true);
          else if(key==='invertHealing') addStatus(unit,'healReverse',turns);
          else addStatus(unit,key,turns,amount);
          break;
        case 'regen': mark(unit,id,turns,{[key==='mp'?'mpRegen':'hpRegen']:amount});break;
        case 'dot': mark(unit,id,turns,{dot:Math.max(1,(key==='maxHp'?unit.maxHp:attackValue(hero))*amount)},true);break;
        case 'rune':
          for(let i=0;i<amount;i++) addRune(key==='cycle'?['destruction','frost','ward'][i%3]:key);
          break;
        case 'detonate':
          if(hero.runes.length && target) {
            const count=hero.runes.length;
            for(const t of targets(target,a.area)) {
              hurt(t,dampen(attackValue(hero)*count*amount,defense(t)),hero);
              if(count>=5 && a.spell.effects.some(e=>e.key==='stunWithFiveRunes')) addStatus(t,'stun',1);
            }
            if(new Set(hero.runes).size>1) stats.hits.push({category:'SPECIAL',damage:0,runeChain:true});hero.runes=[];
          } break;
        case 'cooldown':
          if(unit!==hero) {mark(unit,id,2,{attackDelay:Math.abs(amount)},true);break;}
          for(const k of Object.keys(hero.cd)) hero.cd[k]=Math.max(0,hero.cd[k]-Math.abs(amount));
          break;
        case 'charge': if(unit===hero) charge(hero.ultCost*amount);else mark(unit,id,2,{attackDelay:1},true);break;
        case 'summon':
          if(['undead','demon','hellhound'].includes(key)) mark(hero,id,turns,{summon:amount || 1});
          else {
            if(hero.spirit!==key) hero.spiritBackup=hero.spirit;
            hero.spirit=key;hero.spiritGrade=a.spell.tier;hero.summoned=true;
            (hero.spiritPowers ||= {})[key]=amount;
          }
          break;
        case 'boost': mark(hero,'spellBoost',turns+1,{spellBoost:amount});break;
        case 'repeat': mark(hero,'spellRepeat',turns+1,{spellRepeat:amount});break;
        case 'revive': if(!hero.hp) hero.hp=round(hero.maxHp*amount);else mark(hero,id,turns,{immortal:1});break;
        case 'drain': heal(hero,totalDamage*amount);stats.drains++;break;
        case 'sacrifice': hero.hp=Math.max(1,hero.hp-round(hero.hp*amount));break;
        case 'delay': {
          mark(unit,id,turns,{spd:-Math.abs(amount)},true);
          if(state.queue.includes(unit.id)) {state.queue=state.queue.filter(id=>id!==unit.id);state.queue.push(unit.id);}
          break;
        }
        case 'trigger': grimoire?.applyTrigger?.(e,shotContext(unit,{spell:a.spell,action:a,totalDamage}));break;
      }
    }
    function spellMultiplier(a,target) {
      let bonus=1;
      if(jobId==='elementalist' && elemental.includes(a.category)) bonus+=.2;
      if((jobId==='archmage' || jobId==='sage' && profile.sageLegacy==='archmage') && elemental.includes(a.category)) {
        bonus+=.35+Math.min(4,elementCount)*.25;
      }
      if(jobId==='arcanist' && ['BUFF','SPECIAL'].includes(a.category)) bonus+=.2;
      if(jobId==='darkMage') bonus+=(a.category==='CURSE'?.2:0)+(isCursed(target)?.2:0);
      if(['warlock','demonContractor'].includes(jobId) && a.category==='CURSE') bonus+=jobId==='warlock'?.35:.6;
      return bonus*(1+value(hero,'fusion'))*(1+value(hero,'matk'))*(1+value(hero,'spellBoost'));
    }
    function resolveHero(a,target) {
      hero.blockCharge=!!a.ult; const hits=[], harmed=new Set();
      if(a.ult) hero.ult=0;
      mana(-mpCost(a));hero.power-=energyCost(a);
      if(a.cd && !hero.noCooldownTurns) hero.cd[a.id]=a.cd+1;
      if(a.defensive) stats.defenses++;
      if(a.sacrifice && !value(hero,'freeBlood')) hero.hp=Math.max(1,hero.hp-round(hero.hp*a.sacrifice));
      if(a.buffs) mark(hero,a.id,a.buffTurns || a.turns,a.buffs);
      if(a.id==='guard' && jobId==='knight') mark(hero,'guardRiposte',2,{riposte:.15});
      if(a.cleanse) removeMarks(hero,m=>m.negative);
      if(a.heal) heal(hero,hero.maxHp*a.heal);
      if(a.mana) mana(hero.maxMp*a.mana);
      if(a.power || a.refund) hero.power=Math.min(100,hero.power+(a.power || a.refund));
      if(a.fullPower) hero.power=100;
      if(a.shield) shield(a.shield);
      if(a.absorb) stats.absorbs+=a.absorb;
      if(a.rune) addRune(['fire','ice','ward'][hero.turns%3]);
      if(a.switchSpirit) {
        const pool=(profile.contracts || profile.spiritContracts || []).map?.(x=>typeof x==='string'?x:x.element || x.id) || [];
        const cycle=[...new Set([hero.spirit,...pool])];
        if(cycle.length>1) hero.spirit=cycle[(cycle.indexOf(hero.spirit)+1)%cycle.length];
        else if(hero.spiritBackup) [hero.spirit,hero.spiritBackup]=[hero.spiritBackup,hero.spirit];
      }
      if(a.category && elemental.includes(a.category)) elementCount=lastElement===a.category?elementCount+1:0;
      let mult=a.mult;
      const hadRunes=hero.runes.slice();
      if(a.detonate) {mult=hero.runes.length*a.detonate;hero.runes=[];}
      if(a.spentMana) mult+=(hero.maxMp-hero.mp)/Math.max(1,hero.maxMp)*3;
      const chainHit=a.spell?.effects.some(e=>e.kind==='hit' && ['splash','chain','chainFalloff','linkedDamage'].includes(e.key));
      const group=targets(target,chainHit?'single':a.area || (a.id==='basic' && value(hero,'dragonForm')?'all':'single'));
      const repeat=a.spell && mult>0?clamp(round(value(hero,'spellRepeat')) || 1,1,3):1;
      const numHits=Math.max(1,a.hits || 1)*repeat;
      let total=0, anyHit=false;
      for(let h=0;h<numHits;h++) {
        const current=a.random?aliveEnemies():group;
        const affected=a.random && current.length?[current[Math.floor(rng()*current.length)]]:current;
        for(const t of affected) {
          if(!t.hp || a.self) continue;
          if(mult>0) {
            const ctx=shotContext(t,{spell:a.spell,action:a});
            const mods=a.spell && grimoire?.hitMods ? grimoire.hitMods(a.spell,ctx) : {};
            const evade=clamp((t.evasion || 0)+value(t,'evasion')-value(hero,'accuracy'),0,.85);
            if(!mods.sureHit && evade>0 && rng()<evade) {hits.push({id:t.id,text:'회피'});continue;}
            if(a.spell) grimoire?.beforeHit?.(a.spell,ctx);
            const crit=!value(t,'critImmune') && rng()<clamp(.08+(mods.crit || 0)+(spec.crit || 0)+(a.crit || 0)+value(hero,'crit')+value(hero,'nextCrit'),0,1);
            let factor=mult/(a.hits || 1);
            if(a.id==='judgment' && hasDebuff(t)) factor=3.4;
            if(a.id==='absolve') factor=Math.min(5.2,3.8+t.marks.filter(m=>m.negative).length*.35);
            if(a.debuffBonus && hasDebuff(t)) factor*=1+a.debuffBonus;
            if(a.undeadBonus || spec.undeadBonus) if(['undead','lich','demon','vampire'].includes(t.kind)) factor*=1+(a.undeadBonus || 0)+(spec.undeadBonus || 0);
            if(a.spell) factor*=spellMultiplier(a,t);
            else factor*=1+value(hero,'riposte');
            const atk=attackValue(hero);
            let raw=(atk+(a.defScale || 0)*defense(hero)+(a.hpScale || 0)*hero.hp)*factor+
              (a.hpBonus || 0)*t.maxHp+atk*value(hero,'follow')/(a.hits || 1);
            raw=(raw+(mods.flat || 0))*(1+(mods.bonus || 0)+value(hero,'extraFire')+value(hero,'extraIce')+value(hero,'extraLightning'));
            if(crit) raw*=1.5+value(hero,'critDamage')+(mods.critDamage || 0);
            let damage=dampen(raw,defense(t),(mods.pen ?? a.pen ?? 0)+(spec.pen || 0)+value(hero,'armorPen'));
            const execute=mods.execute || a.execute;
            if(execute && t.hp/t.maxHp<=execute) damage=t.hp+t.shield;
            const actual=hurt(t,damage,hero,a.pierceShield || mods.ignoreShield,mods);
            if(a.spell) grimoire?.afterHit?.(a.spell,{...ctx,damage:actual,rawDamage:damage,crit});
            if(mods.lifesteal) {heal(hero,actual*mods.lifesteal);if(actual) stats.drains++;}
            hits.push({id:t.id,damage:actual,crit});total+=actual;anyHit=true;harmed.add(t);
            if(jobId==='shadow' && crit) charge(25);
            gainSoul(1);
          }
          if(h===0) {
            if(a.status) addStatus(t,a.status,a.turns);
            if(a.debuff) mark(t,a.id,a.turns,a.debuff,true);
            if(a.dot) mark(t,a.id+'Dot',a.turns,{dot:attackValue(hero)*a.dot},true);
          }
        }
      }
      if(a.spell) {
        for(const effect of a.spell.effects || []) {
          if(effect.side==='self' || a.self) applySpellEffect(effect,hero,a,total);
          else for(const t of group) applySpellEffect(effect,t,a,total);
        }
        if(mult>0) removeMarks(hero,m=>['spellBoost','spellRepeat'].includes(m.id));
        if(a.category==='BUFF' && jobId==='arcanist') mark(hero,'spellBoost',3,{spellBoost:.25});
        if(a.category==='CURSE') for(const t of group) if(t.hp && !a.self) addStatus(t,'curse',2);
        if(a.category==='SPECIAL' && ['runeMage','runeMaster'].includes(jobId) && !(a.spell.effects || []).some(e=>e.kind==='rune' || e.kind==='detonate')) addRune(a.id);
        lastSpell=a;
      }
      const drain=clamp((a.drain || 0)+(spec.drain || 0)+value(hero,'lifesteal'),0,1);
      if(total && drain) {heal(hero,total*drain);stats.drains++;if(['hell','blood'].includes(jobId)) charge(20);}
      let chain=false;
      if(elemental.includes(a.category) && anyHit) {
        if(lastElement!==a.category && lastElement && (jobId==='elementalMaster' || jobId==='sage' && profile.sageLegacy==='elementalMaster')) {
          for(const t of harmed) mark(t,'elementReaction',2,{def:-.25,vulnerability:.2},true);
        }
        lastElement=a.category;
        chainHistory.push(a.category);chainHistory=chainHistory.slice(-3);
        chain=['FIRE','ICE','LIGHTNING'].every(el=>chainHistory.includes(el));
        if(chain) {charge(12);log('화·빙·뇌 원소 연쇄');chainHistory=[];}
      }
      if(total || a.id==='trainingBolt' || hadRunes.length && a.detonate)
        stats.hits.push({category:a.category || 'PHYSICAL',damage:total,trainingBolt:a.id==='trainingBolt' && anyHit,chain,runeChain:!!a.detonate && new Set(hadRunes).size>1});
      if(total>0 && !a.spell) removeMarks(hero,m=>m.id==='guardRiposte');
      if(jobId==='warlord' && harmed.size>1) charge(harmed.size*10);
      if(jobId==='inquisitor' && anyHit && hasDebuff(target)) charge(25);
      if(a.souls) gainSoul(a.souls);
      charge(a.charge ?? (a.id==='basic' ? (anyHit?20:0) : a.id==='guard'?15:30));
      deathChecks(a);hero.blockCharge=false;
      return {source:'hero',targets:hits,action:a.name,magic:!!a.category || spec.magic,category:a.category,ultimate:!!a.ult || a.spell?.tier===5};
    }
    function resolveEnemy(enemy) {
      const heavy=(enemy.turns%3===0 && !value(enemy,'attackDelay') && !value(enemy,'silence'));
      const accuracy=clamp((spec.evasion || 0)+value(hero,'evasion')-value(enemy,'accuracy'),0,1);
      if(accuracy>0 && rng()<accuracy) {
        if(jobId==='phantom') {charge(45);mark(hero,'counter',2,{riposte:.3});}
        return {source:enemy.id,targets:[{id:'hero',text:'회피'}],action:'회피'};
      }
      const crit=!value(hero,'critImmune') && rng()<.06;
      if(heavy && enemy.kind==='boss') {
        mark(hero,'brokenArmor',2,{def:-.82},true);log('왕좌 기사의 파갑 · 2턴간 방어력 82% 감소');
      }
      const raw=attackValue(enemy)*(heavy?1.65:1)*(crit?(jobId==='juggernaut'?1.35:1.5):1);
      const amount=hurt(hero,dampen(raw,defense(hero)),enemy);
      stats.lowestDefensePercent=Math.min(stats.lowestDefensePercent,round(100*defense(hero)/Math.max(1,hero.def)));
      const target=hero.phase===3?'rearHead':'hero';
      deathChecks(null);
      return {source:enemy.id,targets:[{id:target,damage:amount,crit}],action:heavy?'힘을 실은 일격':'일반 공격'};
    }
    function startTurn(unit) {
      unit.turns++;
      grimoire?.onTurnStart?.(shotContext(unit));
      const dot=value(unit,'dot');
      if(dot) {const n=hurt(unit,dot,unit===hero?null:hero);log(unit.name+' 지속 피해 '+n);}
      if(value(unit,'hpRegen')) heal(unit,unit.maxHp*value(unit,'hpRegen'));
      if(unit===hero) {
        if(value(hero,'mpRegen')) mana(hero.maxMp*value(hero,'mpRegen'));
        hero.power=Math.min(100,hero.power+(jobId==='crusader'?15:0)+value(hero,'holyRegen')+(jobId==='dullahan'?6:0));
      }
      deathChecks(unit===hero?null:lastSpell);
    }
    function endTurn(unit) {
      if(unit===hero) {
        if(jobId==='death') {
          const decay=Math.ceil(hero.temp*.25)+2;hero.temp=Math.max(0,hero.temp-Math.ceil(decay*(value(hero,'slowDecay')?.5:1)));
          stats.tempStatLevel=hero.temp;
        }
        if(hero.noCooldownTurns>0) hero.noCooldownTurns--;
        if(jobId==='spirit' || hero.summoned) summonAction(hero.spirit,hero.spiritGrade,1+value(hero,'spiritMight')+value(hero,'spiritPower'));
        if(value(hero,'autoRune')) {for(const t of aliveEnemies()) hurt(t,dampen(attackValue(hero)*1.8,defense(t)),hero);}
        const wave=value(hero,'wave'), summoned=value(hero,'summon');
        if(wave || summoned) {
          for(const e of targets(aliveEnemies()[0],wave?'all':'single')) {
            const dealt=hurt(e,dampen(attackValue(hero)*(wave || summoned),defense(e)),hero);
            if(wave && jobId==='blood') heal(hero,dealt*.3);
          }
        }
      }
      grimoire?.onTurnEnd?.(shotContext(unit));
      for(const id of Object.keys(unit.cd)) if(--unit.cd[id]<=0) delete unit.cd[id];
      const timedBarrier=value(unit,'timedShield');
      for(const m of unit.marks) if(m.born<unit.turns) m.turns--;
      removeMarks(unit,m=>m.turns<=0);
      if(timedBarrier && !value(unit,'timedShield')) unit.shield=0;
      deathChecks(unit===hero?lastSpell:null);
    }
    function outcome() {return !hero.hp?'defeat':!aliveEnemies().length?'victory':null;}
    function setPhase(p) {state.phase=p;notify();}
    function result() {
      const won=state.outcome==='victory';
      return {outcome:state.outcome,xp:won?(enc.xp ?? 30):0,gold:won?(enc.gold ?? 8):0,stats};
    }
    function finish(out) {grimoire?.endBattle(profile);state.outcome=out;state.phase='FINISHED';state.activeId=null;notify();}
    async function resolveTurn(unit,a,target) {
      setPhase('ACTION_RESOLVE');
      const event=unit===hero?resolveHero(a,target):resolveEnemy(unit);
      state.last=event;
      const hitSum=event.targets.reduce((n,h)=>n+(h.damage || 0),0);
      log(unit.name+' · '+event.action+(hitSum?'  '+hitSum+' 피해':''));
      setPhase('ANIMATION_QUEUE');
      await animate(event,state);
      if(disposed) return;
      setPhase('TURN_END');endTurn(unit);
      const out=outcome();if(out) finish(out);
    }
    function speed(unit) {
      if(unit===hero && hero.phase===2) return 1e9;
      if(value(unit,'anchor')) return -1;
      if(value(unit,'initiative')) return 1e8;
      return unit.spd*(1+value(unit,'spd'));
    }
    async function advance() {
      while(!state.outcome && !disposed) {
        if(!state.queue.length) {
          state.round++;
          state.queue=[hero,...aliveEnemies()].sort((a,b)=>speed(b)-speed(a)).map(u=>u.id);
        }
        const id=state.queue.shift(),unit=id==='hero'?hero:targetById(id);
        if(!unit?.hp) continue;
        state.activeId=id;setPhase('TURN_START');startTurn(unit);
        const out=outcome();if(out) {finish(out);return;}
        if(!unit.hp) continue;
        if(['freeze','stun','root','fear'].some(k=>value(unit,k))) {
          log(unit.name+' 행동 불가');setPhase('TURN_END');endTurn(unit);
          const stopped=outcome();if(stopped) finish(stopped);continue;
        }
        if(unit===hero) {setPhase('INPUT_WAIT');return;}
        await resolveTurn(unit);
      }
    }
    async function start() {
      if(state.phase!=='BATTLE_INIT' || busy || disposed) return false;
      busy=true;try {await advance();}finally {busy=false;notify();}return true;
    }
    async function act(id,targetId) {
      if(state.phase!=='INPUT_WAIT' || busy || disposed) return false;
      const a=commands().find(cmd=>cmd.id===id);
      if(!a?.enabled) return false;
      const target=targetId==null?aliveEnemies()[0]:targetById(targetId);
      if(!target?.hp) return false;
      busy=true;try {await resolveTurn(hero,a,target);await advance();}finally {busy=false;notify();}return true;
    }
    function retreat() {
      if(disposed || busy || state.phase!=='INPUT_WAIT') return false;
      finish('retreat');return true;
    }
    hero.hp=clamp(round(hero.maxHp*(profile.hpFraction ?? 1)),1,hero.maxHp);
    hero.mp=clamp(round(hero.maxMp*(profile.mpFraction ?? 1)),0,hero.maxMp);
    return {state,stats,start,act,retreat,commands,gauge,result,dispose(){disposed=true;grimoire?.endBattle(profile);},get busy(){return busy;}};
  }
  global.CaladorCombat={jobs,create,dampen};
})(globalThis);
