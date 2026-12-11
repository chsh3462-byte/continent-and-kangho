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
    sidebar.append(label,regions,banner,list);layout.append(sidebar,detail);host.append(layout);
    function display() {
      banner.src='game/art/regions/'+selected.regionId+'.webp';
      list.replaceChildren();
      for(const z of W.zones.filter(zone=>zone.regionId===regions.value)){
        const b=action('', 'hunt-zone',()=>{selected=z;display();list.querySelector('[aria-pressed=true]')?.focus();});
        b.dataset.zone=z.id;b.setAttribute('aria-pressed',String(z.id===selected.id));
        b.append(node('small','',z.id+'  ·  '+W.levelText(z)),node('strong','',z.name));
        if(!W.access(run.player,z.id).allowed)b.append(node('span','zone-lock','입장 제한'));
        list.append(b);
      }
      const z=selected,boss=z.fieldBoss,gate=W.access(run.player,z.id);
      const info=node('div','hunt-info');
      const hero=node('div','hunt-hero'),title=node('div','zone-title');
      title.append(node('p','kicker',z.id+'  /  권장 '+W.levelText(z)),node('h3','',z.name));
      hero.append(picture(CaladorScenery.url(z.id),'zone-art'),title);info.append(hero);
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
      bossBox.append(art,node('p','kicker','필드 보스'),node('h4','',boss.name));
      bossBox.append(node('small','',boss.members.map(m=>(boss.members.length>1?m.name+' ':'')+'Lv.'+m.level+(m.statLevel?' · 스탯 '+m.statLevel:'')+(m.isGuardian?' · 수호자':'')).join(' / ')));
      const pattern=boss.description||boss.mechanics.join(' · ');
      if(pattern)bossBox.append(node('p','',pattern));
      const controls=node('div','hunt-controls');
      for(const [mode,title] of Object.entries(W.modes)){
        const b=action(title,'hunt-action '+mode,()=>{if(enter(z.id))start(z.id,mode);});
        b.dataset.mode=mode;b.disabled=!gate.allowed;controls.append(b);
      }
      detail.replaceChildren(info,bossBox,facts);
      if(!gate.allowed)detail.append(node('p','hunt-reason',gate.reason));
      detail.append(controls);
      if(z.isJobHub) {
        const ids=[...new Set((z.hubJobIds||[]).map(job=>run.progress.siteFor(job)).filter(Boolean))];
        if(!ids.length && CaladorAdvancement.SITES[z.siteId])ids.push(z.siteId);
        const links=node('div','hunt-hubs');
        for(const id of ids)links.append(action(CaladorAdvancement.SITES[id].name+' 거점 의뢰 ↗','modal-action',()=>visit(id)));
        detail.append(links);
      }
    }
    regions.addEventListener('change',()=>{selected=W.zones.find(z=>z.regionId===regions.value);display();});
    display();
  }
  globalThis.CaladorHunts={mount};
})();
