(function(global) {
  'use strict';
  const W=480,H=240;
  const elements={FIRE:'#ff9e63',ICE:'#b4f1ff',LIGHTNING:'#ffe88b',EARTH:'#c3a77c',WIND:'#a2edcc',SPECIAL:'#a6bbff',CURSE:'#de9fe9',BUFF:'#b4e7ad',SPIRIT:'#a0e6cb'};
  const outcomeNames={victory:'전투 승리',defeat:'전투 패배',retreat:'거점으로 철수'};
  function el(tag,className,text) {
    const n=document.createElement(tag);
    if(className) n.className=className;
    if(text!=null) n.textContent=text;
    return n;
  }
  function button(text,cl) {const n=el('button',cl,text);n.type='button';return n;}
  function meter(label,now,max,kind) {
    const wrap=el('div','bt-meter '+kind);
    const head=el('div','bt-meterlabel');
    head.append(el('span','',label),el('b','',now+' / '+max));
    const track=el('div','bt-track'), fill=el('i');
    fill.style.width=(max?Math.min(100,100*now/max):0)+'%';track.append(fill);
    wrap.append(head,track);return wrap;
  }
  function targetSprite(enemy) {
    const tags=enemy.raceTags || [], name=enemy.name || '';
    if(name.includes('슬라임')) return 'slime';
    if(name.includes('늑대') || name.includes('들개') || name.includes('사냥개')) return 'wolf';
    if(name.includes('허수아비') || name.includes('목각')) return 'training';
    if(name.includes('거미')) return 'spider';
    if(tags.includes('DRAGON')) return 'wyrm';
    if(tags.includes('CONSTRUCT')) return 'construct';
    if(tags.includes('ELEMENTAL')) return 'elemental';
    if(tags.includes('SPIRIT')) return 'wisp';
    if(tags.includes('DEMON')) return 'horned';
    if(tags.includes('LICH')) return 'lich';
    if(tags.includes('UNDEAD')) return 'death';
    if(tags.includes('BEAST')) return 'boar';
    if(tags.length) return enemy.rank==='boss'?'phantom':'warlord';
    const kind=enemy.kind;
    return {wolf:'wolf',dragon:'wyrm',training:'training',lich:'lich',demon:'horned',vampire:'hell',golem:'construct',boss:'death',
      elementGuardian:'elementalMaster',abyssLord:'demonContractor',holyGuardian:'crusader',spiritGuardian:'spirit'}[kind] || 'boar';
  }
  const forms={
    wyrm:['...................3','.................344','.....3.....3...33442','....343...343.344422','...34443..342344422.','...34442234442222...','.3344222424222......','3445144444222243....','.33444444442224333..','...32244222222442223','.....2223322222333..','......34.22.34......','.....33.....33......'],
    construct:['.....2222222......','....233333342.....','....241111142.....','....224534242.....','.222233333222222..','23442244444334422.','23442343534334432.','.222223353342222..','..22.23333332.22..','.2332234424422332.','..22..222222..22..','......344344......','.....34423442.....','....22222.2222....'],
    elemental:['........4........','......34..34.....','.....344.434.....','.....34434443....','...34444444443...','..343445254443...','..344444444343...','...34443333443...','....343344343....','.....2333323.....','......3243.......','.......23........'],
    wisp:['......4.....4....','.....34....34....','......34..43.....','...3..34443..3...','..3443444443443..','...34445154443...','....344444443....','.....2333332.....','......23432......','.......343.......','........3........'],
    horned:['...4........4....','...43......34....','...3442332443....','....24444442.....','.....345543......','.....234432......','....34433443.....','..233344443332...','.23432333323432..','..22.233332.22...','.....234432......','.....234432......','.....23..32......','....333..333.....'],
    spider:['...................','..3..3......3..3...','..23..3....3..32...','...23.233332.32....','....2234444322.....','..33334444443333...','.32..23455432..23..','..3..23322332..3...','....32.2222.23.....','...32........23....','..22..........22...'],
  };
  const elementColors={FIRE:['#9d463e','#e27851','#ffe09b'],ICE:['#52768e','#96c7d6','#e6ffff'],
    WIND:['#527d77','#8fb19b','#e1f4bc'],EARTH:['#846749','#b09a65','#e5ce86'],LIGHTNING:['#766477','#b392a2','#ffe7a1'],
    CURSE:['#724461','#ae7498','#f6c4d9'],DARK:['#614c77','#a081b0','#e7d2e7'],LIGHT:['#a38a56','#d7bd7b','#fff1bf']};
  const ranked={normal:'일반',elite:'정예',guardian:'수호자',boss:'보스'};
  const imageCache=new Map();
  function loadArt(url) {
    if(!imageCache.has(url)) imageCache.set(url,new Promise(resolve=>{
      const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=url;
    }));
    return imageCache.get(url);
  }
  const labels={PHYSICAL:'물리',FIRE:'화염',ICE:'빙결',EARTH:'대지',WIND:'바람',LIGHTNING:'번개',LIGHT:'빛',DARK:'암흑',CURSE:'저주',SPECIAL:'비전',ARCANE:'비전',NEUTRAL:'무속성',WATER:'물',SPIRIT:'정령'};
  function fieldMonster(c,kind,unit,x,y,pose) {
    const shape=forms[kind];if(!shape)return false;
    const hues=elementColors[unit.element] || (kind==='horned'?elementColors.DARK:kind==='construct'?elementColors.EARTH:['#66776c','#96a684','#e3e7af']);
    const palette=[null,'#202932','#344044',...hues];
    const scale=unit.isBoss?3:2;
    c.fillStyle='#172d3588';c.fillRect(x-shape[0].length,y,shape[0].length*2,3);
    const left=Math.round(x-shape[0].length*scale/2);
    for(let j=0;j<shape.length;j++) for(let k=0;k<shape[j].length;k++){
      const ch=Number(shape[j][k]);if(!ch)continue;
      c.fillStyle=palette[ch];c.fillRect(left+k*scale,y-(shape.length-j)*scale-(pose==='attack'?2:0),scale,scale);
    }
    return true;
  }
  function dummy(c,x,y) {
    const rect=(color,a,b,w,h)=>{c.fillStyle=color;c.fillRect(x+a,y+b,w,h);};
    rect('#263334',-10,-2,22,3);rect('#514537',-2,-35,5,35);rect('#8e6d49',0,-32,2,30);
    rect('#554535',-13,-24,27,4);rect('#aa8156',-12,-24,25,2);
    rect('#534536',-9,-29,18,16);rect('#ae915e',-7,-28,14,13);rect('#caaa73',-7,-28,12,4);
    rect('#60574b',-8,-24,16,4);rect('#a0ad9d',-5,-23,7,2);
    rect('#4a3c35',-6,-40,12,11);rect('#b09468',-5,-39,10,9);rect('#d4b875',-6,-39,10,3);
    rect('#5b4d3f',-3,-35,2,2);rect('#5b4d3f',2,-35,2,2);
    rect('#7b5a49',-8,-30,15,3);rect('#a36956',-5,-29,3,7);rect('#e5ba73',0,-26,2,2);
  }
  const TWO_PI=Math.PI*2;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const ease=t=>t*t*(3-2*t);
  const spiritIds={fire:'z4-1-n3',water:'z4-1-n4',wind:'z4-1-n5',earth:'z4-1-n6',light:'z4-4-n1',dark:'z4-4-n2',primal:'z4-1-e1'};
  const bossRig={
    bleed:'beast',counterStance:'soldier',rotatingShield:'float',venomWeb:'spider',earthArmor:'heavy',
    darkBash:'heavy',reverseHeal:'caster',fireDarkCleave:'heavy',demonJudgment:'wing',tripleFlame:'beast',tripleDark:'soldier',
    warCry:'soldier',rapidStrike:'soldier',dragonPact:'dragon',colossusFive:'heavy',dragonKing:'dragon',
    spiritBloom:'heavy',flameGuardian:'float',frostGuardian:'caster',tempestGuardian:'float',earthGuardian:'beast',
    lightKing:'wing',darkKing:'wing',twilightKing:'float',arcaneReflect:'heavy',runeTriad:'heavy',akashicTrial:'float',
    stellarSeal:'caster',darkOath:'caster',vampiricOath:'caster',undeadLegion:'caster',abyssTrial:'heavy',
    undeadMarch:'heavy',phylactery:'float',archlichGauge:'float',holySeal:'soldier',timeWarp:'float',
    primalElements:'float',infernalCurse:'wing',chaosPhases:'float'
  };
  function motionKind(unit) {
    if(bossRig[unit.patternId]) return bossRig[unit.patternId];
    const name=unit.name || '';
    if(/슬라임|잉크 정령/.test(name)) return 'slime';
    if(/거미/.test(name)) return 'spider';
    if(/와이번|비룡|드래곤|수호룡|뇌전룡/.test(name)) return 'dragon';
    if(/박쥐|천둥새|가고일|픽시|날개|천사|세라핌/.test(name)) return 'wing';
    if(/들개|늑대|사냥개|토끼|두더지|드레이크|샐러맨더|키메라|혈마|포식자/.test(name)) return 'beast';
    if(/철갑|갑주|방패|골렘|거인|거신|인형|석상|전차|트렌트|타이탄|중장|중보병/.test(name)) return 'heavy';
    if(/정령|마도서|봉인서|망령|구체|왜곡체|밴시|리치|성좌 지도|수호성좌/.test(name)) return 'float';
    if(/사제|술사|학자|수도|서기|마도사|전도사|치유사|기록자|현혹|진$/.test(name)) return 'caster';
    return 'soldier';
  }
  function seedPhase(id) {
    let seed=0;
    for(const ch of String(id)) seed=(seed*31+ch.charCodeAt(0))>>>0;
    return (seed%997)/997;
  }
  // Strips move around the central torso: extremities can flap, stride or sway
  // independently without splitting transparent sprites into rectangular cutouts.
  function paintBody(ctx,sprite,rig,width,height,wave,load,strike,recoil,still) {
    const {width:sw,height:sh}=sprite;
    const sizeX=Math.max(1,Math.round(width)), sizeY=Math.max(1,Math.round(height));
    if(still) {ctx.drawImage(sprite,-Math.floor(sizeX/2),-sizeY,sizeX,sizeY);return;}
    const fly=rig==='wing' || rig==='dragon';
    const pliable=rig==='slime' || rig==='float';
    const flex=rig==='heavy'?.02:pliable?.135:.062;
    const stretch=clamp(1+flex*(-load+strike*.6-recoil*.65+wave*(pliable?.25:.10)),.79,1.18);
    const drawnW=Math.max(1,Math.round(sizeX*(1+(1-stretch)*(pliable?.7:.25))));
    const drawnH=Math.max(1,Math.round(sizeY*stretch));
    ctx.save();
    const bend=(rig==='heavy'?.044:.09)*(strike-load*.72-recoil);
    ctx.transform(1,0,bend,1,0,0);
    const left=-Math.floor(drawnW/2),strips=12;
    for(let i=0;i<strips;i++) {
      const start=Math.round(i*sw/strips),end=Math.round((i+1)*sw/strips);
      const x=Math.round(i*drawnW/strips),right=Math.round((i+1)*drawnW/strips);
      if(end===start || right===x) continue;
      const t=(i+.5)/strips*2-1, edge=Math.abs(t)**1.5;
      let pull=0,lift=0;
      if(fly) {
        lift=(-wave*(rig==='dragon'?.045:.075)-load*.07+strike*.065)*edge;
        pull=wave*.045*edge;
      } else if(rig==='beast' || rig==='spider') {
        const legs=rig==='spider'?Math.sin(t*8+wave*1.5)*edge:Math.max(0,-t);
        lift=(wave*.019-load*.05+strike*.075)*legs;
        pull=(strike*.045-load*.025)*legs;
      } else if(pliable) {
        lift=wave*t*.026;
        pull=wave*edge*.034;
      } else {
        // Weapon/arm to the left and cape to the right of the planted figure.
        const arm=Math.max(0,-t)**1.3;
        lift=arm*(load*.065-strike*.10+wave*.013);
        pull=arm*(load*.06-strike*.07)+edge*wave*(rig==='caster'?.034:.009);
      }
      const dh=Math.max(1,Math.round(drawnH*(1+pull)));
      ctx.drawImage(sprite,start,0,end-start,sh,left+x,-dh+Math.round(drawnH*lift),right-x,dh);
    }
    ctx.restore();
  }

  function mount(root,options={}) {
    if(!root) throw new Error('전투 화면을 열 위치가 필요합니다.');
    const wrap=el('div','bt-wrap');
    const header=el('div','bt-heading'), title=el('div');
    title.append(el('p','bt-kicker','전투 기록'),el('h1','',options.encounter?.name || '훈련 전투'));
    const exit=button('전투에서 철수','bt-leave');header.append(title,exit);
    const layout=el('div','bt-grid'), left=el('div','bt-left'), board=el('div','bt-stage');
    const canvas=el('canvas');canvas.width=W;canvas.height=H;canvas.setAttribute('aria-label','아군과 적군이 대치한 전투 필드');
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    const roundTag=el('span','bt-round'),selectedTag=el('span','bt-outcome');
    const fxText=el('span','bt-fxtext');fxText.setAttribute('aria-hidden','true');
    board.append(canvas,roundTag,selectedTag,fxText);
    const targetsBox=el('div','bt-targets');
    const commandHead=el('div','bt-commandhead');const turnText=el('h2','', '행동 선택');
    const commandNote=el('span','bt-sub');commandHead.append(turnText,commandNote);
    const buttons=el('div','bt-commands'), help=el('p','bt-help');
    help.setAttribute('aria-live','polite');
    left.append(board,targetsBox,commandHead,buttons,help);
    const right=el('aside','bt-aside'), actorPanel=el('section','bt-panel'), logPanel=el('section','bt-panel');
    const logTitle=el('h2','','전투 일지'), logList=el('ol','bt-log');
    logList.setAttribute('aria-label','최근 전투 기록');logPanel.append(logTitle,logList);
    right.append(actorPanel,logPanel); layout.append(left,right);wrap.append(header,layout);root.replaceChildren(wrap);
    const landscape=document.createElement('canvas');landscape.width=W;landscape.height=H;
    const bg=landscape.getContext('2d');
    if(global.CaladorField?.paintLandscape) global.CaladorField.paintLandscape(bg,options.encounter?.siteId || options.player?.site || 'academy');
    else {bg.fillStyle='#485865';bg.fillRect(0,0,W,H);bg.fillStyle='#70705e';bg.fillRect(0,136,W,104);}
    function shade(generated=false) {
      const overlay=bg.createLinearGradient(0,65,0,H);overlay.addColorStop(0,generated?'rgba(13,21,29,.04)':'rgba(13,21,29,.08)');
      overlay.addColorStop(1,generated?'rgba(15,22,27,.16)':'rgba(15,22,27,.38)');
      bg.fillStyle=overlay;bg.fillRect(0,0,W,H);
    }
    shade();
    let battle,frameId=0,disposed=false,finished=false,selected='enemy-0',anim=null;
    let clock=0,lastTime=null,lastPaint=-Infinity,visualPhase=1,wasPhylactery=false;
    const motionQuery=global.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reduced=()=>Boolean(motionQuery?.matches);
    const art=new Map(), requested=new Set(), rigs=new WeakMap();
    const zone=options.encounter?.zoneId;
    if(typeof zone==='string' && /^\d+-\d+$/.test(zone)) loadArt('game/art/zones/'+zone+'.webp').then(img=>{
      if(!img || disposed)return;
      const scale=Math.max(W/img.width,H/img.height),rw=Math.round(W/scale),rh=Math.round(H/scale);
      bg.imageSmoothingEnabled=false;bg.drawImage(img,Math.floor((img.width-rw)/2),Math.floor((img.height-rh)/2),rw,rh,0,0,W,H);
      shade(true);scene();
    });
    async function ensureArt(id,boss=false) {
      if(!id || requested.has(id))return;
      requested.add(id);
      let sprite;
      if(boss) sprite=await loadArt('game/art/bosses/'+encodeURIComponent(id)+'.webp');
      else if(global.CaladorBestiary?.has(id) && await global.CaladorBestiary.ready(id)) {
        const [, , , sw,sh]=global.CaladorBestiary.frames[id];
        sprite=document.createElement('canvas');sprite.width=sw;sprite.height=sh;
        global.CaladorBestiary.draw(sprite.getContext('2d'),id,Math.round(sw/2),sh,{width:sw,height:sh});
      }
      if(sprite && !disposed) {art.set(id,sprite);scene();}
    }
    for(const unit of options.encounter?.enemies || []) ensureArt(unit.monsterId,unit.isBoss || unit.rank==='boss');
    function position(id) {
      if(id==='hero') return {x:135,y:190};
      if(id==='rearHead') return {x:93,y:163};
      if(id==='companion') return {x:103,y:196};
      const all=battle?.state.enemies || [],unit=all.find(e=>e.id===id);
      if(all.length<=1 || !unit)return {x:325,y:181};
      const lane=all.filter(e=>e.row===unit.row), slot=lane.indexOf(unit);
      const side=lane.length===1?0:slot/(lane.length-1)-.5;
      const span=Math.min(75,Math.max(0,(lane.length-1)*35));
      return {x:Math.round((unit.row?382:291)+side*span*.81),
        y:Math.round((unit.row?152:189)+side*span)};
    }
    function marker(x,y,color) {
      c.fillStyle=color;for(const [dx,dy,w,h] of [[-11,0,5,1],[-8,2,16,1],[7,0,5,1],[-13,-2,2,1],[12,-2,2,1]]) c.fillRect(x+dx,y+dy,w,h);
    }
    function snapshot(unit) {
      let config=rigs.get(unit);
      if(!config) {
        const rig=motionKind(unit), seed=seedPhase((unit.monsterId || unit.name)+'/'+unit.id);
        const period={slime:1040,beast:1320,spider:990,wing:880,dragon:1760,float:1900,heavy:2240,caster:1780,soldier:1580}[rig];
        config={rig,seed,period:period*(.89+seed*.22)};rigs.set(unit,config);
      }
      return config;
    }
    function depth(y){return clamp(.83+(y-140)*.0045,.77,1.24);}
    function companion(hero) {
      if(hero.summoned || hero.jobId==='spirit') {
        const monsterId=spiritIds[hero.spirit] || spiritIds.fire;
        return {id:'companion',monsterId,rig:'float',name:'계약 정령'};
      }
      const summon=hero.marks.find(m=>m.values.summon);
      if(!summon)return null;
      const hound=summon.id.includes('hellhound');
      return {id:'companion',monsterId:hound?'z2-2-n3':'z6-3-n1',rig:hound?'beast':'soldier',name:'소환수'};
    }
    function model(unit,s,event,stage,p) {
      const hero=unit===s.hero,head=unit.id==='rearHead',ally=unit.id==='companion',player=hero||head;
      let {x,y}=position(unit.id);
      const {rig:detected,seed,period}=player || ally?{rig:'soldier',seed:.21,period:1600}:snapshot(unit);
      const rig=unit.rig || detected;
      const wave=reduced()?0:Math.sin(TWO_PI*(clock/period+seed));
      const dir=player||ally ? 1 : -1;
      const source=event?.source===unit.id, contact=event?.targets.find(t=>t.id===unit.id);
      const hit=contact && stage==='hit', recovery=contact && stage==='return';
      const missed=!!contact?.text;
      const recoil=reduced() || missed ? 0 : hit?Math.sin(Math.min(1,p*2.2)*Math.PI*.5):recovery?(1-ease(p)):0;
      const dodge=reduced() || !missed?0:hit?Math.sin(p*Math.PI):0;
      const load=source && !reduced()?(stage==='prepare'?ease(p):stage==='travel'?1-ease(Math.min(1,p*2)):0):0;
      const strike=source && !reduced()?(stage==='travel'?ease(p):stage==='hit'?1:stage==='return'?1-ease(p):0):0;
      const target=event?.targets[0];
      // Self-casts, guard, misses and supportive commands use their actual stage anchors.
      // A physical source moves in both projected axes, so painter order follows contact.
      if(source && !reduced() && target && !event.magic) {
        const dest=position(target.id);
        const distance=dest.x-x;
        x+=(distance-Math.sign(distance)*Math.min(Math.abs(distance),unit.isBoss?50:31))*strike-dir*4*load;
        y+=(dest.y-y)*strike*.94;
      }
      x-=dir*(recoil*6+dodge*9);
      const monsterId=unit.monsterId || (unit.conjured?'z6-3-n1':null);
      const solo=s.enemies.filter(e=>!e.withdrawn).length===1;
      // Use the opaque body height, not the transparent margins around the character atlas.
      const robe=hero && (s.hero.jobId==='adventurer' || global.CaladorCombat.jobs[s.hero.jobId]?.magic);
      const actorScale=depth(y)*(robe?1.52:hero?1.22:head?1.28:1);
      const base=hero?(robe?30:43):head?27:ally?31:unit.isBoss?(solo?90:72):unit.isGuardian||unit.rank==='elite'?55:46;
      const size=Math.round(base*actorScale);
      const floats=rig==='float'||rig==='wing',bound=rig==='beast'||rig==='spider'||rig==='slime'||rig==='dragon';
      let lift=floats?size*(.07+(wave+1)*.028):0;
      if(bound && source && !event.magic && stage==='travel' && !reduced()) lift+=Math.sin(p*Math.PI)*size*(rig==='dragon'?.18:rig==='heavy'?.05:.12);
      if(rig==='slime' && !reduced())lift+=Math.max(0,wave-.5)*size*.08;
      if(head)lift=3+wave;
      return {id:unit.id,unit,hero,head,ally,player,source,rig,monsterId,size,wave,load,strike,recoil,
        flash:!!hit && !missed,spawnFade:!unit.hp && !ally && !head?stage==='return'?1-p:1:1,
        x:Math.round(x),y:Math.round(y),lift:Math.round(lift),scale:actorScale};
    }
    function drawShadow(m) {
      const airborne=clamp(m.lift/Math.max(1,m.size*.35),0,1);
      const w=Math.max(3,Math.round(m.size*(m.rig==='beast'||m.rig==='spider'?.31:.22)*(1-airborne*.28)));
      c.fillStyle='rgba(17,24,33,'+(.36-airborne*.14)+')';
      c.beginPath();c.ellipse(m.x,m.y+1,w,Math.max(2,Math.round(w*.21)),0,0,TWO_PI);c.fill();
      if(!airborne) {c.fillStyle='#222c3b40';c.fillRect(m.x-Math.round(w*.48),m.y,Math.max(2,Math.round(w*.96)),2);}
    }
    function frameFor(stage,p) {
      if(stage==='prepare')return p*.24;
      if(stage==='travel')return .24+p*.35;
      if(stage==='hit')return .59;
      if(stage==='return')return .60+p*.40;
      return reduced()?0:(clock%1550)/1550;
    }
    function drawUnit(m,s,event,stage,p) {
      c.save();
      c.globalAlpha=m.spawnFade;
      const {unit}=m;
      const job=m.player?s.hero.jobId:targetSprite(unit);
      const pose= m.player && anim?.revive && (stage==='return'||stage==='hit')?'revive':
        m.flash || m.recoil?'hurt':m.source?(event.ultimate?'ultimate':event.magic?'skill':'attack'):'idle';
      const opts={scale:1,shadow:false,facing:m.player || m.ally?'right':'left',pose,magic:!!event?.magic,actionName:m.source?event?.action:undefined,
        phase:m.player?s.hero.phase:1,stage:pose==='idle'?'idle':stage,stageProgress:pose==='idle'?0:p,timeMs:clock,reducedMotion:reduced(),
        frame:pose==='idle'?frameFor('idle',0):pose==='revive'?(stage==='hit'?p*.36:.36+p*.64):pose==='hurt'?(stage==='hit'?p*.5:.5+p*.5):frameFor(stage,p),
        spiritGrade:0,form:m.player?(valueMark(s.hero,'dragonForm')?'drake':valueMark(s.hero,'transform')?'blessed':''):'',
        rearHead:m.head};
      if(unit.monsterId || m.monsterId)ensureArt(m.monsterId,unit.isBoss);
      c.translate(m.x,m.y-m.lift);
      if(m.flash && p<.58 && !reduced())c.filter='brightness(1.6) saturate(.65)';
      const sprite=art.get(m.monsterId);
      if(!m.player && sprite) {
        const fit=m.size/Math.max(sprite.width,sprite.height);
        if(m.ally)c.scale(-1,1);
        paintBody(c,sprite,m.rig,sprite.width*fit,sprite.height*fit,m.wave,m.load,m.strike,m.recoil,reduced());
      } else {
        c.scale(m.scale,m.scale);
        if(m.ally && !sprite) { /* The contracted spirit will appear as soon as its local atlas is decoded. */ }
        else if(m.player && global.CaladorActors) global.CaladorActors.draw(c,job,0,0,opts);
        else if(job==='training')dummy(c,0,0);
        else if(!m.player && fieldMonster(c,job,unit,0,0,pose)) { /* local fallback while illustrations load */ }
        else if(global.CaladorField?.drawActor)global.CaladorField.drawActor(c,job,0,0,opts);
        else dummy(c,0,0);
      }
      c.restore();
      if(unit.shield) {
        const size=m.size,cy=m.y-m.lift-size*.46;
        for(let i=0;i<35;i++) {
          const a=i*TWO_PI/35+clock*.00015;
          c.fillStyle=i%5?'#9ac6de80':'#d4f7f6b8';
          c.fillRect(Math.round(m.x+size*.45*Math.cos(a)),Math.round(cy+size*.53*Math.sin(a)),i%5?1:2,1);
        }
      }
    }
    function anchor(m) {return {x:m.x,y:Math.round(m.y-m.lift-m.size*.55)};}
    function effects(event,models,stage,p) {
      if(!event || !['travel','hit','return'].includes(stage))return;
      const source=models.get(event.source);if(!source)return;
      const start=anchor(source),color=elements[event.category] || (event.ultimate?'#ffcf78':'#f8dfad');
      const grouped=new Map();
      for(const t of event.targets) {
        const item=grouped.get(t.id)||{damage:0,crit:false,text:''};item.damage+=t.damage||0;item.crit||=!!t.crit;item.text=t.text||item.text;grouped.set(t.id,item);
      }
      if(!grouped.size) grouped.set(source.id,{text:'',damage:0,self:true});
      for(const [id,hit] of grouped) {
        const recipient=models.get(id);if(!recipient)continue;
        const at=anchor(recipient), dx=at.x-start.x,dy=at.y-start.y;
        if(stage==='travel' && event.magic && !reduced()) {
          c.fillStyle=color;
          if(id===source.id) {
            for(let k=0;k<9;k++){const a=k*TWO_PI/9+p*.5;c.fillRect(Math.round(at.x+Math.cos(a)*p*13),Math.round(at.y+Math.sin(a)*p*6),2,2);}
          } else {
            for(let k=3;k>=0;k--) {
              const t=Math.max(0,ease(p)-k*.057),x=Math.round(start.x+dx*t),y=Math.round(start.y+dy*t-Math.sin(t*Math.PI)*12);
              c.globalAlpha=1-k*.19;c.fillRect(x-2,y-1,5-k,3);
              if(!k)c.fillRect(x,y-3,1,7);
            }
            c.globalAlpha=1;
          }
        }
        if(stage==='hit' && !reduced() && !hit.text) {
          c.fillStyle=color;
          for(let i=0;i<9;i++){const a=i*TWO_PI/9,rad=5+p*(event.ultimate?20:11);c.fillRect(Math.round(at.x+Math.cos(a)*rad),Math.round(at.y+Math.sin(a)*rad),i%3?2:3,2);}
        }
        if((stage==='hit' || stage==='return') && !hit.self) {
          const text=hit.damage?String(hit.damage)+(hit.crit?'!':''):(hit.text || '0');
          const tx=at.x,ty=Math.round(recipient.y-recipient.lift-recipient.size-4-(reduced()?0:stage==='return'?p*9+2:p*2));
          c.textAlign='center';c.font='bold 10px system-ui';c.lineWidth=2;c.strokeStyle='#312a31';c.fillStyle=hit.crit?'#ffcd6d':'#fff4da';
          c.strokeText(text,tx,ty);c.fillText(text,tx,ty);
        }
      }
    }
    function scene() {
      const s=battle?.state;if(!s || disposed || document.hidden)return;
      const event=anim?.event,stage=anim?.stage || 'idle',p=anim?.p || 0;
      const involved=new Set(event?.targets.map(t=>t.id));if(event)involved.add(event.source);
      const units=[s.hero,...s.enemies.filter(e=>!e.withdrawn && (e.hp || involved.has(e.id)))];
      if(s.hero.phase===3 && s.hero.head)units.push({...s.hero.head,id:'rearHead'});
      const pet=companion(s.hero);if(pet)units.push(pet);
      const actors=units.map(unit=>model(unit,s,event,stage,p)).sort((a,b)=>a.y-b.y||a.x-b.x);
      const byId=new Map(actors.map(m=>[m.id,m]));
      c.save();c.clearRect(0,0,W,H);
      if(stage==='hit' && event?.targets.some(t=>t.damage) && !reduced())c.translate(Math.round(Math.sin(p*TWO_PI*2)*(1-p)*1.6),0);
      c.drawImage(landscape,0,0);
      if(event?.ultimate && !reduced() && stage!=='return'){c.fillStyle='rgba(13,10,32,.32)';c.fillRect(0,0,W,H);}
      for(const m of actors)drawShadow(m);
      const target=byId.get(selected);if(target?.unit.hp)marker(target.x,target.y+2,'#ffe1a2');
      if(byId.has('rearHead')){
        const head=byId.get('rearHead'),body=byId.get('hero');c.fillStyle='#bc9ace';
        for(let i=0;i<=12;i++)c.fillRect(Math.round(head.x+(body.x-head.x)*i/12),Math.round(head.y+(body.y-head.y)*i/12-7),1,1);
      }
      for(const m of actors)drawUnit(m,s,event,stage,p);
      effects(event,byId,stage,p);c.restore();
    }
    function valueMark(u,key) {return u.marks.some(item=>item.values[key]);}

    // The visual clock is never consulted by combat resolution. Only one RAF is
    // pending, shared by idle poses and the Promise for the current action.
    function schedule() {
      if(!disposed && !document.hidden && !frameId && (anim || (!reduced() && !battle?.state.outcome))) frameId=requestAnimationFrame(tick);
    }
    function completeAction() {
      if(!anim)return;
      const done=anim.done;anim=null;fxText.textContent='';scene();done();
    }
    function tick(now) {
      frameId=0;
      if(disposed || document.hidden){lastTime=null;return;}
      const delta=lastTime==null?0:Math.max(0,now-lastTime);lastTime=now;clock+=delta;
      if(anim) {
        anim.elapsed+=delta;
        const elapsed=anim.elapsed, phases=anim.steps;
        let passed=0;
        for(const [stage,duration] of phases) {
          if(elapsed<passed+duration) {anim.stage=stage;anim.p=(elapsed-passed)/duration;break;}
          passed+=duration;
        }
        if(elapsed>=anim.duration)completeAction();
        else {scene();lastPaint=now;}
      } else if(now-lastPaint>=50) {scene();lastPaint=now;}
      schedule();
    }
    function onDisplayChange() {
      cancelAnimationFrame(frameId);frameId=0;lastTime=null;
      if(document.hidden || reduced())completeAction();
      scene();schedule();
    }
    function animate(event) {
      const h=battle.state.hero;
      const revive=h.phase>visualPhase || (!wasPhylactery && h.phylactery);
      visualPhase=h.phase;wasPhylactery=!!h.phylactery;
      if(disposed || document.hidden)return Promise.resolve();
      return new Promise(done=>{
        const steps=reduced()?[['hit',105]]:[
          ['prepare',event.ultimate?185:115],['travel',event.magic?185:155],['hit',105],['return',revive?240:176]
        ];
        anim={event,revive,steps,done,stage:steps[0][0],p:0,elapsed:0,duration:steps.reduce((n,s)=>n+s[1],0)};
        fxText.textContent=event.action;lastTime=performance.now();scene();schedule();
      });
    }
    function refresh() {
      if(!battle || disposed) return;
      const s=battle.state,h=s.hero,active=s.phase==='INPUT_WAIT' && !battle.busy;
      if(!s.enemies.some(e=>e.id===selected && e.hp)) selected=s.enemies.find(e=>e.hp)?.id || 'enemy-0';
      roundTag.textContent='라운드 '+Math.max(1,s.round);
      selectedTag.textContent=s.outcome?outcomeNames[s.outcome]:s.activeId==='hero'?'아군 행동':'상대 행동';
      exit.disabled=!active;
      const controls=s.enemies.filter(e=>!e.withdrawn).map(enemy=>{
        const b=button('','bt-target');b.disabled=!enemy.hp || !active;
        const lane=enemy.row?'후열':'전열', role=ranked[enemy.rank] || '',element=labels[enemy.element] || enemy.element || '';
        b.setAttribute('aria-pressed',String(enemy.id===selected));
        const name=el('strong','',enemy.name);name.append(el('small','bt-rank',[lane,role,element,enemy.phase?enemy.phase+'페이즈':''].filter(Boolean).join(' · ')));
        b.append(name,el('span','',enemy.hp+' / '+enemy.maxHp));
        const rail=el('i');rail.style.width=100*enemy.hp/enemy.maxHp+'%';b.append(rail);
        b.onclick=()=>{selected=enemy.id;refresh();};return b;
      });
      targetsBox.replaceChildren(...controls);
      actorPanel.replaceChildren(el('p','bt-kicker',global.CaladorCombat.jobs[h.jobId].name),el('h2','',h.name || '모험가'),meter('체력',h.hp,h.maxHp,'hp'));
      if(h.maxMp) actorPanel.append(meter('마나',h.mp,h.maxMp,'mp'));
      if(!h.maxMp) actorPanel.append(meter(h.jobId==='dullahan'?'마기':'신성력',h.power,100,'mp'));
      actorPanel.append(meter('궁극기 '+battle.gauge()+'%',h.ult,h.ultCost,'ult'));
      if(h.phase===3 && h.head) actorPanel.append(meter('후방 머리',h.head.hp,h.head.maxHp,'hp'),el('small','bt-status','본체 무적 · 재사용 즉시 '+h.noCooldownTurns+'턴'));
      if(h.phase===2) actorPanel.append(el('small','bt-status','2단계 · 방어 0 · 행동 최우선'));
      const special=[];
      if(h.shield) special.push('보호막 '+h.shield);
      if(h.temp) special.push('임시 스탯 +'+h.temp);
      if(h.runes?.length) special.push('각인 '+h.runes.length);
      if(h.jobId==='spirit') special.push('계약 정령 '+h.spiritGrade+'등급');
      if(special.length) actorPanel.append(el('small','bt-status',special.join(' · ')));
      logList.replaceChildren(...s.log.slice(-5).reverse().map(line=>el('li','',line)));
      if(s.outcome) {
        turnText.textContent=outcomeNames[s.outcome];
        const result=battle.result();
        commandNote.textContent=s.outcome==='victory'?'경험치 +'+result.xp+'   골드 +'+result.gold:'';
        const back=button('거점으로 돌아가기  →','bt-return');
        back.onclick=()=>{if(finished) return;finished=true;options.onFinish?.(battle.result());};buttons.replaceChildren(back);
        help.textContent='';scene();return;
      }
      turnText.textContent='행동 선택';
      const enemy=s.enemies.find(e=>e.id===selected);
      commandNote.textContent=enemy?('다음 행동 · '+battle.intent(enemy).name+
        (enemy.shield?'  |  보호막 '+enemy.shield:'')+(enemy.relic?'  |  성물함 '+enemy.relic:'')+(enemy.sealThrough>=h.turns?'  |  궁극기 봉인':'')):'';
      const list=battle.commands();
      buttons.replaceChildren(...list.map(a=>{
        const b=button('','bt-action'+(a.ult?' bt-ultimate':''));b.dataset.action=a.id;b.disabled=!active || !a.enabled;
        const sub=a.reason || (a.mpCost?'MP '+a.mpCost:a.energyCost?(a.holy?'신성력 ':'마기 ')+a.energyCost:a.ult?'100% 충전':a.cd?'재사용 '+a.cd+'턴':a.id==='guard'?'피해 48% 경감':a.id==='basic'?'충전 +20':a.charge?'충전 +'+a.charge:'');
        b.append(el('strong','',a.name),el('small','',sub));if(a.description) b.title=a.description;
        if(a.spell && global.CaladorSpellIcons) {b.classList.add('bt-spell');b.prepend(global.CaladorSpellIcons.icon(a.id,26));}
        b.onfocus=b.onmouseenter=()=>{if(a.description) help.textContent=a.description;};
        b.onclick=()=>{if(active && a.enabled) battle.act(a.id,selected);};return b;
      }));
      if(!active) help.textContent=s.last?.action || '';
      else if(!help.textContent || help.textContent===s.last?.action) help.textContent=s.enemies.length>1?'대상을 선택한 뒤 행동하세요.':'';
      scene();
    }
    battle=global.CaladorCombat.create({...options,animate,update:refresh});
    exit.onclick=()=>{if(battle.retreat()) refresh();};
    document.addEventListener('visibilitychange',onDisplayChange);
    motionQuery?.addEventListener('change',onDisplayChange);
    refresh();battle.start();schedule();
    return {battle,destroy() {
      if(disposed) return;
      disposed=true;battle.dispose();cancelAnimationFrame(frameId);frameId=0;
      document.removeEventListener('visibilitychange',onDisplayChange);
      motionQuery?.removeEventListener('change',onDisplayChange);
      completeAction();root.replaceChildren();
    }};
  }
  global.CaladorBattleView={mount};
})(globalThis);
