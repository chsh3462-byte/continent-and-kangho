// The journal samples the same painted poses and effects as the battle renderer.
// Opening it does not create a campaign, spend energy, or resolve a combat turn.
(() => {
  'use strict';
  const roles=globalThis.CaladorThiefCombat.jobs;
  const actors=globalThis.CaladorActors, fx=globalThis.CaladorBattleEffects;
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const back=new Image();
  let dialog,canvas,jobSelect,motionSelect,facing,zoom,play,detail,ctx;
  let frameId=0,start=0,serial=0,playing=false,profile=null,command=null,sampled=null;
  let portrait,career,passive,trait,charge,scrub,phaseText,stageArt;
  function build(){
    dialog=document.createElement('dialog');
    dialog.className='thief-preview';
    dialog.setAttribute('aria-labelledby','thief-preview-title');
    dialog.innerHTML=`<div class="modal-head"><h2 id="thief-preview-title">도적 동작 미리보기</h2><button type="button" data-close aria-label="닫기">×</button></div>
      <div class="thief-preview-body"><aside class="thief-dossier"><label>직업<select data-job></select></label>
        <div class="thief-portrait"><img data-portrait alt=""></div><p class="thief-career" data-career></p>
        <h3 data-passive></h3><p class="thief-trait" data-trait></p><p class="thief-charge" data-charge></p></aside>
        <div class="thief-stage-panel"><div class="thief-stage-art"><canvas width="480" height="224" role="img" aria-label="선택한 도적의 픽셀 동작"></canvas></div>
        <div class="thief-controls"><label>동작<select data-motion></select></label>
        <label>방향<select data-facing><option value="right">오른쪽</option><option value="left">왼쪽</option></select></label>
        <label>확대<select data-zoom><option value="1">1배</option><option value="2" selected>2배</option><option value="3">3배</option></select></label>
        <p class="thief-move-detail" data-detail></p>
        <label class="thief-scrubber"><span>동작 구간 <output data-phase></output></span><input data-scrub type="range" min="0" max="100" value="0" aria-label="동작 구간"></label>
        <button type="button" class="gold-button" data-play>동작 재생</button></div></div></div>`;
    document.body.append(dialog);
    const pick=selector=>dialog.querySelector(selector);
    canvas=pick('canvas');ctx=canvas.getContext('2d');jobSelect=pick('[data-job]');motionSelect=pick('[data-motion]');
    facing=pick('[data-facing]');zoom=pick('[data-zoom]');play=pick('[data-play]');detail=pick('[data-detail]');
    portrait=pick('[data-portrait]');career=pick('[data-career]');passive=pick('[data-passive]');
    trait=pick('[data-trait]');charge=pick('[data-charge]');phaseText=pick('[data-phase]');scrub=pick('[data-scrub]');stageArt=pick('.thief-stage-art');
    scrub.addEventListener('input',()=>{
      if(scrub.disabled)return;
      playing=false;cancelAnimationFrame(frameId);sampled=Number(scrub.value)/100;paint(performance.now());
    });
    for(const def of Object.values(roles))jobSelect.add(new Option(def.name,def.id));
    jobSelect.addEventListener('change',selectRole);
    motionSelect.addEventListener('change',selectMotion);
    for(const control of [facing,zoom])control.addEventListener('change',()=>paint(performance.now()));
    play.addEventListener('click',startMotion);
    pick('[data-close]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{serial++;playing=false;cancelAnimationFrame(frameId);});
    back.onload=()=>{if(dialog.open)paint(performance.now());};
    back.src='game/art/hubs/guild.webp';
  }
  function selectRole(){
    const role=roles[jobSelect.value],rank=globalThis.CaladorAdvancement?.thiefJobsData?.[role.id];
    portrait.src='game/art/portraits/'+role.id+'.webp';
    career.textContent=rank?(rank.hidden?'히든 전직':'Lv.'+rank.level+' 전직'):'';
    passive.textContent=role.passiveName;trait.textContent=role.passiveDescription;charge.textContent='궁극기 충전 '+role.cost+' pt';
    if(!media.matches)stageArt.animate?.([{opacity:.64},{opacity:1}],{duration:200,easing:'ease-out'});
    motionSelect.replaceChildren(new Option('대기','idle'),new Option('이동','walk'),new Option('일반 공격','attack'));
    for(const ability of [...role.skills,role.ultimate])motionSelect.add(new Option(ability.name,ability.id));
    selectMotion();
  }
  function selectMotion(){
    const role=roles[jobSelect.value],motion=motionSelect.value;
    command=[...role.skills,role.ultimate].find(a=>a.id===motion)||null;
    detail.textContent=command?command.description+(command.energyCost?' · 기력 '+command.energyCost:'')+(command.cd?' · 재사용 '+command.cd+'턴':''):
      motion==='attack'?'기본 공격 적중 시 기력 +15':motion==='walk'?'이동 보폭과 망토의 움직임':'대기 자세';
    canvas.setAttribute('aria-label',role.name+' · '+motionSelect.selectedOptions[0].text);
    const id=++serial;
    const poses=['idle','attack','skill'].map(p=>actors.load(role.id,p));
    play.disabled=true;scrub.disabled=true;playing=false;sampled=0;cancelAnimationFrame(frameId);
    paint(performance.now());
    Promise.all(poses).then(plates=>{
      if(id!==serial||!dialog.open)return;
      if(!plates[0]){detail.textContent+=' · 기본 캐릭터로 표시 중';}
      play.disabled=false;scrub.disabled=false;startMotion();
    });
  }
  function startMotion(){
    cancelAnimationFrame(frameId);
    const style=command?.thiefStyle||'dash';
    const supportive=command && !command.mult && ['stealth','evade','decoy'].includes(style);
    profile=fx.profile({action:command?.name||'단검 공격',ultimate:!!command?.ult,
      thief:{style},targets:supportive?[]:[{id:'dummy',damage:1}]},command||{},{jobId:jobSelect.value});
    start=performance.now();sampled=media.matches?(['idle','walk'].includes(motionSelect.value)?0:.56):null;
    playing=!media.matches;tick(start);
  }
  function tick(now){
    if(!dialog.open)return;
    paint(now);
    if(playing&&!document.hidden)frameId=requestAnimationFrame(tick);
  }
  media.addEventListener?.('change',()=>{if(dialog?.open&&!play.disabled)startMotion();});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&dialog?.open&&playing){cancelAnimationFrame(frameId);tick(performance.now());}
  });
  function paint(now){
    const w=canvas.width,h=canvas.height,id=jobSelect.value,scale=Number(zoom.value);
    const rtl=facing.value==='left',dir=rtl?-1:1,base=rtl?w-125:125,post=rtl?84:w-84;
    const floor=204,red=media.matches,elapsed=Math.max(0,now-start);
    const selected=motionSelect.value,loop=['idle','walk'].includes(selected);
    const cast=!!command,period=command?.ult?1620:1090,progress=Math.min(1,elapsed/period);
    const active=!loop&&(sampled!==null||playing&&progress<1),phase=active?(sampled??progress):0;
    let pose=loop?selected:active?(cast?(command.ult?'ultimate':'skill'):'attack'):'idle';
    if(!loop&&progress>=1&&sampled===null)playing=false;
    if(loop&&red)playing=false;
    const stage=phase<.26?'prepare':phase<.53?'travel':phase<.75?'hit':'return';
    const part=stage==='prepare'?phase/.26:stage==='travel'?(phase-.26)/.27:stage==='hit'?(phase-.53)/.22:(phase-.75)/.25;
    const position=sampled??(loop?(elapsed%(selected==='walk'?620:2680))/(selected==='walk'?620:2680):progress);
    if(document.activeElement!==scrub || sampled!==null)scrub.value=String(Math.round(position*100));
    const caption=loop?(selected==='idle'?'대기':'이동'):!active?'완료':({prepare:'준비',travel:'접근',hit:'타격',return:'복귀'})[stage];
    if(phaseText.textContent!==caption)phaseText.textContent=caption;
    const advance=active&&profile?.melee&&!red?(stage==='travel'?part:stage==='hit'?1:stage==='return'?1-part:0):0;
    const x=base+(post-base-dir*scale*19)*advance,src={x:x+dir*scale*9,y:floor-scale*25,ground:floor,dir,scale:1,seed:0,radius:14};
    const dst=profile?.self?src:{x:post,y:floor-35,ground:floor,dir:-dir,scale:1,seed:0,radius:13};
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.fillStyle='#27333a';ctx.fillRect(0,0,w,h);
    if(back.complete&&back.naturalWidth){
      const fit=Math.max(w/back.naturalWidth,h/back.naturalHeight),sw=w/fit,sh=h/fit;
      ctx.drawImage(back,(back.naturalWidth-sw)/2,(back.naturalHeight-sh)/2,sw,sh,0,0,w,h);
    }
    ctx.fillStyle='rgba(19,23,35,.24)';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#3c3029';ctx.fillRect(post-3,floor-51,6,52);
    for(const [r,color] of [[16,'#453731'],[14,'#c6a467'],[10,'#764d46'],[6,'#ddbd7e'],[3,'#8e4c4b']]){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(post,floor-36,r,0,Math.PI*2);ctx.fill();
    }
    const opts={pose,facing:facing.value,scale,timeMs:red?0:elapsed,reducedMotion:red,actionName:command?.name,
      technique:profile?.technique};
    if(!loop)opts.frame=phase;
    else if(sampled!==null){opts.frame=sampled;opts.timeMs=sampled*(selected==='walk'?620:2680);}
    if(active&&profile?.thiefStyle==='decoy'&&!red){
      ctx.save();ctx.globalAlpha=.38;
      actors.draw(ctx,id,x-dir*scale*15,floor-4,{...opts,shadow:false});ctx.restore();
    }
    if(active&&profile?.thiefStyle==='stealth')ctx.globalAlpha=.62;
    actors.draw(ctx,id,x,floor,opts);ctx.globalAlpha=1;
    if(active&&profile&&!red){
      fx.emitter(ctx,profile,src,stage,part);
      if(profile.melee)fx.weapon(ctx,profile,src,dst,stage,part);
      fx.cast(ctx,profile,src,dst,stage,part,false);
    }
    ctx.restore();
  }
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-thief-preview]'))return;
    if(!dialog)build();
    if(!dialog.open){dialog.showModal();selectRole();}
  });
})();
