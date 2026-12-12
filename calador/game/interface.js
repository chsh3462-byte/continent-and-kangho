'use strict';
(() => {
  const C=CaladorCampaign, A=CaladorAdvancement;
  const $=id=>document.getElementById(id);
  let run, persisted=true;
  try{run=C.load();}catch{run=C.create();persisted=false;}
  const p=run.player, pr=run.progress, modal=$('panel'), body=$('panelBody');
  let field, atlas, battle, battlePixels, book, section='', noticeTimer;
  let lastView=null,opener=null;
  const dialogNotice=document.createElement('div');
  dialogNotice.className='journal-notice';dialogNotice.setAttribute('role','status');
  modal.append(dialogNotice);modal.setAttribute('aria-labelledby','panelTitle');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(new URL(location.href).hostname==='calador.local')document.body.classList.add('desktop');
  // Use whole device pixels where the scene fits. A narrow viewport must still
  // show the front rank's feet and the back rank's heads in the same shot.
  function snapScene(canvas) {
    const frame=canvas.parentElement;
    function resize() {
      const dpr=window.devicePixelRatio || 1, w=frame.clientWidth, h=frame.clientHeight;
      if(!w || !h)return;
      const fit=Math.min(w*dpr/canvas.width,h*dpr/canvas.height);
      canvas.style.setProperty('--atlas-w',Math.round(canvas.width*fit)/dpr+'px');
      const nearest=Math.max(1,Math.round(fit));
      const scale=Math.abs(nearest-fit)<=fit*.055 ? nearest : fit;
      const width=Math.round(canvas.width*scale), height=Math.round(canvas.height*scale);
      canvas.style.setProperty('--art-w',width/dpr+'px');
      canvas.style.setProperty('--art-h',height/dpr+'px');
      canvas.style.setProperty('--art-x',Math.round((w*dpr-width)/2)/dpr+'px');
      canvas.style.setProperty('--art-y',Math.round((h*dpr-height)/2)/dpr+'px');
    }
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(frame);
    window.addEventListener('resize',resize);
    return ()=>{observer.disconnect();window.removeEventListener('resize',resize);};
  }
  function notify(message){
    const target=modal.open?dialogNotice:$('notice');
    $('notice').textContent='';dialogNotice.textContent='';target.textContent=message;
    if(!motion.matches)target.animate?.([{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:170,easing:'ease-out'});
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{target.textContent='';},4000);
  }
  function commit(){
    if(!persisted) return;
    try{C.save(run);}catch{persisted=false;}
    $('saveStatus').textContent=persisted?'이 기기에 자동 저장':'저장 공간을 사용할 수 없음';
  }
  function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function button(label,fn,enabled=true){
    const b=node('button','modal-action',label);b.type='button';b.disabled=!enabled;b.addEventListener('click',fn);return b;
  }
  function block(title,description){
    const box=node('section','panel-section');box.append(node('h3','',title));
    if(description)box.append(node('p','',description));body.append(box);return box;
  }
  function portraitUrl(id){return "game/art/portraits/"+(({cadet:"adventurer",apprentice:"mage"})[id]||id)+".webp";}
  function row(box,title,description,action,jobId){
    const line=node('div','modal-row'),copy=node('div');
    copy.append(node('strong','',title));if(description)copy.append(node('p','',description));
    if(jobId){const img=node('img','route-portrait');img.src=portraitUrl(jobId);img.alt='';line.append(img);line.classList.add('job-route');}
    line.append(copy);if(action){action.dataset.rowKey=title.split(' · ')[0];line.append(action);}box.append(line);return line;
  }
  function showProgress(zone) {
    const current={site:p.site,job:p.jobId,zone:zone.id,xp:p.xp,gold:p.gold,level:p.level,statLevel:p.statLevel};
    const pane=$('worldPane');
    Object.assign(pane.dataset,{site:current.site,job:current.job,zone:current.zone});
    const img=$('huntArt');
    if(img && img.dataset.zone!==zone.id){img.alt='';img.dataset.zone=zone.id;img.src=CaladorScenery.url(zone.id);}
    if(lastView){
      const changes=Object.keys(current).filter(k=>current[k]!==lastView[k]);
      const targets={site:'siteName',job:'jobName',zone:'enemyName',xp:'xpBar',gold:'gold',level:'lv',statLevel:'statLv'};
      if(changes.length){
        if(!motion.matches)for(const k of changes){
          $(targets[k]).animate?.([{filter:'brightness(1.9)',color:'#ffe4a3'},{filter:'brightness(1)'}],{duration:560,easing:'ease-out'});
        }
        window.dispatchEvent(new CustomEvent('calador:progress',{detail:{previous:lastView,current,changes}}));
      }
    }
    lastView=current;
  }
  function mission(){
    if(p.site==='academy' && p.jobId==='adventurer' && pr.s.academyStarted)return '연습 마력탄 '+Math.min(3,pr.s.academyHits)+'/3회 · 입문 의뢰 보고와 1-3 시험관 그리모어 토벌이 필요합니다.';
    if(p.site==='guild' && pr.job==='thief'){
      if(p.jobId==='thief')return 'Lv.30부터 밀서 배달, 독약 제조, 교란·함정 시험으로 세 분과에 입문합니다. 길드의 실습 기록은 다음 전직에 반영됩니다.';
      return '시험관 렌에게 분과 조건을 보고하거나 길드의 대여 장비로 단검 실기에 참여하세요.';
    }
    return C.quests[p.site];
  }
  function redraw(){
    run.sync();
    $('siteName').textContent=A.SITES[p.site].name;
    $('district').textContent='서부 대륙  /  '+(p.site==='academy'?'학원 지구':p.site==='barracks'?'사관 지구':'전직 거점');
    $('jobName').textContent=C.nameOf(p.jobId);$('jobPortrait').src=portraitUrl(p.jobId);$('lv').textContent='Lv. '+p.level;
    $('statLv').textContent=p.statLevel;$('gold').textContent=p.gold.toLocaleString()+' G';
    const max=C.cost(p.level),bound=p.levelLocked||p.level>=150;
    $('xpText').textContent=bound?'레벨 고정':p.xp+' / '+max;
    $('xpBar').style.width=(bound?100:Math.min(100,p.xp/max*100))+'%';
    const zone=CaladorWorld.zone(p.zoneId)||CaladorWorld.zones[0];
    $('enemyName').textContent=zone.name;
    showProgress(zone);
    $('enemyDesc').textContent='권장 '+CaladorWorld.levelText(zone)+' · '+zone.raceTags.map(CaladorWorld.raceName).join(' / ');
    $('missionText').textContent=mission();
    $('saveStatus').textContent=persisted?'이 기기에 자동 저장':'저장 공간을 사용할 수 없음';
    field?.setJob(p.jobId,p.spiritGrade);
  }
  function mark(key){
    for(const b of document.querySelectorAll('.mainnav button')){if(b.dataset.go===key)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
    for(const [id,panelKey] of [['openAtlas','map'],['siteQuests','site'],['huntChooser','hunt']])$(id).setAttribute('aria-expanded',String(key===panelKey));
  }
  function close(){if(modal.open)modal.close();}
  modal.addEventListener('close',()=>{
    if(modal.open)return;
    book?.destroy?.();book=null;atlas?.destroy();atlas=null;section='';mark('field');
    dialogNotice.textContent='';
    if(!battle && opener?.isConnected && !opener.closest('[hidden]'))opener.focus({preventScroll:true});
    opener=null;
  });
  modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
  function visit(id){
    if(battle||!A.SITES[id])return;
    C.travel(run,id);field?.setSite(id);field?.setMap(false);close();commit();redraw();
  }
  function renderJobs(localOnly){
    const s=pr.s;
    if(!localOnly){
      const current=block('현재 직업 · '+C.nameOf(s.rank),s.history.map(C.nameOf).join(' → ')+(pr.hidden?' · 레벨 고정':''));
      current.classList.add('career-current');
      const portrait=node('img','career-portrait');portrait.alt='';portrait.src=portraitUrl(p.jobId);current.prepend(portrait);
      const preview=node('button','quiet','도적 동작 미리보기');
      preview.type='button';preview.dataset.thiefPreview='';current.append(preview);
    }
    const resident=localOnly && CaladorField.residents?.[p.site];
    let local;
    if(resident){
      local=node('section','panel-section quest-section');
      const guide=node('div','quest-guide'),art=node('span','quest-guide-art'),copy=node('div');
      const background=['guild','darkSanctum'].includes(p.site)?'game/art/hubs/'+p.site+'.webp':
        CaladorScenery.url((CaladorWorld.zones.find(z=>z.siteId===p.site)||CaladorWorld.zones[0]).id);
      guide.style.setProperty('--guide-scene','url("'+new URL(background,document.baseURI).href+'")');
      art.setAttribute('aria-hidden','true');
      art.style.backgroundImage='url("game/art/npcs/'+p.site+'.webp")';
      copy.append(node('small','',A.SITES[p.site].name+' · '+resident.role),
        node('h3','',resident.name),node('p','',mission()));
      guide.append(art,copy);local.append(guide);body.append(local);
    }else local=block(A.SITES[p.site].name+' 의뢰',mission());
    if(localOnly && p.site==='academy' && s.rank==='adventurer'){
      row(local,'도적 길드의 초대','시험관 렌에게 단검을 빌려 입문 시험을 보세요. Lv.4부터 도적으로 전직할 수 있습니다.',
        button('길드로 이동',()=>{visit('guild');openPanel('site');}));
    }
    const list=C.actions(run);
    for(const q of list)row(local,q.label,null,button('진행',()=>{
      if(C.perform(run,q.id)){commit();redraw();openPanel(section);}
    },q.ready));
    const trials=C.trainingOptions(run);
    for(const trial of trials){
      row(local,trial.name,trial.goal+(trial.reason?' · '+trial.reason:''),
        button(trial.repeat?'실습하기':'시련 도전',()=>startTrial(trial.id),trial.ready));
    }
    if(!list.length && !trials.length)local.append(node('p','','현재 이 거점에서 진행할 추가 의뢰가 없습니다.'));
    if(s.rank==='thief' && s.worldTrials.includes('letterTake') && !s.worldTrials.includes('letterDeliver') && p.site==='guild'){
      row(local,'길드의 밀서','금지된 서고의 사서에게 봉인된 밀서를 전달하세요.',
        button('서고로 이동',()=>{visit('archive');openPanel('site');}));
    }
    if(s.rank==='thief' && p.site==='archive' && s.worldTrials.includes('letterDeliver') && !s.worldTrials.includes('letterReport')){
      row(local,'길드에 수령인 보고','렌에게 전달 확인을 받고 암살자 분과에 등록하세요.',button('길드로 이동',()=>{visit('guild');openPanel('site');}));
    }
    const next=block('전직 경로');next.classList.add('career-routes');
    const routes=pr.routes().filter(([id])=>!localOnly||pr.siteFor(id)===p.site);
    if(!routes.length) next.append(node('p','',pr.hidden?'히든 전직을 이뤘습니다. 스탯 레벨은 계속 성장합니다.':'이 거점에 전직 경로가 없습니다.'));
    for(const [id,r] of routes){
      const site=pr.siteFor(id),here=site===p.site,allowed=pr.canAdvance(id,p.site);
      const location=A.SITES[site].name;
      row(next,C.nameOf(id)+' · '+(r.level?'Lv.'+r.level:'히든'),location+' · '+pr.condition(id),
        here?button('전직',()=>{if(C.promote(run,id)){commit();redraw();openPanel(section);notify(C.nameOf(id)+'로 전직했습니다.');}},allowed):
        button('거점 이동',()=>{visit(site);openPanel('site');}),id);
    }
    if(!localOnly){
      body.insertBefore(next,local);
      const journal=block('최근 기록');journal.classList.add('journal-history');
      [...p.journal].reverse().slice(0,7).forEach(msg=>journal.append(node('p','',msg)));
      if(!p.journal.length)journal.append(node('p','','의뢰와 전투를 완료하면 이곳에 기록됩니다.'));
    }
  }
  function renderLoot(){
    const totals=node('dl','loot-totals');
    for(const [label,value] of [['보유 골드',p.gold.toLocaleString()+' G'],['전리품',p.inventory.reduce((v,i)=>v+i.amount,0).toLocaleString()+'개'],['마도서 스크롤',p.scrolls.reduce((v,i)=>v+i.amount,0).toLocaleString()+'장']]){
      const entry=node('div');entry.append(node('dt','',label),node('dd','',value));totals.append(entry);
    }
    body.append(totals);
    const scrolls=block('마도서 스크롤','레벨과 학파 조건을 만족하면 스크롤을 한 장 사용해 영구 습득합니다.');
    scrolls.classList.add('loot-section','loot-scrolls');
    if(!p.scrolls.length)scrolls.append(node('p','','보유한 스크롤이 없습니다.'));
    for(const drop of p.scrolls){
      const spell=CaladorSpells.get(drop.id);
      const known=p.learnedSpells.includes(drop.id);
      const reason=known?'이미 습득한 마법입니다.':CaladorSpells.learnReason(p,spell);
      const slot=row(scrolls,drop.name+' × '+drop.amount,reason||'지금 습득할 수 있습니다.',
        button('스크롤 해독',()=>{if(C.useScroll(run,drop.id)){commit();openPanel('loot');}},!reason));
      if(window.CaladorSpellIcons)slot.prepend(CaladorSpellIcons.icon(spell.id,32));
    }
    const items=block('아이템');items.classList.add('loot-section','loot-items');
    if(!p.inventory.length)items.append(node('p','','보유한 전리품이 없습니다.'));
    for(const item of p.inventory){
      const isContract=item.id.startsWith('spiritContract.')||item.id==='spiritDivineContract';
      row(items,item.name,'보유 '+item.amount+'개',isContract?button('계약서 사용',()=>{
        if(C.useItem(run,item.id)){commit();redraw();openPanel('loot');}
        else {const msg=node('p','hunt-reason','현재 직업 또는 정령 등급으로는 이 계약서를 사용할 수 없습니다.');msg.setAttribute('role','status');items.querySelector('.hunt-reason')?.remove();items.prepend(msg);}
      }):null);
    }
  }
  function openPanel(key){
    if(battle){notify('전투가 끝나면 거점 메뉴를 열 수 있습니다.');return;}
    if(key==='field'){close();return;}
    const active=document.activeElement,same=modal.open&&section===key;
    const rowKey=same&&active?.dataset.rowKey;
    const oldScroll=same?body.scrollTop:0;
    if(!modal.open && active && active!==document.body && !modal.contains(active))opener=active;
    section=key;modal.dataset.panel=key;book?.destroy?.();book=null;atlas?.destroy();atlas=null;body.replaceChildren();
    $('panelTitle').textContent=({site:'거점 의뢰',jobs:'전직 수첩',book:'마도서',hunt:'사냥터 선택',loot:'전리품',map:'대륙 지도'})[key];
    mark(key);
    if(key==='book')book=CaladorSpellbook.mount(body,p,()=>{commit();redraw();},{canStudy:p.site==='academy'});
    else if(key==='loot')renderLoot();
    else if(key==='hunt')CaladorHunts.mount(body,run,{
      enter:id=>{const ok=C.selectZone(run,id);if(ok){commit();redraw();}return ok;},
      start:fight,
      visit:id=>{visit(id);openPanel('site');}
    });
    else if(key==='map'){
      const frame=node('div','atlas-frame'),preview=node('canvas','atlas-preview');
      frame.append(preview);body.append(frame);
      atlas?.destroy();atlas=CaladorField.mount(preview,{site:p.site,job:p.jobId,onTravel:visit});atlas.setMap(true);
      const grid=node('div','site-list');body.append(grid);
      for(const [id,site] of Object.entries(A.SITES)){
        const b=button(site.name,()=>visit(id));
        b.dataset.site=id;b.dataset.visited=String(p.visited.includes(id));
        if(id===p.site)b.setAttribute('aria-current','location');
        b.style.setProperty('--site-color',site.color);
        b.append(node('small','',id===p.site?'현재 위치':p.visited.includes(id)?'방문한 거점':'이동'));grid.append(b);
      }
    }else renderJobs(key==='site');
    if(!modal.open)modal.showModal();
    body.scrollTop=oldScroll;
    if(rowKey){
      const next=[...body.querySelectorAll('button[data-row-key]:enabled')].find(b=>b.dataset.rowKey===rowKey);
      (next||body.querySelector('button:enabled')||$('closePanel')).focus({preventScroll:true});
    }
  }
  function finish(result,enc){
    const previous=p.jobId;
    battlePixels?.();battlePixels=null;
    const active=battle;battle=null;active?.destroy?.();CaladorSpells.endBattle(p);
    const reward=C.resolve(run,result,enc);
    $('worldPane').hidden=false;$('battlePane').hidden=true;$('battlePane').replaceChildren();
    commit();redraw();$('fight').focus();
    const drops=[...(reward.items||[]),...(reward.scrolls||[])];
    const ending=result.stats?.dragonChoice==='contract'?'계약 성립':'승리';
    const message=result.outcome==='victory'?ending+' · 경험치 +'+reward.xp+' · 스탯 경험치 +'+reward.statExp+' · '+reward.gold+' G'+(drops.length?' · '+drops[0].name+(drops.length>1?' 외 '+(drops.length-1)+'종':''):''):result.outcome==='retreat'?'거점으로 후퇴했습니다.':'거점에서 다시 눈을 떴습니다.';
    if(reward.training)openPanel('site');
    notify(reward.training?reward.message:message+(p.jobId!==previous?' · '+C.nameOf(p.jobId)+' 전직':''));
  }
  function startTrial(id){
    if(battle)return;
    const enc=C.trialEncounter(run,id);if(!enc)return;
    // The instructor's loaned skill set lasts for this encounter only.
    mountFight(enc,{...p,jobId:enc.trainingJob,name:p.name});
  }
  function fight(id=p.zoneId,mode='normal'){
    if(battle)return;
    const enc=C.worldEncounter(run,id,mode);
    if(!enc){notify(C.canEnterZone(run,id).reason||'입장할 수 없는 사냥터입니다.');return;}
    mountFight(enc,p);
  }
  function mountFight(enc,actor){
    close();field?.setMap(false);
    $('worldPane').hidden=true;$('battlePane').hidden=false;
    try{
      battle=CaladorBattleView.mount($('battlePane'),{player:actor,encounter:enc,onFinish:res=>finish(res,enc)});
      battlePixels=snapScene($('battlePane').querySelector('canvas'));
    }catch(error){CaladorSpells.endBattle(p);$('worldPane').hidden=false;$('battlePane').hidden=true;throw error;}
    window.scrollTo(0,0);
  }
  field=CaladorField.mount($('fieldCanvas'),{site:p.site,job:p.jobId,onTravel:visit,onInteract:()=>openPanel('site')});
  snapScene($('fieldCanvas'));
  document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>openPanel(b.dataset.go)));
  $('openAtlas').addEventListener('click',()=>{openPanel('map');});
  modal.addEventListener('close',()=>field?.setMap(false));
  $('siteQuests').addEventListener('click',()=>openPanel('site'));
  $('closePanel').addEventListener('click',close);$('fight').addEventListener('click',()=>fight());
  $('huntChooser').addEventListener('click',()=>openPanel('hunt'));
  redraw();
})();
