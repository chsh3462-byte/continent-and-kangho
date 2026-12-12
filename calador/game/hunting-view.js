'use strict';
(() => {
  const W=CaladorWorld;
  const node=(tag,cls,text)=>{
    const item=document.createElement(tag);
    if(cls)item.className=cls;
    if(text!==undefined)item.textContent=text;
    return item;
  };
  function action(text,cls,handler) {
    const b=node('button',cls,text);
    b.type='button';b.addEventListener('click',handler);return b;
  }
  function details(label,content) {
    const box=node('div','hunt-fact');box.append(node('dt','',label),node('dd','',content));return box;
  }
  function picture(url,cls){
    const img=node('img',cls);img.alt='';img.decoding='async';img.src=url;return img;
  }
  function monsterGroup(label,monsters){
    const fact=node('div','hunt-fact creature-fact'), tiles=node('dd','creature-list');
    for(const m of monsters){
      const tile=node('div','creature-tile'), sprite=node('canvas');
      sprite.width=46;sprite.height=46;sprite.setAttribute('aria-hidden','true');
      const caption=node('span');caption.append(node('strong','',m.name),node('small','','Lv.'+m.level));
      tile.append(sprite,caption);tiles.append(tile);
      CaladorBestiary.ready(m.id).then(ok=>{
        if(ok && sprite.isConnected) CaladorBestiary.draw(sprite.getContext('2d'),m.id,23,44,{width:42,height:42});
      });
    }
    fact.append(node('dt','',label),tiles);return fact;
  }
  function mount(host,run,{start,enter,visit}) {
    let selected=W.zone(run.player.zoneId)||W.zones[0];
    const layout=node('div','hunt-layout'), sidebar=node('div','hunt-side'), detail=node('article','hunt-detail');
    const label=node('label','hunt-region','권역 선택');
    const regions=node('select');regions.id='huntRegion';label.htmlFor=regions.id;
    for(const region of W.regions) {
      const option=node('option','',region.name);option.value=region.id;regions.append(option);
    }
    regions.value=selected.regionId;
    const list=node('div','hunt-list');
    list.setAttribute('role','group');list.setAttribute('aria-label','세부 구역');
    const banner=picture('game/art/regions/'+selected.regionId+'.webp','region-art');
    const regionPlate=node('div','hunt-regionplate'),regionStatus=node('span','hunt-regionstatus');
    regionPlate.append(banner,regionStatus);
    const picker=node('div','hunt-picker');picker.append(label,regions);
    sidebar.append(picker,regionPlate,list);layout.append(sidebar,detail);host.append(layout);
    let listedRegion='';
    function choose(z,focus=false){
      if(!z)return;
      selected=z;display();
      const choice=list.querySelector('[aria-pressed="true"]');
      if(focus&&choice){
        choice.focus({preventScroll:true});
        const relative=choice.offsetLeft-list.offsetLeft;
        if(list.scrollWidth>list.clientWidth)list.scrollLeft=Math.max(0,relative-(list.clientWidth-choice.offsetWidth)/2);
      }
    }
    list.addEventListener('keydown',e=>{
      const zones=W.zones.filter(z=>z.regionId===regions.value),i=zones.findIndex(z=>z.id===selected.id);
      const k=e.key,forward=k==='ArrowDown'||k==='ArrowRight',back=k==='ArrowUp'||k==='ArrowLeft';
      if(!forward&&!back&&k!=='Home'&&k!=='End')return;
      e.preventDefault();
      choose(zones[k==='Home'?0:k==='End'?zones.length-1:Math.max(0,Math.min(zones.length-1,i+(forward?1:-1)))],true);
    });
    function display() {
      const regionZones=W.zones.filter(zone=>zone.regionId===regions.value);
      if(listedRegion!==regions.value){
        listedRegion=regions.value;
        banner.src='game/art/regions/'+listedRegion+'.webp';
        regionStatus.textContent='방문 '+regionZones.filter(z=>run.player.visitedZones?.includes(z.id)).length+' / '+regionZones.length+'곳';
        list.replaceChildren();
        for(const z of regionZones){
          const b=action('', 'hunt-zone',()=>choose(z));
          b.dataset.zone=z.id;
          const meta=node('small','hunt-zone-meta');meta.append(node('span','',z.id),node('span','',W.levelText(z)));
          b.append(meta,node('strong','',z.name));
          if(!W.access(run.player,z.id).allowed)b.append(node('span','zone-lock','입장 제한'));
          list.append(b);
        }
      }
      for(const b of list.children){
        const active=b.dataset.zone===selected.id;
        b.setAttribute('aria-pressed',String(active));b.tabIndex=active?0:-1;
      }
      const z=selected,boss=z.fieldBoss,gate=W.access(run.player,z.id);
      const info=node('div','hunt-info');
      const hero=node('div','hunt-hero'),title=node('div','zone-title');
      title.append(node('p','kicker',z.id+'  /  권장 '+W.levelText(z)),node('h3','',z.name));
      const artLabel=picture(CaladorScenery.url(z.id),'zone-art');artLabel.alt='';
      hero.append(artLabel,title);info.append(hero);detail.dataset.zone=z.id;
      const tags=node('div','hunt-tags');
      for(const tag of z.raceTags)tags.append(node('span','',W.raceName(tag)));
      info.append(tags);
      if(z.feature)info.append(node('p','hunt-feature',z.feature));
      const facts=node('dl','hunt-facts');
      facts.append(monsterGroup('일반 몬스터',z.normalMonsters),monsterGroup('정예 몬스터',z.eliteMonsters),
        details('드랍 마도서',z.dropSpellTiers.map(t=>t+'티어').join(' · ')));
      const bossBox=node('div','hunt-boss');
      const art=node('div','boss-faces');
      for(const member of boss.members)art.append(picture('game/art/bosses/'+member.id+'.webp','boss-face'));
      const bossInfo=node('div','hunt-boss-info');bossBox.append(art,bossInfo);
      bossInfo.append(node('p','kicker','필드 보스'),node('h4','',boss.name));
      bossInfo.append(node('small','',boss.members.map(m=>(boss.members.length>1?m.name+' ':'')+'Lv.'+m.level+(m.statLevel?' · 스탯 '+m.statLevel:'')+(m.isGuardian?' · 수호자':'')).join(' / ')));
      const pattern=boss.description||boss.mechanics.join(' · ');
      if(pattern)bossInfo.append(node('p','',pattern));
      const controls=node('div','hunt-controls');
      for(const [mode,title] of Object.entries(W.modes)){
        const b=action(title,'hunt-action '+mode,()=>{if(enter(z.id))start(z.id,mode);});
        b.dataset.mode=mode;b.disabled=!gate.allowed;controls.append(b);
      }
      detail.replaceChildren(info);
      if(!gate.allowed)detail.append(node('p','hunt-reason',gate.reason));
      detail.append(controls,bossBox,facts);
      if(z.isJobHub) {
        const ids=[...new Set((z.hubJobIds||[]).map(job=>run.progress.siteFor(job)).filter(Boolean))];
        if(!ids.length && CaladorAdvancement.SITES[z.siteId])ids.push(z.siteId);
        const links=node('div','hunt-hubs');
        for(const id of ids)links.append(action(CaladorAdvancement.SITES[id].name+' 거점 의뢰 ↗','modal-action',()=>visit(id)));
        detail.append(links);
      }
    }
    regions.addEventListener('change',()=>{choose(W.zones.find(z=>z.regionId===regions.value));list.scrollLeft=0;});
    display();
  }
  globalThis.CaladorHunts={mount};
})();
