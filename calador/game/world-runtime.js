'use strict';
(() => {
  const {WorldRegionDB:regions, ZoneEncounterDB:zones} = globalThis.CaladorWorldData;
  const byId = new Map(zones.map(zone => [zone.id, zone]));
  const races = {
    BEAST:'야수', UNDEAD:'언데드', DEMON:'마족', DRAGON:'용족', ELEMENTAL:'원소',
    SPIRIT:'정령', CONSTRUCT:'구조물', LICH:'리치', HUMANOID:'인간형',
    HUMAN:'인간', ABBERATION:'변이체', DIVINE:'신성', VOID:'공허', CELESTIAL:'천족',
    PLANT:'식물', INSECT:'곤충', GOD:'신격', FAE:'요정', GIANT:'거인'
  };
  const modes = {normal:'일반 사냥', elite:'정예 사냥', boss:'필드 보스'};
  const fallbackKind = {LICH:'lich', DEMON:'demon',DRAGON:'dragon',CONSTRUCT:'golem',
    UNDEAD:'undead',SPIRIT:'spirit',ELEMENTAL:'elemental',BEAST:'wolf',HUMANOID:'soldier'};
  function access(player,id) {
    const zone=byId.get(id);
    if(!zone)return {allowed:false,reason:'등록되지 않은 구역입니다.'};
    const requirements=[];
    if(player.level < zone.minLevel)requirements.push('Lv.'+zone.minLevel);
    if(zone.requiredLevelLocked && !player.levelLocked)requirements.push('히든 전직');
    const minStat=zone.recommendedStatLevel?.[0] || 0;
    if(minStat && player.statLevel < minStat)requirements.push('스탯 Lv.'+minStat);
    return requirements.length ? {allowed:false,reason:requirements.join(' · ')+' 필요'} : {allowed:true,reason:''};
  }
  function pick(list,rng) {
    let ticket=rng()*list.reduce((sum,entry)=>sum+entry.weight,0);
    for(const entry of list){ticket-=entry.weight;if(ticket<0)return entry;}
    return list[list.length-1];
  }
  function encounter(player,id,mode='normal',rng=Math.random) {
    if(!Object.hasOwn(modes,mode) || !access(player,id).allowed)return null;
    const zone=byId.get(id), boss=zone.fieldBoss;
    const catalogue=new Map([...zone.normalMonsters,...zone.eliteMonsters,...boss.members].map(m=>[m.id,m]));
    const formation=mode==='boss' ? boss.formation : pick(mode==='elite'?zone.elitePools:zone.normalPools,rng).members;
    const enemies=formation.map(({monsterId,row},slot)=>{
      const m=catalogue.get(monsterId);
      const kind=m.kind || fallbackKind[m.raceTags.find(tag=>Object.hasOwn(fallbackKind,tag))] || 'monster';
      return {...m,id:m.id+'@'+slot,monsterId:m.id,kind,rank:m.role,row,isBoss:m.role==='boss',
        isGuardian:!!m.isGuardian,raceTags:[...m.raceTags]};
    });
    const sum=key=>enemies.reduce((n,m)=>n+(m[key]||0),0);
    const name=mode==='boss'?boss.name:zone.name+' · '+modes[mode];
    return {name,mode,zoneId:id,regionId:zone.regionId,siteId:zone.siteId,enemies,
      xp:sum('exp'),statExp:sum('statExp'),gold:Math.max(1,Math.round(sum('exp')*.16)),
      triggerIds:mode==='boss'?[...boss.triggerIds]:[]};
  }
  const scrollPools=new Map();
  function scrollPool(rule) {
    const key=JSON.stringify([rule.categories,rule.tiers]);
    if(!scrollPools.has(key)){
      const spells=CaladorSpells.all.filter(s=>rule.categories.includes(s.category)&&rule.tiers.includes(s.tier));
      scrollPools.set(key,spells);
    }
    return scrollPools.get(key);
  }
  // Spawn IDs distinguish repeated monsters in the same formation. Summons cannot yield a second roll.
  function rollDrops(enc,kills,rng=Math.random) {
    const items=new Map(),scrolls=new Map(),remaining=new Map(enc.enemies.map(m=>[m.id,m]));
    function add(out,id,name,amount) {
      if(!out.has(id))out.set(id,{id,name,amount:0});
      out.get(id).amount+=amount;
    }
    for(const kill of kills){
      const enemy=remaining.get(kill.id);
      if(!enemy)continue;
      remaining.delete(enemy.id);
      for(const item of enemy.dropItems || []){
        if(rng()<item.chance)add(items,item.id,item.name,item.amount||1);
      }
      for(const rule of enemy.spellScrollDrops || []){
        if(rng()>=rule.chance)continue;
        const pool=scrollPool(rule);
        const spell=pool[Math.floor(rng()*pool.length)];
        if(spell)add(scrolls,spell.id,spell.name,1);
      }
    }
    return {items:[...items.values()],scrolls:[...scrolls.values()]};
  }
  function levelText(z) {
    const range=z.minLevel===z.maxLevel?z.minLevel:z.minLevel+'–'+z.maxLevel;
    return 'Lv.'+range+(z.recommendedStatLevel?' · 스탯 Lv.'+z.recommendedStatLevel.join('–'):'');
  }
  globalThis.CaladorWorld={regions,zones,zone:id=>byId.get(id),access,encounter,rollDrops,levelText,modes,
    raceName:tag=>races[tag]||tag};
})();
