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
    const kind=enemy.kind;
    return {wolf:'wolf',dragon:'dragon',training:'training',lich:'lich',demon:'black',vampire:'hell',golem:'bastion',boss:'death',
      elementGuardian:'elementalMaster',abyssLord:'demonContractor',holyGuardian:'crusader',spiritGuardian:'spirit'}[kind] || 'boar';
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
    const overlay=bg.createLinearGradient(0,65,0,H);overlay.addColorStop(0,'rgba(13,21,29,.08)');overlay.addColorStop(1,'rgba(15,22,27,.38)');
    bg.fillStyle=overlay;bg.fillRect(0,0,W,H);
    let battle,frameId=0,disposed=false,finished=false,selected='enemy-0',anim=null,settle=null;
    const reduced=global.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const sceneState=()=>battle?.state;
    function position(id) {
      if(id==='hero') return {x:151,y:183};
      if(id==='rearHead') return {x:103,y:163};
      const i=Number(id.split('-')[1]) || 0;
      if((battle?.state.enemies.length||1)===1) return {x:324,y:177};
      const spots=[[293,188],[344,160],[377,197],[402,150]];
      return {x:spots[i%4][0],y:spots[i%4][1]};
    }
    function marker(x,y,color) {
      c.fillStyle=color;for(const [dx,dy,w,h] of [[-11,0,5,1],[-8,2,16,1],[7,0,5,1],[-13,-2,2,1],[12,-2,2,1]]) c.fillRect(x+dx,y+dy,w,h);
    }
    function scene() {
      const s=sceneState();if(!s) return;
      const fx=anim?.event, stage=anim?.stage || 'idle',p=anim?.p || 0;
      c.save();c.clearRect(0,0,W,H);
      if(stage==='hit' && !reduced) c.translate(Math.round(Math.sin(p*23)*1.8),0);
      c.drawImage(landscape,0,0);
      if(fx?.ultimate && ['prepare','travel','hit'].includes(stage)) {c.fillStyle='rgba(13,10,32,.40)';c.fillRect(0,0,W,H);}
      const actors=[...s.enemies.filter(e=>e.hp || fx?.targets.some(t=>t.id===e.id)),s.hero];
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
          phase:isHero?phase:1,frame:stage==='idle'?0:stage==='hit'?.62:Math.max(.05,p),spiritGrade:isHero?s.hero.spiritGrade:0};
        if(isHero) {
          actorOpts.spirit=s.hero.spirit;actorOpts.dragonForm=valueMark(s.hero,'dragonForm')?'drake':valueMark(s.hero,'transform')?'blessed':null;
        }
        if(job==='training') dummy(c,Math.round(x),Math.round(y));
        else if(global.CaladorField?.drawActor) global.CaladorField.drawActor(c,job,Math.round(x),Math.round(y),actorOpts);
        else dummy(c,Math.round(x),Math.round(y));
        if(u.shield) {c.strokeStyle='#b4e1ed';c.setLineDash([3,3]);c.strokeRect(x-13,y-40,27,42);c.setLineDash([]);}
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
      const controls=s.enemies.map(enemy=>{
        const b=button('','bt-target');b.disabled=!enemy.hp || !active;
        b.setAttribute('aria-pressed',String(enemy.id===selected));b.append(el('strong','',enemy.name),el('span','',enemy.hp+' / '+enemy.maxHp));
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
      commandNote.textContent=enemy && (enemy.turns+1)%3===0?'상대가 강한 일격을 준비합니다.':'';
      const list=battle.commands();
      buttons.replaceChildren(...list.map(a=>{
        const b=button('','bt-action'+(a.ult?' bt-ultimate':''));b.dataset.action=a.id;b.disabled=!active || !a.enabled;
        const sub=a.reason || (a.mpCost?'MP '+a.mpCost:a.energyCost?(a.holy?'신성력 ':'마기 ')+a.energyCost:a.ult?'100% 충전':a.cd?'재사용 '+a.cd+'턴':a.id==='guard'?'피해 48% 경감':a.id==='basic'?'충전 +20':a.charge?'충전 +'+a.charge:'');
        b.append(el('strong','',a.name),el('small','',sub));if(a.description) b.title=a.description;
        b.onfocus=b.onmouseenter=()=>{if(a.description) help.textContent=a.description;};
        b.onclick=()=>{if(active && a.enabled) battle.act(a.id,selected);};return b;
      }));
      if(!active) help.textContent=s.last?.action || '';
      else if(!help.textContent || help.textContent===s.last?.action) help.textContent=s.enemies.length>1?'대상을 선택한 뒤 행동하세요.':'';
      scene();
    }
    battle=global.CaladorCombat.create({...options,animate,update:refresh});
    exit.onclick=()=>{if(battle.retreat()) refresh();};
    refresh();battle.start();
    return {battle,destroy() {
      if(disposed) return;
      disposed=true;battle.dispose();cancelAnimationFrame(frameId);
      if(settle) {settle();settle=null;}root.replaceChildren();
    }};
  }
  global.CaladorBattleView={mount};
})(globalThis);
