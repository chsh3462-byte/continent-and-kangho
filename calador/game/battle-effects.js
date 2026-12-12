/* Battle presentation consumes resolved contacts. Distances use the 480 × 240 scene. */
(function(global) {
  'use strict';
  const TAU=Math.PI*2, PI=Math.PI, round=Math.round;
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ramps={
    STEEL:['#865d59','#bc9b84','#ecddbb','#fff9df'], FIRE:['#952c42','#ed5034','#ffab41','#fff3ac'],
    ICE:['#4b6899','#66b7e0','#adf0fb','#f5ffff'], LIGHTNING:['#6751a8','#ad83ff','#ffdb63','#fffbc2'],
    EARTH:['#68423c','#9e7151','#d9ae70','#fff0a7'], WIND:['#317b83','#59bcab','#b0f1cc','#f4ffe1'],
    SPECIAL:['#5a489b','#967ada','#a8c7ff','#f0efff'], CURSE:['#522c65','#8e458e','#dd79b7','#ffd0dc'],
    BUFF:['#5b835a','#9ec784','#ffe3a0','#ffffd4'], SPIRIT:['#337280','#65bebf','#9aefdb','#f3f7ca'],
    BLOOD:['#662e44','#ad3d54','#f18372','#ffe3b5'], HOLY:['#917644','#d2a75e','#fff1a5','#ffffe2']
  };
  const alias={DARK:'CURSE',ARCANE:'SPECIAL',LIGHT:'HOLY',WATER:'ICE',PHYSICAL:'STEEL',NEUTRAL:'STEEL'};
  const jobSchool={paladin:'HOLY',templar:'HOLY',crusader:'HOLY',inquisitor:'HOLY',highInquisitor:'HOLY',
    dragon:'FIRE',dragonLord:'FIRE',juggernaut:'EARTH',bastion:'EARTH',black:'CURSE',hell:'BLOOD',blood:'BLOOD',
    shadow:'CURSE',phantom:'CURSE',death:'ICE',dullahan:'CURSE',spirit:'SPIRIT',darkMage:'CURSE',necromancer:'CURSE',
    lich:'CURSE',archlich:'CURSE',warlock:'CURSE',demonContractor:'CURSE',elementalist:'WIND',sage:'LIGHTNING'};
  const melee=new Set(['slash','sweep','thrust','heavy','flurry','ambush','pounce']);
  const rhythms={
    slash:[115,146,92,160],sweep:[145,174,110,170],thrust:[180,112,102,170],heavy:[217,175,138,216],
    flurry:[114,141,214,176],ambush:[130,109,100,184],pounce:[176,178,109,164],guard:[148,114,120,140],
    cast:[150,205,133,149],invoke:[205,176,176,193],ward:[171,150,158,160]
  };
  function hash(key) {
    let h=2166136261;
    for(const ch of String(key))h=Math.imul(h^ch.charCodeAt(0),16777619);
    return h>>>0;
  }
  function noise(seed,i){const n=Math.sin((seed%10009+i*79.3)*17.17)*43758.5453;return n-Math.floor(n);}
  const thiefInks={
    shadow:['#342b4e','#695796','#ac9cdc','#ede5ff'],
    venom:['#254941','#518763','#ace06f','#ecffc3'],
    blood:['#59293b','#ad405a','#ee7d78','#ffdbb6'],
    blade:['#334552','#638394','#bedbd6','#fff2cd'],
    gold:['#584037','#a6754b','#f1bc70','#fff4bd']
  };
  function thiefProfile(event,cmd,unit){
    const tx=event.thief||{}, style=tx.style||cmd.thiefStyle||'dash';
    const targets=event.targets||[],kinds=targets.map(t=>t.kind);
    const tick=(tx.skillId==='thief_dot'||kinds.length>0&&targets.every(t=>!t.statusOnly&&(t.kind==='poison'||t.kind==='bleed')));
    const clone=kinds.length>0&&kinds.every(k=>k==='clone');
    const counter=kinds.includes('counter'),ambush=!!tx.ambush||style==='ambush',execution=!!tx.execution||kinds.includes('execute');
    const defensive=cmd.id==='guard'||cmd.defensive;
    const incoming=style==='evade'&&event.source&&event.source!=='hero';
    const buff=!!(cmd.focus||cmd.prepareStrike||!cmd.mult&&cmd.stealth&&!targets.length);
    const technique=incoming?(event.magic?'cast':'slash'):buff?'ward':tick?'cast':clone?'invoke':counter?'ambush':defensive?'guard':style==='throw'?'cast':ambush?'ambush':
      ({throw:'cast',flurry:'flurry',poison:'cast',bleed:'sweep',mark:'thrust',stealth:'ward',decoy:'invoke',evade:'ward',execute:'thrust'})[style]||'thrust';
    const direct=melee.has(technique),self=!incoming&&(buff||['stealth','decoy','evade'].includes(style)&&!targets.some(t=>t.damage>0));
    const tier=event.ultimate?5:2;
    const ink=tick?(kinds[0]==='bleed'?'blood':'venom'):style==='throw'&&/독/.test(event.action)||style==='poison'?'venom':
      style==='bleed'?'blood':execution?'gold':ambush||clone||['stealth','decoy','evade','flurry'].includes(style)?'shadow':'blade';
    return {thief:true,thiefStyle:style,technique,delivery:tick?'tick':clone?'clone':style==='throw'?'knife':self?'aura':direct?'blade':'mist',
      school:ink==='venom'?'POISON':ink==='blood'?'BLOOD':ink==='shadow'?'CURSE':'STEEL',palette:thiefInks[ink],
      seed:hash(tx.skillId||event.action),tier,area:cmd.area||'single',self,melee:direct,restorative:false,
      ambush,execution,clone,counter,tick,incoming,count:Math.max(1,targets.filter(t=>t.damage>0).length),variant:0,
      times:tick?[30,42,120,100]:self?[120,125,130,145]:[event.ultimate?147:106,style==='throw'?196:133,140,event.ultimate?205:164]};
  }
  // One receipt maps to one displayed beat, including misses, counters, and DoT.
  // Durations here belong to presentation only. No combat state is updated.
  function hitTimeline(event){
    const beats=[];let duration=0;
    for(const [i,t] of (event.targets||[]).entries()){
      if(t.damage==null&&!t.text)continue;
      const hold=t.kind==='execute'||event.thief?.execution&&i===event.targets.length-1?120:t.crit?96:0;
      const lead=24,release=66;
      beats.push({index:i,id:t.id,receipt:t,start:duration,hold,freezeAt:duration+lead,end:duration+lead+hold+release});
      duration+=lead+hold+release;
    }
    return {beats,duration};
  }
  function hitMoment(plan,ms){
    const beats=plan.beats;if(!beats.length)return null;
    const b=beats.find(b=>ms<b.end)||beats[beats.length-1], local=Math.max(0,ms-b.start);
    const frozen=Math.max(0,Math.min(b.hold,ms-b.freezeAt));
    return {beat:b,progress:clamp((local-frozen)/(b.end-b.start-b.hold)),holding:frozen>0&&frozen<b.hold};
  }
  function frozenBetween(plan,a,b){
    let frozen=0;
    for(const beat of plan.beats)if(beat.hold)frozen+=Math.max(0,Math.min(b,beat.freezeAt+beat.hold)-Math.max(a,beat.freezeAt));
    return frozen;
  }
  function profile(event,cmd={},unit={}) {
    if(event.thief||cmd.thiefStyle||global.CaladorThiefCombat?.jobs?.[unit.jobId])return thiefProfile(event,cmd,unit);
    const spell=cmd.spell,name=event.action||'',target=spell?.target||'',attached=spell?.effects||[];
    const seed=hash(spell?.id||cmd.id+name);
    const schoolId=spell?.category || event.category || jobSchool[unit.jobId] || (event.magic?'SPECIAL':'STEEL');
    const school=ramps[schoolId]?schoolId:alias[schoolId] || (event.magic?'SPECIAL':'STEEL');
    const tier=spell?.tier || (event.ultimate?5:unit.isBoss?3:1);
    const area=cmd.area || (/전체|영역/.test(target)?'all':/전열/.test(target)?'front':/1열|관통/.test(target)?'line':'single');
    const self=!!(cmd.self || cmd.defensive || cmd.buffs && !cmd.mult && !cmd.status && !cmd.debuff || cmd.choice ||
      /자신|아군|룬슬롯|정령소환|^소환$/.test(target));
    const restorative=attached.some(e=>['heal','regen','revive','shield','mana'].includes(e.kind)) || !!(cmd.heal||cmd.mana||cmd.shield);
    const summons=attached.some(e=>e.kind==='summon') || /소환|정령 교대|강림|계약/.test(name);
    let technique;
    if(cmd.defensive || /방패|방어|버티기|중갑|방벽|장벽|성벽|갑주|철갑/.test(name) && !event.targets.length)technique='guard';
    else if(summons)technique='invoke';
    else if(self || !event.targets.length && (restorative || /결계|태세|기도|마력 호흡|룬 각인|영창 강화|재생|축복|포효|함성|서약/.test(name)))technique='ward';
    else if(spell || event.magic && cmd.id!=='basic' || !cmd.mult && (cmd.status||cmd.debuff||cmd.detonate))technique='cast';
    else if(/연격|연속|연타|난무|난격|삼연|두 발톱|단두대의 춤/.test(name) || (cmd.hits||1)>1)technique='flurry';
    else if(/창|돌파|돌격|관통|일섬|찌르/.test(name))technique='thrust';
    else if(/그림자 습격|기습/.test(name))technique='ambush';
    else if(/송곳니|발톱|강하|물어|습격/.test(name))technique='pounce';
    else if(/강타|파쇄|일격|분쇄|압살|내리|철퇴|대심판/.test(name))technique='heavy';
    else if(/돌려|휩쓸|수확|가르기/.test(name) || area!=='single')technique='sweep';
    else technique='slash';
    let delivery='bolt';
    if(summons)delivery='summon';
    else if(technique==='guard' || technique==='ward' || self)delivery='aura';
    else if(/메테오|낙하|운석|별똥|스타폴|낙뢰|벼락|천벌|쏟아|화염비|소나기/.test(name))delivery='fall';
    else if(/지진|융기|균열|분쇄|영구동토|가시|빙하기|빙결진/.test(name))delivery='eruption';
    else if(/연쇄|체인|전이|연결/.test(target+' '+name))delivery='chain';
    else if(/레이저|광선|브레스|숨결|관통|절단|빔/.test(name+' '+target))delivery='beam';
    else if(/회오리|태풍|폭풍|소용돌이|토네이도/.test(name))delivery='vortex';
    else if(/탄막|흩뿌|연타|화살비|불사조군|난무/.test(name) || (spell?.hits||0)>1)delivery='volley';
    else if(area==='all' || /노바|파동|폭발|기폭|결계|장막|영역|대룬진/.test(name))delivery='pulse';
    let palette=ramps[school];
    if(school==='SPIRIT') {
      const element=attached.find(e=>e.kind==='summon')?.key || '';
      const accent=/fire|불정령|화염|이프리트|아그니|불씨|샐러맨더/.test(element+name)?'FIRE':
        /water|물정령|운디네|빙결/.test(element+name)?'ICE':/earth|땅정령|대지|노움/.test(element+name)?'EARTH':
        /dark|어둠|셰이드/.test(element+name)?'CURSE':/light|빛정령|루미나/.test(element+name)?'HOLY':null;
      if(accent)palette=[ramps.SPIRIT[0],ramps[accent][1],ramps[accent][2],ramps.SPIRIT[3]];
    }
    const times=rhythms[technique].slice();
    if(spell||event.ultimate) {times[0]+=tier*13;times[1]+=tier*8;times[2]+=tier*9;}
    if(delivery==='fall'||delivery==='vortex')times[1]+=45;
    return {technique,delivery,school,palette,seed,tier,area,self,melee:melee.has(technique),restorative,times,
      count:Math.min(4,Math.max(2,cmd.hits||spell?.hits||3)),
      variant:spell?(Number(spell.id.slice(-2))-1)%5:seed%5};
  }

  // Integer-line and filled facets keep large effects legible at the native pixel resolution.
  function path(c,color,points,width=1,fill=false) {
    if(points.length<2)return;
    c.beginPath();c.moveTo(round(points[0][0])+.5,round(points[0][1])+.5);
    for(let i=1;i<points.length;i++)c.lineTo(round(points[i][0])+.5,round(points[i][1])+.5);
    if(fill){c.closePath();c.fillStyle=color;c.fill();}
    else {c.strokeStyle=color;c.lineWidth=width;c.lineJoin='bevel';c.lineCap='butt';c.stroke();}
  }
  function ellipse(c,color,x,y,rx,ry,angle=0,span=TAU) {
    const pts=[],n=Math.max(6,Math.ceil(span*6));
    for(let j=0;j<=n;j++){const a=angle+span*j/n;pts.push([x+rx*Math.cos(a),y+ry*Math.sin(a)]);}
    path(c,color,pts);
  }
  function spark(c,x,y,r,color) {
    c.fillStyle=color;c.fillRect(round(x-r),round(y),Math.max(1,round(2*r+1)),1);
    c.fillRect(round(x),round(y-r),1,Math.max(1,round(2*r+1)));
  }
  const lights=new Map();
  function light(c,p,x,y,r,strength) {
    if(!lights.has(p[2])) {
      const sprite=document.createElement('canvas');sprite.width=sprite.height=32;
      const g=sprite.getContext('2d'),radial=g.createRadialGradient(16,16,0,16,16,16);
      radial.addColorStop(0,p[3]+'d9');radial.addColorStop(.23,p[2]+'a0');radial.addColorStop(.58,p[1]+'50');radial.addColorStop(1,p[0]+'00');
      g.fillStyle=radial;g.fillRect(0,0,32,32);lights.set(p[2],sprite);
    }
    c.save();c.globalAlpha*=strength;c.globalCompositeOperation='screen';
    c.drawImage(lights.get(p[2]),round(x-r),round(y-r),2*round(r),2*round(r));c.restore();
  }
  function crystal(c,p,x,y,s,a=0) {
    const vx=Math.cos(a)*s,vy=Math.sin(a)*s,wx=-Math.sin(a)*s*.43,wy=Math.cos(a)*s*.43;
    const tip=[x+vx,y+vy],tail=[x-vx*.9,y-vy*.9],l=[x+wx,y+wy],r=[x-wx,y-wy];
    path(c,p[1],[tip,l,tail,r],1,true);path(c,p[2],[tip,l,tail],1,true);path(c,p[3],[l,tip]);
  }
  function bolt(c,p,ax,ay,bx,by,seed,scale,branches=true) {
    const dx=bx-ax,dy=by-ay,len=Math.max(1,Math.hypot(dx,dy)),n=clamp(Math.ceil(len/12),3,13),pts=[[ax,ay]];
    for(let i=1;i<n;i++) {
      const t=i/n,k=(noise(seed,i)-.5)*Math.sin(t*PI)*scale;
      pts.push([ax+dx*t-dy/len*k,ay+dy*t+dx/len*k]);
    }
    pts.push([bx,by]);path(c,p[1],pts,3);path(c,p[3],pts);
    if(branches && n>4)for(let j=2;j<n-1;j+=4) {
      const [x,y]=pts[j],side=j%3?-1:1;
      path(c,p[2],[[x,y],[x+dx/len*3+dy/len*side*5,y+dy/len*3-dx/len*side*5],
        [x+dx/len*8+dy/len*side*7,y+dy/len*8-dx/len*side*7]]);
    }
  }
  function crest(c,f,x,y,r,phase,alpha=1) {
    c.save();c.globalAlpha*=alpha;
    const p=f.palette,outer=f.tier>=3?r+3:r,tilt=phase*(f.school==='CURSE'?-1:1);
    ellipse(c,p[1],x,y,outer,outer*.32);
    const n=f.school==='ICE'?6:f.school==='EARTH'?4:3+f.variant%3;
    for(let k=0;k<n;k++) {
      const a=tilt+k*TAU/n,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.32;
      path(c,p[2],[[px-Math.sin(a)*2,py+Math.cos(a)],[px,py-2],[px+Math.sin(a)*2,py-Math.cos(a)]]);
      if(f.tier>2)ellipse(c,p[2],x,y,r-2,(r-2)*.32,a+.12,TAU/n*.56);
    }
    c.restore();
  }
  function sigil(c,f,x,y,s,phase) {
    const p=f.palette;
    if(f.school==='FIRE') {
      for(let k=-1;k<=1;k++) {
        const d=k*s*.48,h=s*(1.05-.26*Math.abs(k));
        path(c,k?p[1]:p[2],[[x+d-3,y+s*.5],[x+d-2,y],[x+d+Math.sin(phase+k)*2,y-h],[x+d+4,y+s*.24]],1,true);
      }
      c.fillStyle=p[3];c.fillRect(round(x-1),round(y-2),2,4);
    } else if(f.school==='ICE') {
      for(let k=0;k<3;k++){const a=k*PI/3;path(c,p[2],[[x-Math.cos(a)*s,y-Math.sin(a)*s],[x+Math.cos(a)*s,y+Math.sin(a)*s]]);}
      crystal(c,p,x,y,Math.max(2,s*.59),-PI/2);
    } else if(f.school==='LIGHTNING') {
      path(c,p[2],[[x+s*.4,y-s],[x-s*.63,y+.4],[x,y+1],[x-s*.3,y+s],[x+s*.67,y-1],[x+1,y-1]],1,true);
    } else if(f.school==='EARTH') {
      crystal(c,p,x,y,s,-PI*.38);path(c,p[0],[[x-s*.54,y+s*.27],[x,y],[x+s*.21,y-2]]);
    } else if(f.school==='WIND') {
      for(let k=0;k<2;k++)ellipse(c,p[2+k],x+k,y+k,s,s*.55,phase+k*PI,PI*1.42);
    } else if(f.school==='CURSE'||f.school==='BLOOD') {
      ellipse(c,p[2],x,y,s*.8,s,phase,PI*1.5);
      path(c,p[1],[[x-s*.52,y-s],[x,y-1],[x+s*.55,y-s*.85],[x,y+s]],1,true);
      c.fillStyle=p[3];c.fillRect(round(x),round(y-1),1,2);
    } else if(f.school==='SPIRIT') {
      for(const side of [-1,1])path(c,p[1],[[x,y],[x+side*s,y-s*.78],[x+side*s*.72,y+s*.25],[x,y+s*.45]],1,true);
      crystal(c,p,x,y,s*.55,-PI/2);spark(c,x+s*.4,y-s*.55,1,p[3]);
    } else if(f.school==='BUFF'||f.school==='HOLY') {
      for(const side of [-1,1])path(c,p[1],[[x,y+s*.51],[x+side*s*.85,y-.3*s],[x+side*s*.8,y+.4*s]]);
      spark(c,x,y-s*.35,s*.65,p[3]);spark(c,x,y-s*.35,1,p[2]);
    } else {
      const pts=[];for(let k=0;k<=4;k++){const a=k*TAU/4+phase;pts.push([x+s*Math.cos(a),y+s*Math.sin(a)]);}
      path(c,p[2],pts);spark(c,x,y,s*.4,p[3]);
    }
  }
  function ribbon(c,p,x,y,dir,r,a,b,thickness) {
    const outer=[],inner=[],n=18;
    for(let i=0;i<=n;i++) {
      const t=i/n,q=mix(a,b,t),rx=Math.cos(q)*dir,ry=Math.sin(q)*.85;
      const w=thickness*Math.sin(t*PI)**.7+1;
      outer.push([x+r*rx,y+r*ry]);inner.push([x+(r-w)*rx,y+(r-w)*ry]);
    }
    path(c,p[1],outer.concat(inner.reverse()),1,true);path(c,p[3],outer.slice(5));path(c,p[2],outer.slice(1,8));
  }
  function weapon(c,f,src,dst,stage,t) {
    const dir=src.dir,x=src.x+dir*3,y=src.y,school=f.palette;
    const heavy=f.technique==='heavy',sweep=f.technique==='sweep',flurry=f.technique==='flurry';
    const r=clamp(Math.hypot(dst.x-x,dst.y-y)+4,23,heavy?49:40);
    if(stage==='prepare') {
      if(t>.46 && (heavy || f.technique==='thrust'||f.tier>=3)) {
        const q=(t-.46)/.54;spark(c,x-dir*(3+8*q),y-(heavy?15:2),1+3*q,school[2]);
      }
      return;
    }
    if(stage==='return')return;
    const sw=stage==='travel'?clamp((t-.38)/.62)*.68:.68+t*.32;
    if(sw<=0)return;
    if(f.technique==='thrust'||f.technique==='ambush') {
      const distance=stage==='travel'?mix(12,r+8,sw):r+8,offset=dir*distance;
      const axis=clamp((dst.y-y)/r,-.65,.65),px=x+offset,py=y+distance*axis;
      const back=distance-(f.technique==='ambush'?56:54),tail=[x+dir*back,y+back*axis];
      const spear=[[tail[0],tail[1]],[x+dir*(distance-13),py-3],[px,py],[x+dir*(distance-13),py+3]];
      path(c,school[0],spear,1,true);path(c,school[2],[tail,[px,py]],2);
      path(c,school[3],[[x+offset*.35,y+distance*.35*axis],[px,py]]);
      for(const side of [-1,1])path(c,school[1],[[tail[0]-dir*5,tail[1]+side*4],[tail[0]+dir*15,tail[1]+side*3]]);
      return;
    }
    if(flurry) {
      const streak=stage==='travel'?0:Math.min(f.count-1,Math.floor(t*f.count));
      const u=stage==='travel'?sw:clamp((t*f.count)%1+.18);
      for(let k=Math.max(0,streak-1);k<=streak;k++) {
        const a=k%2?1.3:-1.58,sign=k%2?-1:1;
        ribbon(c,school,x,y+k%2*3,dir,r-3-k,a,a+sign*(k<streak?1.8:2.45*u),4);
      }
    } else {
      const a=heavy?-2.36:sweep?-2.18:-1.58,b=heavy?1.15:sweep?1.65:1.02;
      ribbon(c,school,x,y,dir,r,mix(a,b,Math.max(0,sw-.72)),mix(a,b,sw),heavy?8:sweep?6:4);
      if(heavy || sweep)ribbon(c,[school[0],school[0],school[1],school[2]],x,y,dir,r-7,
        mix(a,b,Math.max(0,sw-.53)),mix(a,b,sw*.95),2);
    }
  }
  function point(f,src,dst,t,lane=0) {
    const u=clamp(t),dx=dst.x-src.x,dy=dst.y-src.y,ang=Math.sin(u*PI);
    if(f.delivery==='fall')return {x:dst.x+(1-u)*(src.dir*-24+lane*8),y:mix(Math.max(12,dst.y-77-f.tier*4),dst.y,u*u)};
    if(f.delivery==='eruption')return {x:mix(src.x,dst.x,u),y:mix(src.ground,dst.ground,u)-4};
    const arc=f.delivery==='vortex'?17: f.school==='EARTH'?18:f.school==='FIRE'?12:5;
    return {x:src.x+dx*u,y:src.y+dy*u-ang*(arc+lane*8)+ang*lane*2};
  }
  function trail(c,f,src,dst,t,lane=0) {
    if(t<=0)return;
    const p=f.palette,pt=point(f,src,dst,t,lane),size=(3.8+f.tier*.95)*dst.scale;
    const tail=point(f,src,dst,Math.max(0,t-.13),lane),a=Math.atan2(pt.y-tail.y,pt.x-tail.x);
    if(f.school==='LIGHTNING' || f.delivery==='chain') {
      const from=point(f,src,dst,Math.max(0,t-(f.delivery==='chain'?.95:.45)),lane);
      bolt(c,p,from.x,from.y,pt.x,pt.y,f.seed+Math.floor(t*6),14+2*f.tier);
      spark(c,pt.x,pt.y,size*.64,p[3]);return;
    }
    if(f.delivery==='beam') {
      const w=2+Math.floor(f.tier*.55);
      path(c,p[1],[[src.x,src.y],[pt.x,pt.y]],w+1);path(c,p[3],[[src.x,src.y],[pt.x,pt.y]]);
      for(let k=1;k<4;k++){const knot=point(f,src,dst,t*k/4);spark(c,knot.x,knot.y,1,p[2]);}
    } else if(f.delivery==='eruption') {
      for(let k=0;k<4;k++) {
        const q=point(f,src,dst,Math.max(0,t-k*.052));
        crystal(c,p,q.x,q.y-size*.6,size*(1-k*.14),-PI*.5+src.dir*.3);
      }
      return;
    } else {
      const pts=[];for(let i=0;i<6;i++){const k=point(f,src,dst,Math.max(0,t-i*.026),lane);pts.push([k.x,k.y]);}
      path(c,p[0],pts,3+f.tier*.35);path(c,p[1],pts.slice(0,5),2);path(c,p[2],pts.slice(0,3));
    }
    if(f.tier>=3 && !lane)light(c,p,pt.x,pt.y,size*2.35,.69);
    if(f.school==='ICE'||f.school==='EARTH')crystal(c,p,pt.x,pt.y,size*1.25,a);
    else if(f.school==='FIRE') {
      for(let k=1;k<=4;k++){
        const q=point(f,src,dst,t-k*.023,lane);
        c.fillStyle=k%2?p[1]:p[2];c.fillRect(round(q.x),round(q.y-Math.sin(t*9+k)*2),2,2);
      }
      const vx=Math.cos(a),vy=Math.sin(a),sideX=-vy,sideY=vx;
      const tailLength=size*(f.delivery==='fall'?4:2.5);
      path(c,p[1],[[pt.x+vx*size,pt.y+vy*size],[pt.x+sideX*size,pt.y+sideY*size],
        [pt.x-vx*tailLength-sideX*2,pt.y-vy*tailLength-sideY*2],
        [pt.x-vx*size-sideX*size,pt.y-vy*size-sideY*size]],1,true);
      crystal(c,p,pt.x,pt.y,size,a);spark(c,pt.x+vx,pt.y+vy,size*.43,p[3]);
    } else sigil(c,f,pt.x,pt.y,size+.5,t*3);
  }
  function impact(c,f,at,t,crit) {
    const p=f.palette,amp=(10+f.tier*3.2+(crit?3:0))*at.scale,spread=amp*(.40+t);
    if(!f.melee || crit)light(c,p,at.x,at.y,(f.melee?11:14+f.tier*2)*at.scale*(1+t*.4),clamp(.74-t*.48));
    if(f.technique==='guard'||f.delivery==='aura'||f.delivery==='summon') {
      for(let k=0;k<3+f.tier;k++){
        const a=k*TAU/(3+f.tier)+f.seed%6;
        const x=at.x+Math.cos(a)*spread*.88,y=at.y+Math.sin(a)*spread*.66-6*t;
        if(k%2)spark(c,x,y,1.5,p[2]);else crystal(c,p,x,y,2.2,-PI/2);
      }
      return;
    }
    const count=(f.melee?5:6)+Math.min(4,f.tier);
    for(let i=0;i<count;i++) {
      const a=i*TAU/count+(noise(f.seed,i)-.5)*.55,r=spread*(.66+noise(f.seed,i+25)*.58);
      const dx=Math.cos(a),dy=Math.sin(a),x=at.x+dx*r,y=at.y+dy*r*.83;
      if(f.school==='ICE'||f.school==='EARTH')crystal(c,p,x,y,(f.school==='ICE'?3.6:2.9)*at.scale*(1-.4*t),a);
      else if(f.school==='WIND')ellipse(c,p[i%2+1],at.x,at.y,r,r*.72,a,.48);
      else if(f.school==='CURSE' || f.school==='SPECIAL'||f.school==='SPIRIT'){
        if(i%3)spark(c,x,y,(1-t)*2+1,p[i%2+1]);else crystal(c,p,x,y,2.5,a);
      } else {
        const ray=[[at.x+dx*r*.54,at.y+dy*r*.48],[x,y]];
        path(c,p[0],ray,3);path(c,p[i%2+2],ray,i%3?1:2);
      }
    }
    if(t<.58)spark(c,at.x,at.y,(1-t)*Math.min(7,amp*.45),p[3]);
    if(f.delivery==='vortex'||f.delivery==='pulse')ellipse(c,p[2],at.x,at.y,spread,spread*.75,t,.9*TAU);
  }
  function commandFloor(c,f,at,stage,t,emitter) {
    if(f.melee||f.thief)return;
    const casting=stage==='prepare'||stage==='travel';
    if(!emitter && ['single','self'].includes(f.area) && !['eruption','fall','summon','aura','pulse','vortex'].includes(f.delivery))return;
    const grow=stage==='prepare'?.28+t*.65:stage==='return'?1-t*.48:1;
    const alpha=stage==='return'?1-t:casting?.65:1;
    const radius=(emitter?9+f.tier*1.4:11+f.tier*2.6)*at.scale;
    crest(c,f,at.x,at.ground,radius*grow,at.seed+(f.seed%173)*.032+t*.62,alpha);
    if(!emitter && ['fall','eruption'].includes(f.delivery) && stage==='travel'){
      for(let i=-1;i<2;i++){const lx=at.x+i*6;path(c,f.palette[1],[[lx,at.ground],[lx+i*2,at.ground-2-t*4]]);}
    }
  }
  function field(c,f,at,stage,t) {
    if(f.thief)return;
    if(f.melee || stage!=='hit' && stage!=='return')return;
    const large=f.tier>=3||['fall','vortex','eruption','summon'].includes(f.delivery);
    if(!large)return;
    const u=stage==='hit'?t:1+t*.5,fade=stage==='hit'?1:1-t;
    const rise=stage==='hit'?.45+.55*Math.sin(Math.min(1,t*1.8)*PI/2):1-t*.32;
    const unit=at.scale*(.56+f.tier*.13),x=at.x,y=at.y,ground=at.ground;
    const p=f.palette,n=f.tier>=4?5:3;
    c.save();c.globalAlpha*=fade*(f.area==='all'?.77:.92);
    if(f.school==='FIRE'){
      for(let i=0;i<n;i++){
        const off=(i/(n-1)-.5)*41*unit, h=(33+noise(f.seed,i)*26)*unit*rise,dx=(i%2?1:-1)*unit;
        const py=ground-2;
        path(c,p[0],[[x+off-5,py],[x+off-3,py-h*.35],[x+off-dx*4,py-h*.56],[x+off+dx*3,py-h],
          [x+off+dx,py-h*.52],[x+off+6,py-h*.58],[x+off+4,py]],1,true);
        path(c,p[1],[[x+off-3,py],[x+off+dx*2,py-h*.71],[x+off+dx,py-h*.26],[x+off+4,py-h*.34],[x+off+2,py]],1,true);
        path(c,p[2],[[x+off-1,py],[x+off+dx,py-h*.35],[x+off+2,py]],1,true);
      }
    } else if(f.school==='ICE'||f.school==='EARTH'){
      for(let i=0;i<n;i++){
        const lateral=i/(n-1)-.5, len=(22+23*(1-Math.abs(lateral)))*unit*rise;
        const angle=-PI/2+lateral*(f.school==='EARTH'?1.8:1.1),sy=ground+Math.abs(lateral)*2;
        crystal(c,p,x+lateral*34*unit+Math.cos(angle)*len*.4,sy+Math.sin(angle)*len*.63,len*.74,angle);
      }
    } else if(f.school==='LIGHTNING'){
      const fork=x+at.dir*7*unit,top=Math.max(15,y-46*unit),mid=y-17*unit;
      if(stage==='hit' && t<.78){
        bolt(c,p,fork,top,x,y,f.seed+Math.floor(u*4),14*unit);
        bolt(c,p,x-13*unit,mid-5,x+5*unit,y-4,f.seed+4,9*unit,false);
      }
    } else if(f.school==='WIND'){
      for(let i=0;i<4;i++) {
        const h=i*8*unit*rise,r=(24-i*2)*unit;
        const turn=u*2+i*1.15;
        ellipse(c,p[i%2+1],x,ground-3-h,r,r*.35,turn,1.4*PI);
        ellipse(c,p[2+i%2],x,ground-4-h,r-3,r*.31,turn+.3,.6*PI);
      }
    } else if(f.school==='CURSE'||f.school==='BLOOD'){
      const r=(21+3*u)*unit;
      for(const sign of [-1,1]){
        const px=x+sign*r*.7;
        path(c,p[0],[[px-sign*4,ground-2],[px+sign*4,y+2],[px+sign*6,y-6*rise],
          [px+sign*1,y-2],[px+sign*4,y-14*rise],[px+sign*8,y-17*rise],[px+sign*7,y+5],[px+sign*2,ground]],1,true);
        path(c,p[2],[[px+sign*6,y-6*rise],[px+sign*1,y-2],[px+sign*4,y-13*rise]]);
      }
      ellipse(c,p[1],x,y,r,r*.88,u+.1,PI*.77);
    } else if(f.school==='BUFF'||f.school==='HOLY'){
      for(const sign of [-1,1])for(let i=0;i<3;i++){
        const fromX=x+sign*(4+i*3)*unit,fromY=y+(8-i*3)*unit;
        const span=(9+i*2)*unit*rise;
        path(c,p[i%2+1],[[fromX,fromY],[fromX+sign*span,fromY-span*(.7+i*.2)],
          [fromX+sign*span*.65,fromY-2],[fromX,fromY+3]],1,true);
      }
      ellipse(c,p[3],x,y-11*unit,9*unit,2.4*unit);
    } else if(f.school==='SPIRIT'){
      const r=13*unit*rise;
      for(const side of [-1,1]){
        const a=u*1.4+(side<0?PI:0),dx=Math.cos(a)*r,dy=Math.sin(a)*r*.5;
        sigil(c,f,x+dx,y+dy-4,r*.46,a);
        ellipse(c,p[2],x,y-4,r,r*.53,a+.1,1.3);
      }
    } else {
      const r=25*unit*rise;
      for(let k=0;k<2;k++){
        const pts=[];for(let i=0;i<=3;i++){const a=i*TAU/3+k*PI/3+u*.25;pts.push([x+r*Math.cos(a),y+r*Math.sin(a)]);}
        path(c,p[k+1],pts);
      }
      ellipse(c,p[2],x,y,r+2,r+2,u,.87*TAU);
    }
    c.restore();
  }
  function knife(c,p,x,y,dx,dy){
    const h=Math.hypot(dx,dy)||1,ux=dx/h,uy=dy/h;
    const pt=(a,b)=>[x+ux*a-uy*b,y+uy*a+ux*b];
    path(c,p[0],[pt(-7,1),pt(-5,-3),pt(1,-1.6),pt(10,0),pt(0,2),pt(-4,2)],1,true);
    path(c,p[2],[pt(-2,-1),pt(9,0),pt(0,1.6)],1,true);
    path(c,p[3],[pt(-1,0),pt(8,0)]);
    path(c,p[1],[pt(-3,-3),pt(-3,3)],2);
    path(c,p[0],[pt(-4,0),pt(-8,0)],2);
  }
  function smoke(c,p,at,t,r=12){
    for(let i=0;i<7;i++){
      const a=i*2.4,x=at.x+Math.cos(a)*(r*t+3),y=at.y-7*t+Math.sin(a)*(r*t*.47+2);
      const size=(1-t)*3+1;c.fillStyle=p[i%2];c.fillRect(round(x-size),round(y-size),round(size*2),round(size*1.4)+1);
      if(i%2===0)c.fillRect(round(x-size-1),round(y),2,2);
    }
  }
  function thiefImpact(c,f,at,t,kind,crit){
    const p=kind==='bleed'?thiefInks.blood:kind==='poison'?thiefInks.venom:f.palette;
    if(f.tick||kind==='poison'||kind==='bleed'||f.thiefStyle==='poison'){
      for(let j=0;j<6;j++){
        const a=j*TAU/6,x=round(at.x+Math.cos(a)*(5+t*12)),y=round(at.y+Math.sin(a)*(3+t*7)+(kind==='bleed'?8*t:-6*t));
        if(kind==='bleed')path(c,p[2],[[x,y],[x-1,y+3],[x-3,y+6]],2);
        else {ellipse(c,p[1],x,y,2+(j%2),2+(j%2),0);c.fillStyle=p[3];c.fillRect(x-1,y-1,1,1);}
      }
    }else if(f.self){smoke(c,p,at,t,15);}
    else{
      const angle=f.seed%7+(f.thiefStyle==='flurry'?t*1.4:0),r=(crit||f.execution?20:13)*at.scale;
      for(let j=0;j<(crit||f.execution?6:3);j++){
        const a=angle+j*TAU/(crit||f.execution?6:3),cx=Math.cos(a),cy=Math.sin(a);
        const d=r*(.3+.7*t);path(c,p[0],[[at.x+cx*d,at.y+cy*d],[at.x+cx*(d+6),at.y+cy*(d+6)]],3);
        path(c,p[j%2+2],[[at.x+cx*d,at.y+cy*d],[at.x+cx*(d+7),at.y+cy*(d+7)]]);
      }
      if(t<.64)spark(c,at.x,at.y,(1-t)*5+1,p[3]);
      if(f.execution||f.ambush)ribbon(c,p,at.x,at.y,at.dir||1,16+t*13,2.8,4.9,2.5);
    }
  }
  function thiefCast(c,f,src,dst,stage,t,crit,kind){
    const p=f.palette;
    if(stage==='travel'&&f.delivery==='knife'){
      const x=mix(src.x,dst.x,t),arc=Math.sin(PI*t),y=mix(src.y,dst.y,t)-arc*10;
      const dx=dst.x-src.x,dy=dst.y-src.y-Math.cos(PI*t)*31;
      for(let i=1;i<=3;i++){
        const q=Math.max(0,t-i*.04);
        path(c,p[i===1?2:1],[[mix(src.x,dst.x,q),mix(src.y,dst.y,q)-Math.sin(PI*q)*10],[x,y]]);
      }
      knife(c,p,x,y,dx,dy);
    }else if(stage==='travel'&&f.delivery==='mist'){
      smoke(c,p,{x:mix(src.x,dst.x,t),y:mix(src.y,dst.y,t)-Math.sin(PI*t)*9},t,10);
    }else if(stage==='travel'&&(f.self||f.clone)){
      smoke(c,p,f.clone?dst:src,t,17);
    }else if(stage==='hit')thiefImpact(c,f,dst,t,kind,crit);
  }
  function silhouetteAura(c,at,style,ms,reduced){
    const p=style==='reaper'?thiefInks.venom:thiefInks.shadow, t=reduced?0:ms*.001;
    c.save();c.globalAlpha*=style==='reaper'?.70:.53;
    for(let i=0;i<8;i++){
      const phase=(i*.137+t*.32)%1,a=i*2.4,y=at.ground-2-phase*(style==='reaper'?27:12),x=at.x+Math.cos(a+phase)*at.radius;
      const n=phase<.55?2:1;c.fillStyle=p[i%3];c.fillRect(round(x),round(y),n,n+1);
    }
    c.restore();
  }
  function cast(c,f,src,dst,stage,t,crit,kind) {
    if(f.thief){thiefCast(c,f,src,dst,stage,t,crit,kind);return;}
    if(f.melee){if(stage==='hit')impact(c,f,dst,t,crit);return;}
    if(stage==='travel') {
      if(f.delivery==='aura'||f.delivery==='summon') {
        const y=mix(dst.ground-3,dst.y,t),r=(4+f.tier)*dst.scale;
        sigil(c,f,dst.x,y,r,t*2);ellipse(c,f.palette[2],dst.x,y,7+t*7,(7+t*7)*.32,t,1.6*PI);
      } else if(f.delivery==='volley'){
        for(let k=0;k<3;k++)trail(c,f,src,dst,clamp(t*1.42-k*.18),k-1);
      } else {
        trail(c,f,src,dst,t);
        if(f.delivery==='vortex') {
          const q=point(f,src,dst,t);
          for(let j=0;j<3;j++)ellipse(c,f.palette[1+j%2],q.x,q.y+j*2,4+j*3,2+j,t*4+j,1.35*PI);
        }
      }
    }
    if(stage==='hit')impact(c,f,dst,t,crit);
    if(stage==='return' && !f.melee && t<.72) {
      c.save();c.globalAlpha*=1-t/.72;const k=f.tier>2?4:2;
      for(let j=0;j<k;j++){
        const rx=(noise(f.seed,j+14)-.5)*26*dst.scale;
        spark(c,dst.x+rx,dst.y-3-t*(7+j*2)+j%3*4,1+(j===0?.5:0),f.palette[1+j%2]);
      }
      c.restore();
    }
  }
  function emitter(c,f,src,stage,t) {
    if(f.melee||stage!=='prepare')return;
    if(f.thief){if(f.self||f.clone)smoke(c,f.palette,src,t,10);else if(t>.48)spark(c,src.x,src.y,1+2*t,f.palette[2]);return;}
    const r=(3+t*(4+f.tier))*src.scale, x=src.x+src.dir*3,y=src.y-3;
    sigil(c,f,x,y,r,t*2+f.variant);
    for(let j=0;j<2+Math.min(f.tier,3);j++) {
      const a=f.seed%TAU+j*TAU/(2+Math.min(f.tier,3))+t*.6,d=14-t*9;
      spark(c,x+d*Math.cos(a),y+d*Math.sin(a),1,f.palette[2]);
    }
  }
  global.CaladorBattleEffects=Object.freeze({profile,weapon,commandFloor,field,cast,emitter,silhouetteAura,hitTimeline,hitMoment,frozenBetween});
})(globalThis);
