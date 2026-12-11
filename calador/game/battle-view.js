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
    let battle,frameId=0,idleFrame=0,disposed=false,finished=false,selected='enemy-0',anim=null,settle=null,idleNow=0;
    const art=new Map();
    const zone=options.encounter?.zoneId;
    if(typeof zone==='string' && /^\d+-\d+$/.test(zone)) loadArt('game/art/zones/'+zone+'.webp').then(img=>{
      if(!img || disposed)return;
      const scale=Math.max(W/img.width,H/img.height),rw=Math.round(W/scale),rh=Math.round(H/scale);
      bg.imageSmoothingEnabled=false;bg.drawImage(img,Math.floor((img.width-rw)/2),Math.floor((img.height-rh)/2),rw,rh,0,0,W,H);
      shade(true);scene();
    });
    for(const template of options.encounter?.enemies || []) {
      const id=template.monsterId;
      if(!id)continue;
      if(template.isBoss || template.rank==='boss') {
        loadArt('game/art/bosses/'+encodeURIComponent(id)+'.webp').then(img=>{if(img && !disposed){art.set(id,img);scene();}});
      } else if(global.CaladorBestiary?.has(id)) {
        global.CaladorBestiary.ready(id).then(()=>{if(!disposed)scene();});
      }
    }
    const reduced=global.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const sceneState=()=>battle?.state;
    function position(id) {
      if(id==='hero') return {x:151,y:183};
      if(id==='rearHead') return {x:103,y:163};
      const all=battle?.state.enemies || [],unit=all.find(e=>e.id===id);
      if(all.length<=1 || !unit)return {x:324,y:177};
      const lane=all.filter(e=>e.row===unit.row), slot=lane.indexOf(unit);
      const x=(unit.row?362:286)+(slot%2)*27+Math.floor(slot/2)*18;
      return {x,y:Math.round(179+(slot-(lane.length-1)/2)*Math.min(29,83/Math.max(1,lane.length-1)))};
    }
    function marker(x,y,color) {
      c.fillStyle=color;for(const [dx,dy,w,h] of [[-11,0,5,1],[-8,2,16,1],[7,0,5,1],[-13,-2,2,1],[12,-2,2,1]]) c.fillRect(x+dx,y+dy,w,h);
    }
    function illustratedEnemy(unit,x,y,isSource,isHurt,stage,p) {
      const sprite=art.get(unit.monsterId);
      const troopArt=!sprite && global.CaladorBestiary?.has(unit.monsterId);
      if(!sprite && !troopArt)return false;
      const large=!!sprite;
      const solo=battle.state.enemies.filter(e=>e.hp && !e.withdrawn).length===1;
      const size=large?(solo?92:72):unit.isGuardian || unit.rank==='elite'?54:46;
      const levitates=['arcaneReflect','rotatingShield','akashicTrial','stellarSeal','archlichGauge','primalElements','chaosPhases','timeWarp','lightKing','darkKing'].includes(unit.patternId);
      const breathe=reduced?0:Math.sin(idleNow/315+unit.index*1.7);
      const lift=levitates?3+Math.round(breathe*1.5):0;
      const recoil=isHurt&&!reduced?Math.round((1-p)*3):0;
      const pose=isSource && !reduced ? (stage==='prepare'?-p:stage==='travel'?p:stage==='hit'?1:stage==='return'?1-p:0) : 0;
      c.save();c.translate(Math.round(x),Math.round(y));
      c.fillStyle=levitates?'#19263250':'#19263282';c.beginPath();c.ellipse(0,1,Math.round(size*.24),large?5:3,0,0,Math.PI*2);c.fill();
      c.translate(recoil,-lift-Math.round(Math.max(0,breathe)));
      if(pose)c.transform(1,0,-.035*pose,1,0,0);
      if(isHurt && p<.63)c.filter='brightness(1.5) saturate(.65)';
      let drawn=true;
      if(sprite) {
        const ratio=Math.min(size/sprite.width,size/sprite.height),sw=Math.max(1,Math.round(sprite.width*ratio)),sh=Math.max(1,Math.round(sprite.height*ratio));
        c.drawImage(sprite,-Math.floor(sw/2),-sh,sw,sh);
      } else drawn=global.CaladorBestiary.draw(c,unit.monsterId,0,0,{width:size,height:size,flip:false});
      c.restore();return drawn;
    }
    function scene() {
      const s=sceneState();if(!s) return;
      const fx=anim?.event, stage=anim?.stage || 'idle',p=anim?.p || 0;
      c.save();c.clearRect(0,0,W,H);
      if(stage==='hit' && !reduced) c.translate(Math.round(Math.sin(p*23)*1.8),0);
      c.drawImage(landscape,0,0);
      if(fx?.ultimate && ['prepare','travel','hit'].includes(stage)) {c.fillStyle='rgba(13,10,32,.40)';c.fillRect(0,0,W,H);}
      const actors=[...s.enemies.filter(e=>!e.withdrawn && (e.hp || fx?.targets.some(t=>t.id===e.id))),s.hero];
      actors.sort((a,b)=>position(a.id).y-position(b.id).y);
      for(const u of actors) {
        let {x,y}=position(u.id);const isHero=u===s.hero, source=fx?.source===u.id, hurt=stage==='hit' && fx?.targets.some(t=>t.id===u.id);
        const dir=isHero?1:-1, phase=s.hero.phase;
        if(source && !reduced && !fx.magic) {
          const dest=position(fx.targets[0]?.id || (isHero?selected:'hero'));
          const dist=(dest.x-x)*.62;
          if(stage==='prepare') x-=Math.round(2*p*dir);
          if(['travel','hit','return'].includes(stage)) x+=Math.round(dist*(stage==='travel'?p:stage==='return'?1-p:1));
        }
        if(!isHero && u.id===selected && u.hp) marker(x,y+2,'#ffe1a2');
        const job=isHero?u.jobId:targetSprite(u);
        const actorOpts={scale:1,facing:isHero?'right':'left',pose:hurt?'hurt':source?(fx.ultimate?'ultimate':fx.magic?'skill':'attack'):'idle',
          phase:isHero?phase:1,frame:stage==='idle'?(reduced?0:(idleNow/950)%1):stage==='hit'?.62:Math.max(.05,p),spiritGrade:isHero?s.hero.spiritGrade:0};
        if(isHero) {
          actorOpts.spirit=s.hero.spirit;actorOpts.form=valueMark(s.hero,'dragonForm')?'drake':valueMark(s.hero,'transform')?'blessed':'';
        }
        if(!isHero && illustratedEnemy(u,x,y,source,hurt,stage,p)) { /* drawn with original monster artwork */ }
        else if(job==='training') dummy(c,Math.round(x),Math.round(y));
        else if(!isHero && fieldMonster(c,job,u,Math.round(x),Math.round(y),actorOpts.pose)) { /* fully drawn */ }
        else if(global.CaladorField?.drawActor) global.CaladorField.drawActor(c,job,Math.round(x),Math.round(y),actorOpts);
        else dummy(c,Math.round(x),Math.round(y));
        if(u.shield) {
          const size=art.has(u.monsterId)?(actors.length===2?87:67):isHero?39:46;
          const cx=Math.round(x),cy=Math.round(y-size*.48);
          for(let i=0;i<35;i++) {
            const a=i*Math.PI*2/35+idleNow*.00015;
            c.fillStyle=i%5===0?'#d4f7f6b8':'#9ac6de80';
            c.fillRect(Math.round(cx+size*.45*Math.cos(a)),Math.round(cy+size*.55*Math.sin(a)),i%5===0?2:1,1);
          }
        }
        if(isHero && phase===3) {
          const head=position('rearHead');c.fillStyle='#bc9ace';
          for(let k=0;k<11;k++) c.fillRect(head.x+4*k,head.y-10+Math.round(k*1.3),1,1);
          global.CaladorField?.drawActor?.(c,job,head.x,head.y,{...actorOpts,rearHead:true});
        }
      }
      if(fx && (stage==='travel' || stage==='hit')) {
        const origin=position(fx.source), targets=fx.targets.length?fx.targets:[{id:fx.source}];
        const color=elements[fx.category] || (fx.ultimate?'#ffcf78':'#f8dfad');
        for(const target of targets) {
          const point=position(target.id);
          if(stage==='travel' && fx.magic) {
            const tx=Math.round(origin.x+(point.x-origin.x)*p),ty=Math.round(origin.y-25+(point.y-origin.y)*p-15*Math.sin(p*Math.PI));
            c.fillStyle=color;c.fillRect(tx-3,ty-1,7,3);c.fillRect(tx-1,ty-3,3,7);
          } else if(stage==='hit') {
            c.fillStyle=color;
            for(let j=0;j<9;j++) {const angle=j*Math.PI*2/9,r=4+p*(fx.ultimate?23:13);c.fillRect(point.x+roundCos(angle,r),point.y-23+roundSin(angle,r),j%3===0?3:2,2);}
          }
        }
      }
      c.restore();
    }
    function valueMark(u,key) {return u.marks.some(item=>item.values[key]);}
    function roundCos(a,r) {return Math.round(Math.cos(a)*r);}
    function roundSin(a,r) {return Math.round(Math.sin(a)*r);}
    function idleTick(now) {
      if(disposed || reduced)return;
      if(!document.hidden && !anim && now-idleNow>110) {idleNow=now;scene();}
      idleFrame=requestAnimationFrame(idleTick);
    }
    function animate(event) {
      if(disposed) return Promise.resolve();
      return new Promise(resolve=>{
        settle=resolve;
        const steps=reduced?[['hit',100]]:[['prepare',95],['travel',145],['hit',100],['return',135]];
        let i=0,begin=performance.now();
        const tick=now=>{
          if(disposed) return;
          const [stage,time]=steps[i],p=Math.min(1,(now-begin)/time);
          anim={event,stage,p};scene();
          const hitText=event.targets.map(t=>t.text || (t.crit?'치명 ':'')+t.damage).join(' · ');
          fxText.textContent=stage==='hit'?(hitText || event.action):'';
          if(p===1) {
            i++;begin=now;
            if(i===steps.length) {anim=null;settle=null;fxText.textContent='';scene();resolve();return;}
          }
          frameId=requestAnimationFrame(tick);
        };
        frameId=requestAnimationFrame(tick);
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
    refresh();battle.start();if(!reduced)idleFrame=requestAnimationFrame(idleTick);
    return {battle,destroy() {
      if(disposed) return;
      disposed=true;battle.dispose();cancelAnimationFrame(frameId);cancelAnimationFrame(idleFrame);
      if(settle) {settle();settle=null;}root.replaceChildren();
    }};
  }
  global.CaladorBattleView={mount};
})(globalThis);
