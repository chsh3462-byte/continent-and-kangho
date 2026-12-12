(function(global) {
  'use strict';
  const W=480,H=240;
  const outcomeNames={victory:'전투 승리',defeat:'전투 패배',retreat:'거점으로 철수'};
  function el(tag,className,text) {
    const n=document.createElement(tag);
    if(className) n.className=className;
    if(text!=null) n.textContent=text;
    return n;
  }
  function button(text,cl) {const n=el('button',cl,text);n.type='button';return n;}
  const glyphs={
    blade:['.........23','........233','.......233.','......233..','.....233...','1...233....','.1.233.....','..222......','..12.1.....','.12...1....','22.........'],
    shield:['....232....','..2223222..','.122333221.','.123333221.','.123332221.','.122322211.','..1222211..','..1222211..','...12211...','....121....','.....1.....'],
    burst:['.....2.....','.....3.....','..2..3..2..','...22322...','....232....','23333333332','....232....','...22322...','..2..3..2..','.....3.....','.....2.....'],
    rune:['.....3.....','....232....','...2.3.2...','..2..3..2..','.2..232..2.','2..23332..2','.2..232..2.','..2..3..2..','...2.3.2...','....232....','.....3.....'],
    veil:['...........','...........','...22222...','.22223222..','22.2323.22.','.2.2323..22','..22232222.','...222222..','...........','...........','...........'],
    fang:['........23.','.......233.','.......233.','......233..','......232..','.1...232...','..12232....','...222.....','..12..1....','.12........','21.........'],
    vial:['....2222...','.....23....','.....22....','....2332...','...2...22..','..22....22.','.122222221.','.123333221.','.122222221.','..1222221..','...11111...'],
    crest:['.....3.....','..2..3..2..','..1223221..','..1223221..','...22322...','....232....','.....3.....','..2223222..','...12321...','....121....','.....2.....'],
    target:['..22...22..','.2.......2.','2....2....2','.....2.....','...........','..22.3.22..','...........','.....2.....','2....2....2','.2.......2.','..22...22..'],
    coin:['....222....','..2223222..','.122222321.','.123332221.','12322322221','12222322221','12222322221','.122333221.','.122222211.','..1222211..','....111....'],
  };
  const glyphCache=new Map();
  function glyph(kind){
    if(!glyphCache.has(kind)){
      const cv=document.createElement('canvas');cv.width=cv.height=11;const ctx=cv.getContext('2d');
      (glyphs[kind]||glyphs.rune).forEach((row,y)=>[...row].forEach((v,x)=>{
        if(v!=='.'){ctx.fillStyle=['','#8c6944','#dbb878','#fff0bb'][Number(v)];ctx.fillRect(x,y,1,1);}
      }));
      glyphCache.set(kind,cv.toDataURL());
    }
    const img=el('img','bt-glyph');img.src=glyphCache.get(kind);img.alt='';img.setAttribute('aria-hidden','true');return img;
  }
  function actionGlyph(a) {
    if(a.ult)return 'burst';
    if(a.id==='guard'||a.defensive)return 'shield';
    if(a.id==='basic')return 'blade';
    if(a.thiefStyle==='poison'||a.thiefStyle==='bleed')return 'vial';
    if(['stealth','decoy','evade'].includes(a.thiefStyle))return 'veil';
    if(a.thiefStyle)return 'fang';
    if(a.heal||a.mana||a.buffs||a.self)return 'crest';
    return a.category||a.detonate?'rune':'blade';
  }
  function writeText(node,value){if(node.textContent!==value)node.textContent=value;}
  function orderChildren(parent,next){
    for(let i=0;i<next.length;i++)if(parent.children[i]!==next[i])parent.insertBefore(next[i],parent.children[i]||null);
    while(parent.children.length>next.length)parent.lastElementChild.remove();
  }
  function meter(kind) {
    const wrap=el('div','bt-meter '+kind),head=el('div','bt-meterlabel');
    const name=el('span'),value=el('b'),track=el('div','bt-track'),fill=el('i'),delta=el('em','bt-delta');
    delta.setAttribute('aria-hidden','true');head.append(name,value,delta);track.append(fill);wrap.append(head,track);
    wrap.setAttribute('role','meter');wrap.setAttribute('aria-valuemin','0');
    let previous=null,flash=null;
    return {wrap,update(label,now,max,reduced){
      writeText(name,label);writeText(value,now+' / '+max);
      wrap.setAttribute('aria-label',label);wrap.setAttribute('aria-valuenow',String(now));wrap.setAttribute('aria-valuemax',String(max));
      const pct=max?clamp(100*now/max,0,100):0;
      fill.style.width=pct+'%';wrap.dataset.low=String(kind==='hp'&&pct<=25);wrap.dataset.full=String(kind==='ult'&&pct>=100);
      if(previous!==null && now!==previous){
        flash?.cancel();const diff=now-previous;
        if(!reduced && delta.animate){
          delta.textContent=(diff>0?'+':'−')+Math.abs(diff);delta.dataset.gain=String(diff>0);
          flash=delta.animate([{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'none',offset:.18},{opacity:1,offset:.70},{opacity:0,transform:'translateY(-4px)'}],{duration:760,easing:'ease-out'});
        }
      }
      previous=now;
    }};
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

  const stackTypes=[['markStacks','표식','#ffdb89'],['poisonStacks','맹독','#abe080'],['bleedStacks','출혈','#ff9c9a']];
  function isThief(unit){return !!(global.CaladorCombat.jobs[unit?.jobId]?.thief||global.CaladorThiefCombat?.jobs?.[unit?.jobId]);}
  function stacksOf(u){return Object.fromEntries(stackTypes.map(([id])=>[id,Math.max(0,u?.[id]||0)]));}
  function receiptLabel(t){
    if(t.text==='회피')return 'EVADE!';
    if(t.text)return t.text;
    const prefix={counter:'반격 ',clone:'분신 ',bleed:'출혈 ',poison:'맹독 ',execute:'처형 '}[t.kind]||'';
    return prefix+(t.crit?'치명 ':'')+String(t.damage??'');
  }
  function mount(root,options={}) {
    if(!root) throw new Error('전투 화면을 열 위치가 필요합니다.');
    const wrap=el('div','bt-wrap');
    const header=el('header','bt-heading'), title=el('div','bt-encounter-title');
    title.append(el('p','bt-kicker','전투 기록'),el('h1','',options.encounter?.name || '훈련 전투'));
    const herald=el('span','bt-herald');herald.append(glyph('blade'));
    const exit=button('전투에서 철수','bt-leave');header.append(herald,title,exit);
    const layout=el('div','bt-grid'), left=el('div','bt-left'), board=el('div','bt-stage');
    const fieldCard=el('div','bt-fieldcard'),commandCard=el('section','bt-commandcard');
    const canvas=el('canvas');canvas.width=W;canvas.height=H;canvas.setAttribute('aria-label','아군과 적군이 대치한 전투 필드');
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    const roundTag=el('span','bt-round'),selectedTag=el('span','bt-outcome');
    const fxText=el('span','bt-fxtext');fxText.setAttribute('aria-hidden','true');
    board.append(canvas,roundTag,selectedTag,fxText);
    const targetsBox=el('div','bt-targets');targetsBox.setAttribute('role','group');targetsBox.setAttribute('aria-label','상대 선택');
    const commandHead=el('div','bt-commandhead');const turnText=el('h2','', '행동 선택');
    const commandNote=el('span','bt-sub');commandHead.append(turnText,commandNote);
    const buttons=el('div','bt-commands'), help=el('p','bt-help');
    help.setAttribute('aria-live','polite');
    const rewards=el('div','bt-rewards');rewards.hidden=true;
    fieldCard.append(board,targetsBox);commandCard.append(commandHead,rewards,buttons,help);left.append(fieldCard,commandCard);
    const right=el('aside','bt-aside'), actorPanel=el('section','bt-panel bt-hero'), logPanel=el('section','bt-panel bt-journal');
    const identity=el('div','bt-identity'),portraitFrame=el('span','bt-portrait'),portrait=el('img');
    const identityText=el('div'),jobName=el('p','bt-kicker'),heroName=el('h2');
    portrait.alt='';portrait.width=60;portrait.height=60;portrait.onerror=()=>portrait.hidden=true;
    portraitFrame.append(portrait);identityText.append(jobName,heroName);identity.append(portraitFrame,identityText);
    const meterBox=el('div','bt-resources'),meterViews=new Map(),comboRow=el('div','bt-comborow'),comboPips=el('span','bt-combo');
    comboRow.append(el('span','','대상 약점 표식'),comboPips);
    for(let i=0;i<5;i++){const pip=el('i');pip.setAttribute('aria-hidden','true');comboPips.append(pip);}
    const rogueState=el('small','bt-status bt-rogue-state'),phaseState=el('small','bt-status'),extraState=el('small','bt-status');
    actorPanel.append(identity,meterBox,comboRow,rogueState,phaseState,extraState);
    const logTitle=el('h2','','전투 일지'), logList=el('ol','bt-log');
    const actionReport=el('p','bt-thief-report');actionReport.setAttribute('role','status');actionReport.hidden=true;
    logList.setAttribute('aria-label','최근 전투 기록');logList.setAttribute('aria-live','polite');logList.setAttribute('aria-relevant','additions');
    logPanel.append(logTitle,actionReport,logList);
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
    let clock=0,lastTime=null,lastPaint=-Infinity,visualPhase=1,wasPhylactery=false,beforeAction=null;
    const fx=global.CaladorBattleEffects;
    const motionQuery=global.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reduced=()=>Boolean(motionQuery?.matches);
    const art=new Map(), requested=new Set(), rigs=new WeakMap();
    const targetViews=new Map(),actionViews=new Map();
    let logSignature='',pendingFocus='',rewardShown='',lastReady=false;
    let cutinPortrait=null;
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
      if(sprite && !disposed) {
        art.set(id,sprite);
        for(const item of targetViews.values())if(item.artId===id)paintTargetPortrait(item);
        scene();
      }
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
    function camera(event,stage,p) {
      if(!event || reduced())return {x:0,y:0,scale:1};
      const origin=position(event.source),dest=position(anim.destinations[0]?.id || event.source);
      const weight=stage==='prepare'?.29*ease(p):stage==='travel'?.29+.71*ease(p):stage==='return'?1-ease(p):1;
      const subjectX=(origin.x+dest.x)*.5,subjectY=(origin.y+dest.y)*.5;
      const strength=anim.style.thief&&(anim.style.execution||anim.moment?.beat.receipt.crit)?1.48:anim.style.tier>=4?1:.66;
      const shake=stage==='hit' && anim.destinations.some(h=>h.damage)?Math.sin(p*TWO_PI*1.5)*(1-p)*strength:0;
      return {x:(W*.5-subjectX)*.07*weight+shake*1.8,y:(177-subjectY)*.10*weight+shake*.7,
        scale:1+weight*(.022+.025*strength)};
    }
    function drawLand(camera) {
      if(camera.scale===1 && !camera.x && !camera.y) {c.drawImage(landscape,0,0);return;}
      // Each consecutive band shares an exact projected boundary. This lets a flat
      // zone painting pan more at the feet than at the horizon without exposing an edge.
      const zoom=1+Math.max((camera.scale-1)*.71,Math.abs(camera.x)*1.72/W,Math.abs(camera.y)*1.9/H);
      const projectY=y=>Math.round((y-H*.48)*zoom+H*.48+camera.y*(.12+.64*(y/H)**2));
      for(let y=0;y<H;y+=12) {
        const k=y/H,near=.12+.67*k*k,sw=Math.ceil(W*zoom);
        const x=Math.round((W-sw)/2+camera.x*near),top=projectY(y),bottom=projectY(y+12);
        c.drawImage(landscape,0,y,W,12,x,top,sw,bottom-top);
      }
    }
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
    function model(unit,s,event,stage,p,cam) {
      const hero=unit===s.hero,head=unit.id==='rearHead',ally=unit.id==='companion',player=hero||head;
      let {x,y}=position(unit.id);
      const {rig:detected,seed,period}=player || ally?{rig:'soldier',seed:.21,period:1600}:snapshot(unit);
      const rig=unit.rig || detected;
      const wave=reduced()?0:Math.sin(TWO_PI*(clock/period+seed));
      let dir=player||ally ? 1 : -1;
      const source=event?.source===unit.id, contact=anim?.destinations.find(t=>t.id===unit.id);
      const hit=contact?.hurt && stage==='hit', recovery=contact?.hurt && stage==='return';
      const missed=!!contact?.miss;
      const recoil=reduced() || missed ? 0 : hit?Math.sin(Math.min(1,p*2.2)*Math.PI*.5):recovery?(1-ease(p)):0;
      const dodge=reduced() || !missed?0:stage==='hit'?Math.sin(p*Math.PI):0;
      const load=source && !reduced()?(stage==='prepare'?ease(p):stage==='travel'?1-ease(Math.min(1,p*2)):0):0;
      const strike=source && !reduced()?(stage==='travel'?ease(p):stage==='hit'?1:stage==='return'?1-ease(p):0):0;
      const style=anim?.style;
      const beatTarget=stage==='hit'?anim?.moment?.beat.id:stage==='return'?anim?.timeline?.beats.at(-1)?.id:null;
      const target=style?.thief&&style.melee&&beatTarget&&beatTarget!==unit.id?{id:beatTarget}:anim?.destinations[0];
      if(source && !reduced() && target && style.melee) {
        const dest=position(target.id);
        const distance=dest.x-x;
        const thrust=style.technique==='thrust', heavy=style.technique==='heavy', flurry=style.technique==='flurry';
        const approach=thrust && stage==='travel'?p**1.8:style.technique==='ambush' && stage==='travel'?ease(Math.min(1,p*1.65)):strike;
        const gap=unit.isBoss?47:heavy?27:thrust?37:30;
        const behind=style.thief&&style.ambush;
        const stopX=behind?clamp(dest.x+Math.sign(distance)*gap,27,W-28):x+distance-Math.sign(distance)*Math.min(Math.abs(distance),gap);
        x+=(stopX-x)*approach-dir*(heavy||thrust?9:4)*load;
        if(behind && approach>.78)dir=distance>0?-1:1;
        if(flurry && stage==='hit')x+=Math.sin(p*Math.PI*style.count)*dir*3;
        y+=(dest.y-y+(style.thief?(style.ambush?-9:3):0))*approach*.96;
      }
      x-=dir*(recoil*6+dodge*9);
      const plane=clamp(.65+(y-130)*.008,.55,1.5);
      x=(x-W*.5)*cam.scale+W*.5+cam.x*plane;
      y=clamp((y-165)*cam.scale+165+cam.y*plane,92,H-11);
      const monsterId=unit.monsterId || (unit.conjured?'z6-3-n1':null);
      const solo=s.enemies.filter(e=>!e.withdrawn).length===1;
      // Use the opaque body height, not the transparent margins around the character atlas.
      const robe=hero && (s.hero.jobId==='adventurer' || global.CaladorCombat.jobs[s.hero.jobId]?.magic);
      const illustrated=hero && !!global.CaladorActors?.ready?.(s.hero.jobId);
      const actorScale=depth(y)*cam.scale*(illustrated?1.12:robe?1.52:hero?1.22:head?1.28:1);
      const base=hero?(illustrated?52:robe?37:43):head?27:ally?31:unit.isBoss?(solo?90:72):unit.isGuardian||unit.rank==='elite'?55:46;
      const size=Math.round(base*actorScale);
      const floats=rig==='float'||rig==='wing',bound=rig==='beast'||rig==='spider'||rig==='slime'||rig==='dragon';
      let lift=floats?size*(.07+(wave+1)*.028):0;
      if(source && style.melee && stage==='travel' && !reduced()) {
        const leap=style.technique==='pounce'?.23:bound?.14:style.technique==='heavy'?.075:0;
        lift+=Math.sin(p*Math.PI)*size*leap;
      }
      if(rig==='slime' && !reduced())lift+=Math.max(0,wave-.5)*size*.08;
      if(head)lift=3+wave;
      return {id:unit.id,unit,hero,head,ally,player,source,rig,monsterId,size,wave,load,strike,recoil,dir,
        riposte:hero&&stage==='hit'&&anim?.moment?.beat.receipt.kind==='counter',flash:!!hit && !missed,spawnFade:!unit.hp && !ally && !head?stage==='return'?1-p:1:1,
        x:Math.round(x),y:Math.round(y),lift:Math.round(lift),scale:actorScale};
    }
    function drawShadow(m) {
      const airborne=clamp(m.lift/Math.max(1,m.size*.35),0,1);
      const w=Math.max(3,Math.round(m.size*(m.rig==='beast'||m.rig==='spider'?.31:.22)*(1-airborne*.28)));
      // Three concentric penumbra bands, oriented along the painted ground.
      for(let j=3;j>0;j--) {
        const width=w*(.43+j*.29);
        c.fillStyle='rgba(18,25,35,'+((.07+(3-j)*.048)*(1-airborne*.57))+')';
        c.beginPath();c.ellipse(m.x+Math.round(w*.11),m.y+1,width,Math.max(1,width*.24),-.09,0,TWO_PI);c.fill();
      }
      if(airborne<.3){c.fillStyle='#25313d48';c.fillRect(m.x-Math.round(w*.41),m.y,Math.max(2,Math.round(w*.81)),2);}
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
      c.globalAlpha*=m.spawnFade;
      const {unit}=m;
      const job=m.player?s.hero.jobId:targetSprite(unit);
      const style=anim?.style;
      const pose= m.player && anim?.revive && (stage==='return'||stage==='hit')?'revive':
        m.riposte?'attack':m.flash || m.recoil?'hurt':m.source?(event.ultimate?'ultimate':style.melee?'attack':'skill'):'idle';
      const opts={scale:1,shadow:false,facing:m.dir>0?'right':'left',pose,magic:!!style && !style.melee && style.technique!=='guard',
        technique:m.riposte?'thrust':m.source?style.technique:undefined,school:m.source?style.school:undefined,actionName:m.source?event?.action:undefined,
        phase:m.player?s.hero.phase:1,stage:pose==='idle'?'idle':stage,stageProgress:pose==='idle'?0:p,timeMs:clock,reducedMotion:reduced(),
        frame:pose==='idle'?frameFor('idle',0):pose==='revive'?(stage==='hit'?p*.36:.36+p*.64):pose==='hurt'?(stage==='hit'?p*.5:.5+p*.5):frameFor(stage,p),
        spiritGrade:0,form:m.player?(valueMark(s.hero,'dragonForm')?'drake':valueMark(s.hero,'transform')?'blessed':''):'',
        rearHead:m.head};
      if(m.hero && isThief(s.hero)){
        const before=beforeAction?.health.get(s.hero.id);
        const hidden=anim?.style?.thief&&(stage==='prepare'||stage==='travel')&&before?before.stealth:s.hero.isStealthed;
        if(hidden&&!m.ghost)c.globalAlpha*=.57;
        if(m.ghost)c.filter='saturate(.48) hue-rotate(28deg)';
      }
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
      if(unit.shield && !m.ghost) {
        const size=m.size,cy=m.y-m.lift-size*.46;
        for(let i=0;i<35;i++) {
          const a=i*TWO_PI/35+clock*.00015;
          c.fillStyle=i%5?'#9ac6de80':'#d4f7f6b8';
          c.fillRect(Math.round(m.x+size*.45*Math.cos(a)),Math.round(cy+size*.53*Math.sin(a)),i%5?1:2,1);
        }
      }
    }
    function contactPoint(m,emitting=false) {
      const grip=emitting && m.hero?m.dir*m.size*.13:0;
      return {x:m.x+grip,y:Math.round(m.y-m.lift-m.size*(emitting?.52:.50)),ground:m.y,dir:m.dir,
        scale:depth(m.y),seed:seedPhase(m.id)*TWO_PI};
    }
    function healthSnapshot(s) {
      const all=[s.hero,...s.enemies];if(s.hero.head)all.push(s.hero.head);
      return new Map(all.map(u=>[u.id,{hp:u.hp,shield:u.shield||0,stacks:stacksOf(u),stealth:!!u.isStealthed,
        marks:(u.marks||[]).map(m=>m.id+'/'+m.turns).join('|')}]));
    }
    function resolveContacts(event) {
      const resolved=new Map();
      for(const t of event.targets) {
        const v=resolved.get(t.id)||{id:t.id,damage:0,crit:false,miss:false,connected:false};
        v.damage+=t.damage||0;v.crit||=!!t.crit;
        if(t.text)v.text=t.text;
        else if(t.damage!=null)v.connected=true;
        v.miss=!v.connected && !!v.text;v.hurt=v.connected;resolved.set(t.id,v);
      }
      const s=battle.state,all=[s.hero,...s.enemies];if(s.hero.head)all.push(s.hero.head);
      for(const u of all) {
        const prev=beforeAction?.health.get(u.id);if(!prev)continue;
        if(event.thief && !resolved.has(u.id) && (u.id!==event.source||event.targets.some(t=>t.kind==='poison'||t.kind==='bleed'||t.kind==='clone')))continue;
        const delta=u.hp-prev.hp,shield=(u.shield||0)-prev.shield;
        const changed=(u.marks||[]).map(m=>m.id+'/'+m.turns).join('|')!==prev.marks;
        const marked=u.id!==event.source && changed;
        if(!delta && !shield && !marked)continue;
        const v=resolved.get(u.id)||{id:u.id,damage:0,hurt:false};
        // Linked, reflected and summoned contacts may be represented solely by the
        // recipient's resolved HP. Direct-hit receipts remain authoritative with drains.
        if(delta<0 && !v.connected){v.damage=-delta;v.hurt=true;v.miss=false;}
        if(delta>0 && !v.connected)v.gain=delta;
        if(shield>0)v.ward=shield;
        if(!resolved.has(u.id) && !v.damage && !v.gain && !v.ward && u.id===event.source)continue;
        resolved.set(u.id,v);
      }
      if(!resolved.size)resolved.set(event.source,{id:event.source,hurt:false});
      // Keep the first contact in engine order as the point of approach. Additional
      // genuine targets (such as chain lightning) retain their own lane and feedback.
      return [...resolved.values()];
    }
    function popup(text,x,y,color,size=10) {
      c.textAlign='center';c.font='bold '+size+'px system-ui';c.lineWidth=2.5;c.strokeStyle='#27212d';c.fillStyle=color;
      x=clamp(Math.round(x),30,W-31);y=clamp(Math.round(y),14,H-9);
      c.strokeText(text,x,y);c.fillText(text,x,y);
    }
    function showReceipts(hit,m,stage,p) {
      const beats=anim?.timeline?.beats;
      if(!beats?.length || (stage!=='hit'&&stage!=='return'))return false;
      const seen=beats.filter(b=>b.id===hit.id&&(reduced()||stage==='return'||b.start<=anim.hitMs));
      if(!beats.some(b=>b.id===hit.id))return false;
      const visible=seen.slice(-3),base=m.y-m.lift-m.size-3;
      visible.forEach((b,i)=>{
        const t=b.receipt,latest=i===visible.length-1,older=visible.length-i-1;
        const age=reduced()?0:stage==='return'?p*5:latest?anim.moment?.progress*3||0:3;
        let text=receiptLabel(t);
        if(t.crit&&anim?.style?.ambush&&i===0&&!t.kind)text='기습 '+text;
        const color=t.text==='회피'?'#adf3dd':t.kind==='bleed'?'#ff9c9a':t.kind==='poison'?'#ceef86':t.crit||t.kind==='execute'?'#ffd175':t.kind==='clone'||t.text==='분신'?'#d6c0ff':'#fbf1d7';
        c.save();c.globalAlpha*=latest?1:.83;popup(text,m.x+(older%2?7:-3),base-older*12-age,color,latest&&t.crit?12:10);c.restore();
      });
      return true;
    }
    function drawStacks(m,stage) {
      if(m.player||m.ally)return;
      const before=anim&&(stage==='prepare'||stage==='travel')?beforeAction?.health.get(m.id)?.stacks:null;
      const active=stackTypes.filter(([id])=>(before||m.unit)[id]>0);
      if(!active.length)return;
      const w=17,left=clamp(m.x-active.length*w/2,2,W-active.length*w-2),y=clamp(m.y+4,20,H-12);
      for(const [i,[id,,color]] of active.entries()){
        const x=Math.round(left+i*w);
        c.fillStyle='#202830e8';c.fillRect(x,y,w-1,9);c.fillStyle=color;
        if(id==='markStacks'){c.fillRect(x+2,y+4,6,1);c.fillRect(x+4,y+2,1,5);}
        else if(id==='poisonStacks'){c.fillRect(x+2,y+2,5,3);c.fillRect(x+3,y+5,3,2);c.fillStyle='#364036';c.fillRect(x+3,y+3,1,1);c.fillRect(x+5,y+3,1,1);}
        else {c.fillRect(x+4,y+1,2,3);c.fillRect(x+3,y+4,4,3);}
        c.fillStyle=color;c.textAlign='left';c.font='bold 7px system-ui';c.fillText((before||m.unit)[id],x+9,y+7);
      }
    }
    function reportDamage(hit,m,stage,p) {
      if(stage!=='hit'&&stage!=='return')return;
      if(showReceipts(hit,m,stage,p))return;
      const text=hit.connected||hit.damage?String(hit.damage)+(hit.crit?'!':''):
        hit.miss?hit.text:hit.gain?'+'+hit.gain:hit.ward?'보호막 +'+hit.ward:'';
      if(!text)return;
      const x=clamp(m.x,22,W-22),y=clamp(Math.round(m.y-m.lift-m.size-4-(reduced()?0:stage==='return'?p*9+2:p*2)),14,H-12);
      c.textAlign='center';c.font='bold 10px system-ui';c.lineWidth=2;c.strokeStyle='#292530';
      c.fillStyle=hit.gain?'#c0efab':hit.ward?'#b4e5f6':hit.crit?'#ffcd6d':'#fff4da';
      c.strokeText(text,x,y);c.fillText(text,x,y);
    }
    function drawCutIn(style,stage) {
      if(!style?.thief||stage!=='hit'||reduced())return;
      const receipt=anim.moment?.beat.receipt;
      if(!(receipt?.crit||receipt?.kind==='execute'||style.execution||style.ambush) || receipt?.text)return;
      const label=receipt?.kind==='execute'||style.execution?'처형':style.ambush?'배후 기습':'급소 적중';
      const x=8,y=30,w=89,h=23;
      c.save();c.beginPath();c.moveTo(x+5,y);c.lineTo(x+w,y);c.lineTo(x+w-9,y+h);c.lineTo(x,y+h);c.closePath();c.clip();
      c.fillStyle='#20202de6';c.fillRect(x,y,w,h);c.fillStyle=style.palette[1];c.fillRect(x,y+h-2,w,2);
      if(cutinPortrait)c.drawImage(cutinPortrait,0,cutinPortrait.height*.03,cutinPortrait.width,cutinPortrait.height*.83,x+1,y,24,24);
      else {c.fillStyle=style.palette[2];c.fillRect(x+8,y+13,9,2);c.fillRect(x+13,y+7,2,8);}
      c.textAlign='left';c.font='bold 10px system-ui';c.fillStyle=style.palette[3];c.fillText(label,x+27,y+15);
      c.restore();
    }
    function scene() {
      const s=battle?.state;if(!s || disposed || document.hidden)return;
      const event=anim?.event,stage=anim?.stage||'idle',p=anim?.p||0;
      const hits=anim?.destinations||[],style=anim?.style,cam=camera(event,stage,p);
      const involved=new Set(hits.map(t=>t.id));if(event)involved.add(event.source);
      const units=[s.hero,...s.enemies.filter(e=>!e.withdrawn && (e.hp||involved.has(e.id)))];
      if(s.hero.phase===3 && s.hero.head)units.push({...s.hero.head,id:'rearHead'});
      const pet=companion(s.hero);if(pet)units.push(pet);
      const actors=units.map(unit=>model(unit,s,event,stage,p,cam)).sort((a,b)=>a.y-b.y||a.x-b.x);
      const byId=new Map(actors.map(m=>[m.id,m]));
      const counterBeat=stage==='hit'&&anim.moment?.beat.receipt.kind==='counter';
      const source=byId.get(counterBeat?'hero':event?.source);
      const point=source && contactPoint(source,true),motion=!!source && !reduced();
      const ordered=actors.map(m=>({depth:m.y,draw:()=>drawUnit(m,s,event,stage,p)}));
      const rogue=isThief(s.hero),heroModel=byId.get(s.hero.id);
      c.save();c.clearRect(0,0,W,H);drawLand(cam);
      if(event?.ultimate && !reduced()) {
        const amount=stage==='prepare'?p*.2:stage==='return'?(1-p)*.2:.2;
        c.fillStyle='rgba(17,15,39,'+amount+')';c.fillRect(0,0,W,H);
      }
      if(style?.thief && stage==='hit' && !reduced() && (style.ambush||style.execution) && (!anim.moment || anim.moment.beat.index===0)){
        const amount=style.execution?.24:.17;
        c.fillStyle='rgba(22,14,43,'+(amount*(1-p))+')';c.fillRect(0,0,W,H);
      }
      for(const m of actors)drawShadow(m);
      if(rogue && heroModel){
        const sneaking=s.hero.isStealthed || anim?.style?.ambush&&stage==='prepare';
        if(sneaking||s.hero.jobId==='abyssal_reaper')fx.silhouetteAura(c,{x:heroModel.x,ground:heroModel.y,radius:heroModel.size*.25},
          s.hero.jobId==='abyssal_reaper'?'reaper':'stealth',clock,reduced());
        const redirected=event?.targets.some(t=>t.text==='분신' && t.id===s.hero.id);
        const copies=Math.min(2,Math.max(s.hero.cloneCount||0,redirected?1:0));
        for(let i=0;i<copies;i++){
          const sign=i?-1:1, offset=sign*19;
          const clone={...heroModel,ghost:true,source:!!style?.clone,flash:!!redirected&&stage==='hit',
            x:heroModel.x+offset,y:heroModel.y-4-i*3,scale:heroModel.scale*.95};
          ordered.push({depth:clone.y-.2,draw:()=>{
            c.save();c.globalAlpha*=.37;drawUnit(clone,s,event,stage,p);c.restore();
          }});
        }
      }
      const target=byId.get(selected);if(target?.unit.hp)marker(target.x,target.y+2,'#ffe1a2');
      if(byId.has('rearHead')){
        const head=byId.get('rearHead'),body=byId.get('hero');c.fillStyle='#bc9ace';
        for(let i=0;i<=12;i++)c.fillRect(Math.round(head.x+(body.x-head.x)*i/12),Math.round(head.y+(body.y-head.y)*i/12-7),1,1);
      }
      if(motion){
        fx.commandFloor(c,style,point,stage,p,true);
        if(style.melee && stage==='travel' && p>.32 && p<.97) {
          const amount=style.technique==='ambush'?2:1;
          for(let k=amount;k>0;k--){
            const ghost={...source,ghost:true,x:source.x-source.dir*(8+9*k)};
            ordered.push({depth:source.y-.4-k*.01,draw:()=>{
              c.save();c.globalAlpha=.20/k;
              drawUnit(ghost,s,event,stage,Math.max(0,p-.1*k));c.restore();
            }});
          }
        }
        ordered.push({depth:source.y+.30,draw:()=>fx.emitter(c,style,point,stage,p)});
        const main=byId.get(counterBeat?anim.moment.beat.id:hits[0]?.id);
        if(main && (style.melee||counterBeat)) {
          const contact=contactPoint(main);
          ordered.push({depth:Math.max(source.y,main.y)+.30,draw:()=>fx.weapon(c,counterBeat?{...style,technique:'thrust'}:style,point,contact,stage,counterBeat?anim.moment.progress:p)});
        }
        let previous=point;
        for(const hit of hits) {
          const m=byId.get(hit.id);if(!m)continue;
          const at=contactPoint(m);
          if(m!==source)fx.commandFloor(c,style,at,stage,p,false);
          // Healing/leech generated as a side effect has its own number, without
          // redirecting the offensive projectile back into the attacking sprite.
          if(m===source && hits.length>1 && !style.self)continue;
          const from=style.delivery==='chain'?previous:point;
          previous=at;
          const plane=stage==='travel'?from.ground+(at.ground-from.ground)*p:at.ground;
          if(!hit.miss)ordered.push({depth:at.ground-.16,draw:()=>fx.field(c,style,at,stage,p)});
          const beat=style.thief&&stage==='hit'?anim.moment?.beat:null;
          if(beat && beat.id!==hit.id)continue;
          if(!hit.miss||stage==='travel')ordered.push({depth:plane+.58,draw:()=>fx.cast(c,style,from,at,stage,
            beat?anim.moment.progress:p,beat?beat.receipt.crit:hit.crit,beat?.receipt.kind)});
        }
      }
      ordered.sort((a,b)=>a.depth-b.depth);for(const item of ordered)item.draw();
      if(rogue){drawCutIn(style,stage);for(const m of actors)drawStacks(m,stage);}
      for(const hit of hits){const m=byId.get(hit.id);if(m)reportDamage(hit,m,stage,p);}
      c.restore();
    }
    function valueMark(u,key) {return u.marks.some(item=>item.values[key]);}

    // The visual clock is never consulted by combat resolution. Only one RAF is
    // pending, shared by idle poses and the Promise for the current action.
    function schedule() {
      if(!disposed && !document.hidden && !frameId && (anim || (!reduced() && !battle?.state.outcome))) frameId=requestAnimationFrame(tick);
    }
    function completeAction() {
      if(!anim)return;
      const done=anim.done;
      if(anim.report){actionReport.textContent=anim.report;actionReport.hidden=false;}
      anim=null;fxText.textContent='';scene();done();
    }
    function tick(now) {
      frameId=0;
      if(disposed || document.hidden){lastTime=null;return;}
      const delta=lastTime==null?0:Math.max(0,now-lastTime);lastTime=now;
      const frozen=anim?.timeline && !reduced()?fx.frozenBetween(anim.timeline,anim.elapsed-anim.hitStart,anim.elapsed+delta-anim.hitStart):0;
      clock+=delta-frozen;
      if(anim) {
        anim.elapsed+=delta;
        const elapsed=anim.elapsed, phases=anim.steps;
        let passed=0;
        for(const [stage,duration] of phases) {
          if(elapsed<passed+duration) {anim.stage=stage;anim.p=(elapsed-passed)/duration;break;}
          passed+=duration;
        }
        if(anim.timeline && anim.stage==='hit'){
          anim.hitMs=Math.max(0,elapsed-anim.hitStart);
          anim.moment=fx.hitMoment(anim.timeline,anim.hitMs);
          if(anim.moment && !reduced()){
            const count=anim.timeline.beats.length,index=anim.timeline.beats.indexOf(anim.moment.beat);
            anim.p=(index+anim.moment.progress)/count;
          }
        }
        if(elapsed>=anim.duration)completeAction();
        else {scene();lastPaint=now;}
      } else if(now-lastPaint>=50) {scene();lastPaint=now;}
      schedule();
    }
    function onDisplayChange() {
      cancelAnimationFrame(frameId);frameId=0;lastTime=null;
      if(reduced() || document.hidden)for(const effect of wrap.getAnimations?.({subtree:true})||[])effect.cancel();
      if(document.hidden || reduced())completeAction();
      scene();schedule();
    }
    function animate(event) {
      const h=battle.state.hero;
      const revive=h.phase>visualPhase || (!wasPhylactery && h.phylactery);
      visualPhase=h.phase;wasPhylactery=!!h.phylactery;
      if(disposed || document.hidden)return Promise.resolve();
      return new Promise(done=>{
        const unit=event.source==='hero'?h:battle.state.enemies.find(u=>u.id===event.source);
        const cmd=beforeAction?.commands.find(a=>a.name===event.action);
        const style=fx.profile(event,cmd||{},unit||{});
        const destinations=resolveContacts(event);
        const rogue=isThief(h);
        const thiefEvent=style.thief || rogue && event.targets.some(t=>t.text==='회피'||t.text==='분신'||t.kind==='counter');
        const timeline=thiefEvent?fx.hitTimeline(event):null;
        const steps=reduced()?[['hit',thiefEvent?170:105]]:['prepare','travel','hit','return'].map((key,i)=>
          [key,key==='hit'&&timeline?.duration?timeline.duration:revive&&key==='return'?Math.max(style.times[i],240):style.times[i]]);
        let report='';
        if(thiefEvent && timeline.beats.length){
          const words=timeline.beats.map(b=>receiptLabel(b.receipt));
          const pre=style.ambush?'기습 · ':style.execution?'처형 · ':'';
          report=event.action+'  '+pre+words.join(' / ');
          if(reduced()){actionReport.textContent=report;actionReport.hidden=false;}
        }
        anim={event,style,destinations,revive,steps,done,report,timeline,hitMs:0,hitStart:reduced()?0:steps[0][1]+steps[1][1],stage:steps[0][0],p:0,elapsed:0,duration:steps.reduce((n,s)=>n+s[1],0)};
        fxText.dataset.side=event.source==='hero'?'ally':'enemy';fxText.dataset.ultimate=String(!!event.ultimate);
        fxText.textContent=event.action;
        if(!reduced())fxText.animate?.([{opacity:.2},{opacity:1}],{duration:110,easing:'ease-out'});
        lastTime=performance.now();scene();schedule();
      });
    }
    function paintTargetPortrait(item){
      const sprite=art.get(item.artId);if(!sprite)return;
      const ctx=item.image.getContext('2d');
      const k=Math.min(40/sprite.width,39/sprite.height),w=Math.max(1,Math.round(sprite.width*k)),h=Math.max(1,Math.round(sprite.height*k));
      ctx.clearRect(0,0,44,44);ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round((44-w)/2),Math.round((44-h)/2),w,h);
      item.frame.dataset.loaded='true';
    }
    function updateTargets(s,active){
      const present=s.enemies.filter(e=>!e.withdrawn),keys=new Set(present.map(e=>e.id)),nodes=[];
      targetsBox.dataset.count=String(present.length);
      for(const enemy of present){
        const artId=enemy.monsterId||(enemy.conjured?'z6-3-n1':'');
        let v=targetViews.get(enemy.id);
        if(!v){
          const node=button('','bt-target'),frame=el('span','bt-target-face'),image=el('canvas');
          image.width=image.height=44;image.setAttribute('aria-hidden','true');frame.append(glyph('target'),image);
          const copy=el('span','bt-target-copy'),name=el('strong'),detail=el('small','bt-rank'),stacks=el('small','bt-stacks');
          const hp=el('span','bt-target-hp'),rail=el('i','bt-target-rail');
          copy.append(name,detail,stacks);node.append(frame,copy,hp,rail);node.dataset.target=enemy.id;
          node.onclick=()=>{if(!node.disabled){selected=enemy.id;refresh();}};
          v={node,frame,image,name,detail,stacks,hp,rail,artId,lastStacks:''};
          targetViews.set(enemy.id,v);paintTargetPortrait(v);
        }else if(artId!==v.artId){
          v.artId=artId;delete v.frame.dataset.loaded;v.image.getContext('2d').clearRect(0,0,44,44);paintTargetPortrait(v);
        }
        v.node.disabled=!enemy.hp||!active;v.node.dataset.defeated=String(!enemy.hp);
        v.node.setAttribute('aria-pressed',String(enemy.id===selected));
        writeText(v.name,enemy.name);writeText(v.detail,[enemy.row?'후열':'전열',ranked[enemy.rank]||'',labels[enemy.element]||enemy.element||'',enemy.phase?enemy.phase+'페이즈':''].filter(Boolean).join(' · '));
        writeText(v.hp,enemy.hp+' / '+enemy.maxHp);v.rail.style.width=(100*enemy.hp/enemy.maxHp)+'%';
        const stacks=isThief(s.hero)?stackTypes.filter(([key])=>enemy[key]>0):[];
        const signature=stacks.map(([key])=>key+enemy[key]).join('|');
        if(v.lastStacks!==signature){
          v.stacks.replaceChildren(...stacks.map(([id,label])=>el('span','bt-stack '+id,label+' '+enemy[id])));
          v.lastStacks=signature;
        }
        nodes.push(v.node);
      }
      for(const key of targetViews.keys())if(!keys.has(key))targetViews.delete(key);
      orderChildren(targetsBox,nodes);
    }
    function updateVitals(s){
      const h=s.hero,rogue=isThief(h),gauges=[];
      function gauge(id,label,now,max,kind=id) {
        if(!meterViews.has(id))meterViews.set(id,meter(kind));
        const v=meterViews.get(id);v.update(label,now,max,reduced());gauges.push(v.wrap);
      }
      if(portrait.dataset.job!==h.jobId){
        portrait.dataset.job=h.jobId;portrait.hidden=false;portrait.src='game/art/portraits/'+encodeURIComponent(h.jobId)+'.webp';
      }
      writeText(jobName,global.CaladorCombat.jobs[h.jobId].name);writeText(heroName,h.name||'모험가');
      jobName.hidden=jobName.textContent===heroName.textContent;
      gauge('hp','체력',h.hp,h.maxHp);
      if(h.maxMp)gauge('mp','마나',h.mp,h.maxMp);
      else if(rogue)gauge('energy','기력',h.energy,h.maxEnergy||100);
      else gauge('power',h.jobId==='dullahan'?'마기':'신성력',h.power,100,'mp');
      gauge('ult','궁극기 '+battle.gauge()+'%',h.ult,h.ultCost);
      if(h.phase===3 && h.head)gauge('head','후방 머리',h.head.hp,h.head.maxHp,'hp');
      orderChildren(meterBox,gauges);
      comboRow.hidden=!rogue;
      if(rogue) {
        const aim=s.enemies.find(e=>e.id===selected),count=Math.min(5,Math.max(0,aim?.markStacks||0));
        comboPips.setAttribute('aria-label',count+' / 5');comboPips.title=(aim?.name||'대상')+' · '+count+' / 5';
        [...comboPips.children].forEach((dot,i)=>dot.classList.toggle('filled',i<count));
      }
      const state=[h.isStealthed?'은신'+(h.stealthTurns?' '+h.stealthTurns+'턴':''):'',h.cloneCount?'분신 '+h.cloneCount+'체':''].filter(Boolean);
      const extra=[h.shield?'보호막 '+h.shield:'',h.temp?'임시 스탯 +'+h.temp:'',h.runes?.length?'각인 '+h.runes.length:'',
        h.jobId==='spirit'?'계약 정령 '+h.spiritGrade+'등급':''].filter(Boolean);
      const phase=h.phase===3&&h.head?'본체 무적 · 재사용 즉시 '+h.noCooldownTurns+'턴':h.phase===2?'2단계 · 방어 0 · 행동 최우선':'';
      for(const [node,txt] of [[rogueState,state.join(' · ')],[phaseState,phase],[extraState,extra.join(' · ')]]){writeText(node,txt);node.hidden=!txt;}
    }
    function updateLog(lines){
      const text=lines.slice(-5).reverse(),signature=JSON.stringify(text);
      logPanel.hidden=!text.length && actionReport.hidden;
      if(signature===logSignature)return;
      const available=[...logList.children];
      const nodes=text.map(line=>{
        const i=available.findIndex(n=>n.textContent===line);if(i>=0)return available.splice(i,1)[0];
        return el('li','',line);
      });
      orderChildren(logList,nodes);logSignature=signature;
    }
    function updateCommands(h,active){
      const cmds=battle.commands(),nodes=[];
      for(const a of cmds){
        let v=actionViews.get(a.id);
        if(!v){
          const node=button('','bt-action'+(a.ult?' bt-ultimate':'')),name=el('strong'),hint=el('small');
          const badge=el('span','bt-action-sigil'),copy=el('span','bt-action-copy');
          if(a.spell && global.CaladorSpellIcons){node.classList.add('bt-spell');badge.append(global.CaladorSpellIcons.icon(a.id,26));}
          else badge.append(glyph(actionGlyph(a)));
          copy.append(name,hint);node.append(badge,copy);node.dataset.action=a.id;
          v={node,name,hint,description:''};actionViews.set(a.id,v);
          node.onfocus=node.onmouseenter=()=>{if(v.description)writeText(help,v.description);};
          node.onclick=e=>{
            if(node.disabled)return;
            if(e.detail===0)pendingFocus=a.id;
            battle.act(a.id,selected);
          };
        }
        v.node.disabled=!active||!a.enabled;v.node.dataset.ready=String(a.ult && a.enabled);
        v.description=a.description||'';v.node.title=v.description;
        const sub=a.reason||(a.mpCost?'MP '+a.mpCost:a.energyCost?(isThief(h)?'기력 ':a.holy?'신성력 ':'마기 ')+a.energyCost:
          a.ult?'100% 충전':a.cd?'재사용 '+a.cd+'턴':a.id==='guard'?'피해 48% 경감':a.id==='basic'?(isThief(h)?'기력 +15':'충전 +20'):a.charge?'충전 +'+a.charge:'');
        writeText(v.name,a.name);writeText(v.hint,sub);nodes.push(v.node);
      }
      orderChildren(buttons,nodes);
      if(active && pendingFocus){
        if(document.activeElement===document.body || buttons.contains(document.activeElement)){
          (actionViews.get(pendingFocus)?.node.matches(':enabled')?actionViews.get(pendingFocus).node:buttons.querySelector(':enabled'))?.focus({preventScroll:true});
        }
        pendingFocus='';
      }
    }
    function showResult(s){
      if(rewardShown===s.outcome)return;
      rewardShown=s.outcome;
      const result=battle.result(),enc=options.encounter||{};
      writeText(turnText,outcomeNames[s.outcome]);commandNote.textContent='';help.textContent='';
      if(s.outcome==='victory' && !enc.trainingId){
        const kills=result.stats?.kills||[],peaceful=result.stats?.dragonChoice==='contract';
        const earned=kills.reduce((n,k)=>n+(Number(k.exp)||0),0);
        const xp=options.player?.levelLocked?0:peaceful?earned:result.xp;
        const gold=peaceful?Math.round(earned*.16):result.gold;
        const entries=[['경험치',xp,'crest'],['골드',gold,'coin']];
        for(const [label,n,icon] of entries) {
          const cell=el('div','bt-reward'),text=el('div');text.append(el('small','',label),el('b','','+'+n));cell.append(glyph(icon),text);rewards.append(cell);
        }
        rewards.hidden=false;
      }
      const back=button('거점으로 돌아가기  →','bt-return');
      back.onclick=()=>{if(finished)return;finished=true;options.onFinish?.(battle.result());};
      buttons.replaceChildren(back);if(pendingFocus){back.focus({preventScroll:true});pendingFocus='';}
    }
    targetsBox.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      const choices=[...targetsBox.querySelectorAll('button:enabled')],index=choices.indexOf(document.activeElement);
      if(index<0)return;
      e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?choices.length-1:(index+(e.key==='ArrowRight'?1:-1)+choices.length)%choices.length;
      choices[next].click();choices[next].focus({preventScroll:true});
    };
    function refresh() {
      if(!battle||disposed)return;
      const s=battle.state,h=s.hero,active=s.phase==='INPUT_WAIT'&&!battle.busy;
      if(s.phase==='ACTION_RESOLVE'){
        const enemy=s.enemies.find(e=>e.id===s.activeId);
        beforeAction={health:healthSnapshot(s),commands:enemy?[battle.intent(enemy,false)]:battle.commands()};
      }
      if(!s.enemies.some(e=>e.id===selected&&e.hp&&!e.withdrawn))selected=s.enemies.find(e=>e.hp&&!e.withdrawn)?.id||'enemy-0';
      wrap.dataset.outcome=s.outcome||'';commandCard.dataset.active=String(active);
      selectedTag.dataset.side=s.outcome|| (s.activeId==='hero'?'ally':'enemy');
      writeText(roundTag,'라운드 '+Math.max(1,s.round));
      writeText(selectedTag,s.outcome?outcomeNames[s.outcome]:s.activeId==='hero'?'아군 행동':'상대 행동');
      exit.disabled=!active;
      updateTargets(s,active);updateVitals(s);updateLog(s.log);
      if(s.outcome){showResult(s);scene();return;}
      const enemy=s.enemies.find(e=>e.id===selected);
      writeText(commandNote,enemy?'다음 행동 · '+battle.intent(enemy).name+(enemy.shield?'  |  보호막 '+enemy.shield:'')+
        (enemy.relic?'  |  성물함 '+enemy.relic:'')+(enemy.sealThrough>=h.turns?'  |  궁극기 봉인':''):'');
      updateCommands(h,active);
      if(!active)writeText(help,s.last?.action||'');
      else if((!lastReady && !buttons.contains(document.activeElement)) || !help.textContent || help.textContent===s.last?.action)
        writeText(help,s.enemies.length>1?'대상을 선택한 뒤 행동하세요.':'');
      lastReady=active;scene();
    }
    battle=global.CaladorCombat.create({...options,animate,update:refresh});
    if(isThief(battle.state.hero))loadArt('game/art/portraits/'+encodeURIComponent(battle.state.hero.jobId)+'.webp').then(img=>{if(!disposed)cutinPortrait=img;});
    global.CaladorActors?.load?.(battle.state.hero.jobId)?.then(()=>{if(!disposed)scene();});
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
