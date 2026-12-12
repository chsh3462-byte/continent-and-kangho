// Point-to-point exploration. Visual animation never advances a turn or changes a location.
(() => {
  'use strict';
  const W=480, H=240;
  const sites=[
    ['academy','마법 학원','academy',211,103,'#98c6e2'],
    ['barracks','기사 사관학교','fort',292,120,'#e2af71'],
    ['altar','원소의 제단','altar',220,53,'#ffc879'],
    ['forest','정령의 숲','forest',126,64,'#8ed8b7'],
    ['tower','부유 마도탑','tower',366,82,'#c2a7e9'],
    ['archive','금지된 서고','archive',125,126,'#ca96d4'],
    ['graveyard','언데드 묘지','graves',196,172,'#a5c7cd'],
    ['abyss','심연의 틈','rift',364,171,'#e18e91'],
    ['shrine','생명의 성소','shrine',305,36,'#fae7a2'],
    ['throne','아크리치의 왕좌','throne',51,100,'#c5aadf'],
    ['holy','성국','basilica',412,45,'#ffe4a6'],
    ['battlefield','무한 전쟁터','war',278,197,'#e7a578'],
    ['hideout','이교도 은신처','hideout',69,176,'#af9abc'],
    ['guild','도적 길드','hideout',167,100,'#e7bb81'],
    ['darkSanctum','어둠의 성소','shrine',112,187,'#bab0ee']
  ].map(([id,name,kind,mx,my,color])=>Object.freeze({id,name,kind,mx,my,color}));
  const locations=new Map(sites.map(s=>[s.id,s]));
  const hubZones=Object.freeze({
    academy:'1-3',barracks:'1-2',altar:'4-2',forest:'4-1',tower:'5-1',
    archive:'6-4',graveyard:'6-3',abyss:'8-3',shrine:'7-4',throne:'7-3',
    holy:'2-1',battlefield:'3-1',hideout:'6-1'
  });
  const nativeHubArt=new Map();
  const source=document.currentScript?.src;
  const assetUrl=path=>source?new URL('./art/'+path,source).href:'game/art/'+path;
  const residents=Object.freeze({
    academy:    {name:'에다',role:'마법 학원 교수',x:303,y:173,period:3400,light:.60},
    barracks:   {name:'브렌',role:'검술 교관',x:314,y:172,period:2600,light:-.56},
    altar:      {name:'사하',role:'원소 제관',x:280,y:170,period:3100,light:.42},
    forest:     {name:'로완',role:'정령 목동',x:309,y:177,period:3800,light:.72},
    tower:      {name:'나이마',role:'천문 관측사',x:299,y:172,period:4400,light:-.47},
    archive:    {name:'로엔',role:'금서 사서',x:317,y:173,period:3700,light:.56},
    graveyard:  {name:'마르타',role:'묘지기',x:295,y:175,period:3900,light:-.68},
    abyss:      {name:'이단',role:'심연의 뱃사공',x:308,y:172,period:3100,light:.48},
    shrine:     {name:'세라',role:'성물 약제사',x:300,y:172,period:3300,light:-.63},
    throne:     {name:'오르셴',role:'왕좌의 시종장',x:302,y:169,period:4200,light:.46},
    holy:       {name:'루시아',role:'성당의 종지기',x:315,y:174,period:2400,light:.72},
    battlefield:{name:'하겐',role:'전장 보급관',x:300,y:176,period:2900,light:-.60},
    hideout:    {name:'미라',role:'밤길의 정보상',x:303,y:175,period:3600,light:.50},
    guild:      {name:'렌',role:'길드 시험관',x:304,y:173,period:2900,light:.54},
    darkSanctum:{name:'누아',role:'밤의 파수꾼',x:299,y:174,period:4200,light:-.55}
  });
  const residentFrames=new Map(), residentLoads=new Map();
  function loadResident(id){
    if(residentFrames.has(id))return Promise.resolve(residentFrames.get(id));
    if(!residentLoads.has(id)){
      const load=new Promise(resolve=>{
        const img=new Image();
        img.onload=()=>{residentFrames.set(id,img);resolve(img);};
        img.onerror=()=>resolve(null);
        img.src=assetUrl('npcs/'+id+'.webp');
      }).finally(()=>residentLoads.delete(id));
      residentLoads.set(id,load);
    }
    return residentLoads.get(id);
  }
  const continentUrl=source ? new URL('./art/regions/continent.webp',source).href : 'game/art/regions/continent.webp';
  const customHubs=new Set(['guild','darkSanctum']),customArt=new Map();
  function loadHub(id){
    if(!customHubs.has(id))return window.CaladorScenery?.load(hubZones[id])||Promise.resolve(null);
    if(!customArt.has(id)){
      const request=new Promise(resolve=>{
        const img=new Image();img.onload=()=>resolve(img);
        img.onerror=()=>{customArt.delete(id);resolve(null);};img.src=assetUrl('hubs/'+id+'.webp');
      });
      customArt.set(id,request);
    }
    return customArt.get(id);
  }
  const roadPairs=[
    ['academy','barracks'],['academy','altar'],['academy','forest'],['academy','archive'],
    ['forest','throne'],['forest','altar'],['barracks','tower'],['barracks','graveyard'],
    ['altar','shrine'],['shrine','holy'],['holy','tower'],['graveyard','battlefield'],
    ['abyss','battlefield'],['tower','abyss'],['archive','hideout'],['archive','graveyard'],
    ['throne','hideout'],['academy','guild'],['guild','archive'],['hideout','darkSanctum'],['darkSanctum','graveyard']
  ];
  function rng(seed) {
    let state=seed>>>0;
    return () => ((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  }
  function mix(a,b,t) {
    const n=parseInt(a.slice(1),16), m=parseInt(b.slice(1),16);
    const channel = shift => Math.round(((n>>shift)&255)*(1-t)+((m>>shift)&255)*t);
    return 'rgb('+[16,8,0].map(channel).join(',')+')';
  }
  function rect(c,color,x,y,w,h) {
    c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function line(c,color,x1,y1,x2,y2,weight=1) {
    const count=Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1);
    for(let i=0;i<=count;i++) rect(c,color,x1+(x2-x1)*i/count,y1+(y2-y1)*i/count,weight,weight);
  }
  function poly(c,color,points) {
    const ys=points.map(p=>p[1]);
    c.fillStyle=color;
    for(let y=Math.max(-400,Math.floor(Math.min(...ys)));y<Math.ceil(Math.max(...ys));y++) {
      const cuts=[], middle=y+.5;
      for(let i=0,j=points.length-1;i<points.length;j=i++) {
        const a=points[i],b=points[j];
        if((a[1]>middle)!==(b[1]>middle)) cuts.push(a[0]+(middle-a[1])*(b[0]-a[0])/(b[1]-a[1]));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i+1<cuts.length;i+=2) {
        const x=Math.ceil(cuts[i]-.5);c.fillRect(x,y,Math.ceil(cuts[i+1]-.5)-x,1);
      }
    }
  }
  function oval(c,color,x,y,rx,ry) {
    c.fillStyle=color;
    for(let row=-Math.floor(ry);row<=ry;row++){
      const dx=Math.round(rx*Math.sqrt(Math.max(0,1-row*row/(ry*ry))));
      c.fillRect(Math.round(x)-dx,Math.round(y)+row,dx*2+1,1);
    }
  }
  function star(c,x,y,col){
    rect(c,col,x-1,y,3,1);rect(c,col,x,y-1,1,3);
  }
  const themes={
    academy:['#28354f','#b0828a','#f1bf94','#585d78','#405a68','#254c54','#465657','#788379','#324a4b'],
    grove:['#233745','#799998','#e2d198','#648a88','#426c6c','#285453','#4e6656','#869579','#324c42'],
    night:['#232640','#635876','#a494ad','#53536d','#404660','#29394b','#454e59','#6b7180','#303747'],
    ember:['#382e41','#a66971','#e8a77e','#745866','#594958','#423b46','#645659','#92776c','#493e45'],
    dawn:['#445071','#c29b92','#ffe1a4','#928297','#72788b','#4c6267','#797b74','#a7a492','#515d5b']
  };
  function palette(site) {
    if(['forest','shrine'].includes(site.id))return themes.grove;
    if(['archive','graveyard','throne','hideout','tower'].includes(site.id))return themes.night;
    if(['abyss','battlefield'].includes(site.id))return themes.ember;
    if(['holy','altar'].includes(site.id))return themes.dawn;
    return themes.academy;
  }
  function mountains(c,r,p,baseline,relief,distance) {
    // Several connected massifs share saddles and foothills, leaving a low river valley.
    const anchors=distance===0
      ? [[-5,.66],[20,.48],[32,.55],[52,.32],[71,.44],[99,.74],[111,.55],[129,.63],[149,.94],[160,.83],[167,1.13],[184,.65],[193,.73],[213,.34],[231,.53],[250,.41],[268,.63],[281,.56],[294,.27],[314,.31],[337,.12],[363,.33],[374,.21],[396,.67],[407,.57],[425,.99],[432,.81],[446,.88],[466,.46],[484,.55]]
      : [[-4,.4],[17,.61],[34,.52],[50,.83],[75,.47],[88,.57],[111,.32],[130,.48],[144,.24],[169,.43],[191,.62],[207,.52],[225,.77],[249,.49],[269,.55],[287,.35],[311,.24],[325,.12],[343,.2],[360,.41],[373,.36],[395,.53],[414,.37],[438,.62],[461,.41],[487,.64]];
    const ridge=[];
    for(let i=0;i<anchors.length-1;i++){
      const [x0,z0]=anchors[i],[x1,z1]=anchors[i+1], n=Math.ceil((x1-x0)/3);
      for(let k=0;k<n;k++){
        const t=k/n;
        ridge.push([x0+(x1-x0)*t,baseline-relief*(z0+(z1-z0)*t)+(r()-.5)*2]);
      }
    }
    ridge.push([486,baseline-relief*anchors.at(-1)[1]]);
    const color=distance===0?p[3]:p[4];
    poly(c,color,[...ridge,[W+50,140],[-25,140]]);
    for(let i=1;i<ridge.length-1;i++){
      const [x,y]=ridge[i];
      if(y<ridge[i-1][1] && y<=ridge[i+1][1] && y<baseline-relief*.59) {
        const siz=Math.max(2,(baseline-y)*.59);
        poly(c,mix(color,p[2],distance===0?.34:.13),[[x,y],[x+siz*.38,y+siz*.38],[x+siz*.25,y+siz*.31],[x+siz*.55,y+siz*.68],[x+siz*.38,y+siz*.52],[x+siz*.61,y+siz],[x+siz*.22,y+siz*.64],[x+siz*.1,y+siz*.3],[x-1,y+siz*.2],[x-3,y+siz*.27]]);
        if(distance===0&&siz>16){
          line(c,mix(color,p[2],.45),x-1,y+2,x-5,y+8);
          line(c,mix(color,p[2],.22),x+4,y+9,x+6,y+14);
        }
      }
    }
  }
  function pine(c,x,y,h,dark,light) {
    const b=Math.max(2,Math.round(h*.22));rect(c,dark,x-1,y-h*.66,2,h*.66);
    for(let i=0;i<4;i++){
      const base=y-h+i*h*.22, w=b*(.4+i*.21);
      poly(c,dark,[[x,base],[x+w+1,base+h*.39],[x+w*.42,base+h*.34],[x+w*.23,base+h*.38],[x-1,base+h*.34],[x-w*.58,base+h*.41],[x-w,base+h*.38]]);
      poly(c,light,[[x,base+1],[x-1,base+h*.25],[x-w*.75,base+h*.35],[x-w*.38,base+h*.21]]);
    }
  }
  function sky(c,r,site,p) {
    for(let y=0;y<125;y+=2){
      const t=y/124, col=t<.57?mix(p[0],p[1],t/.57):mix(p[1],p[2],(t-.57)/.43);
      rect(c,col,0,y,W,2);
    }
    for(let i=0;i<55;i++) {const x=r()*W,y=r()*61;rect(c,'rgba(247,229,202,'+(.13+r()*.49)+')',x,y,1,1);}
    const lunar=palette(site)===themes.night;
    const sx=lunar?319:344,sy=lunar?43:74, glow=lunar?'#efe3be':'#ffe5ab';
    oval(c,lunar?'rgba(208,190,216,.09)':'rgba(255,219,158,.12)',sx,sy,24,24);
    oval(c,lunar?'rgba(215,198,221,.12)':'rgba(255,217,152,.20)',sx,sy,17,17);
    oval(c,glow,sx,sy,lunar?9:13,lunar?9:13);
    if(lunar) {oval(c,mix(p[0],p[1],.52),sx-4,sy-3,8,8);}
    for(let i=0;i<27;i++){
      const x=r()*490-18,y=10+r()*86,w=7+r()*36;
      const cloud=lunar?'rgba(192,177,206,.17)':'rgba(255,200,169,.36)';
      poly(c,cloud,[[x,y+3],[x+w*.15,y+2],[x+w*.4,y+1],[x+w*.62,y-2],[x+w*.8,y-2],[x+w*.71,y],[x+w,y],[x+w*.8,y+2],[x+w*.4,y+3]]);
      rect(c,lunar?'rgba(220,211,225,.25)':'rgba(255,223,185,.54)',x+w*.4,y+3,w*.45,1);
    }
    mountains(c,r,p,107,42,0);mountains(c,r,p,118,27,1);
    for(let x=0;x<W;x+=3) {
      const top=115+Math.sin(x/30)*3+Math.cos(x/56)*3;
      pine(c,x,132,132-top+r()*8,p[5],mix(p[5],p[4],.55));
    }
    rect(c,mix(p[4],p[2],.37),0,127,W,19);
    for(let k=0;k<180;k++) {
      const x=r()*W,y=127+r()*17;
      rect(c,mix(p[4],p[2],r()*.7),x,y,2+r()*13,1);
    }
    // The far citadel leaves a small human-scale landmark against the mountains.
    for(let i=0;i<12;i++) {
      const x=259+i*5,y=117+r()*6,h=3+r()*11;
      rect(c,p[5],x,y-h,4,h+4);poly(c,p[5],[[x-1,y-h],[x+2,y-h-5],[x+5,y-h]]);
      if(i%3===0)rect(c,p[2],x+1,y-h+2,1,2);
    }
  }
  function paving(c,r,p,natural) {
    poly(c,p[6],[[-2,134],[W,142],[W,242],[-2,242]]);
    // Perspective rows are staggered and individually chipped.
    let y=135,row=0;
    while(y<241) {
      const h=3+(y-131)*.115,w=h*(natural?3.8:2.9);
      for(let j=-2;j<W/w+2;j++) {
        const x=(j+(row%2)*.5)*w, top=y+r()*1.5;
        const col=natural?mix(p[6],p[7],r()*.22):mix(p[6],p[7],.19+r()*.26);
        if(natural) {
          rect(c,col,x,top,w*.5,1);continue;
        }
        const variation=(r()-.5)*w*.13;
        poly(c,col,[[x+1,top+1],[x+w*.77,top],[x+w+variation,top+h*.44],[x+w*.76+variation,top+h*.89],[x+w*.16,top+h*.92],[x-w*.14,top+h*.47]]);
        if(r()>.38) rect(c,mix(p[6],p[7],.53),x+2,top+1,w*(.18+r()*.39),1);
        if(r()>.7) {rect(c,p[8],x+1,top+h*.63,w*.15,1);rect(c,p[8],x+w*.14,top+h*.63+1,2,1);}
      }
      y+=h;row++;
    }
    for(let i=0;i<(natural?345:115);i++) {
      const x=r()*W, y=143+r()*99;
      if(!natural && x>80 && x<414 && y>147 && y<214)continue;
      const col=mix(p[8],p[7],r()*.7);
      rect(c,col,x,y,1+r()*3,1);
      if(natural || i%7===0) {
        line(c,p[8],x,y,x-2,y-3);line(c,p[7],x,y,x+1,y-4);
      }
    }
  }
  function forestEdge(c,r,x,y,w,h,shade,light) {
    for(let k=0;k<Math.floor(w/3);k++) {
      const u=r(),px=x+w*u,py=y+r()*8;
      pine(c,px,py,(.45+r()*.55)*(h*(.66+.4*Math.sin(u*Math.PI))),shade,light);
    }
  }
  function brickwork(c,r,x,y,w,h,face,lit){
    rect(c,face,x,y,w,h);
    for(let j=1;j<h-2;j+=4){
      for(let k=1-(j%8===1?4:0);k<w-2;k+=9) {
        const lx=Math.max(1,k+1), width=Math.min(w-1-lx,5+Math.floor(r()*4));
        if(width>0)rect(c,r()>.5?lit:'rgba(13,27,39,.15)',x+lx,y+j,width,1);
        if(k>0 && r()>.42)rect(c,'rgba(13,27,39,.25)',x+k,y+j+1,1,2);
      }
    }
  }
  function windowArch(c,x,y,w,h,lit) {
    const cap=Math.max(2,Math.floor(w/3));
    poly(c,'#293340',[[x,y+h],[x,y+cap],[x+w/2,y],[x+w,y+cap],[x+w,y+h]]);
    poly(c,lit,[[x+1,y+h-1],[x+1,y+cap+1],[x+w/2,y+2],[x+w-1,y+cap+1],[x+w-1,y+h-1]]);
    rect(c,'#65574e',x+Math.floor(w/2),y+4,1,h-4);rect(c,'#89715e',x,y+h*.65,w,1);
    rect(c,'#d2b498',x-1,y+h,w+2,1);
  }
  function tower(c,r,x,y,w,h,roofHeight,theme,gate=false) {
    const a=theme, top=y-h,side=Math.floor(w*.24);
    brickwork(c,r,x,top,w,h,a.wall,a.block);
    brickwork(c,r,x+w-side,top,side,h,a.shadow,a.blockShadow);
    rect(c,a.dark,x,top,2,h);rect(c,a.trim,x+2,top,2,h);
    rect(c,a.dark,x+w-2,top,2,h);
    rect(c,a.shadow,x,top+h*.5,w,3);rect(c,a.trim,x,top+h*.5,w,1);
    rect(c,a.dark,x-2,top-1,w+4,4);rect(c,a.trim,x-3,top-2,w+6,2);
    const peak=x+w*.46,ridge=top-roofHeight;
    poly(c,a.dark,[[x-5,top-3],[peak,ridge-2],[x+w+5,top-3],[x+w,top],[x-2,top]]);
    poly(c,a.roof,[[x-3,top-4],[peak,ridge],[x+w*0.63,top-3]]);
    poly(c,a.roofShadow,[[peak,ridge],[x+w+3,top-3],[x+w*.63,top-3]]);
    for(let v=4;v<roofHeight;v+=4){
      const t=v/roofHeight,lo=peak+(x-3-peak)*t,hi=peak+(x+w+3-peak)*t;
      line(c,a.seam,lo,ridge+v,hi,ridge+v);
      for(let j=lo+2+(v%8);j<hi-2;j+=6) rect(c,a.dark,j,ridge+v-1,1,1);
    }
    line(c,a.trim,peak,ridge,x-3,top-4); rect(c,a.gold,peak,ridge-7,1,7);star(c,Math.round(peak),Math.round(ridge-8),a.gold);
    const n=w>27?2:1;
    for(let i=0;i<n;i++)windowArch(c,x+Math.floor(w*(i+.58)/(n+.3))-2,top+6,5,8,a.lamp);
    if(gate) {
      const dx=x+w*.36,dw=Math.floor(w*.32);
      poly(c,a.dark,[[dx,y],[dx,y-15],[dx+dw*.5,y-22],[dx+dw,y-15],[dx+dw,y]]);
      for(let k=1;k<dw-1;k+=3)rect(c,'#75614c',dx+k,y-13,1,13);
      rect(c,a.gold,dx+dw*.68,y-7,2,1);
    } else if(h>27)windowArch(c,x+w*.36-2,y-13,4,7,a.lamp);
    rect(c,a.dark,x-1,y-2,w+2,2);rect(c,a.trim,x-1,y-3,w+2,1);
  }
  function architecture(c,r,site) {
    const holy=['holy','shrine'].includes(site.id), dark=['archive','throne','tower','hideout'].includes(site.id);
    const a={
      wall:dark?'#615b6a':holy?'#b6ac95':'#94867c',shadow:dark?'#464354':holy?'#8b897b':'#666b6b',
      block:dark?'#777283':holy?'#cfc4a6':'#b1a397',blockShadow:dark?'#515466':'#85857c',
      roof:holy?'#5b888a':dark?'#54526f':'#54748a',roofShadow:dark?'#45445e':'#435567',seam:holy?'#82a19d':dark?'#777186':'#788c99',
      dark:'#33404c',trim:holy?'#ddc697':'#b9a68c',lamp:dark?'#cec3ed':'#ffe8a7',gold:'#e4bd73'
    };
    if(site.kind==='fort'||site.kind==='war') { a.roof='#896b67';a.roofShadow='#66535a';a.seam='#ab8175';}
    if(site.kind==='tower') {
      const ledge=118;
      poly(c,'#384354',[[36,ledge-1],[133,ledge-1],[121,ledge+13],[106,ledge+15],[91,ledge+36],[80,ledge+22],[70,ledge+27],[61,ledge+13]]);
      for(let i=0;i<5;i++)line(c,'#63617a',48+i*15,ledge+1,58+i*11,ledge+11+(i%3)*5,2);
      tower(c,r,53,ledge,28,40,20,a);tower(c,r,78,ledge,35,63,32,a,true);tower(c,r,108,ledge-4,16,29,21,a);
      return;
    }
    if(site.kind==='throne') {
      tower(c,r,25,141,18,48,27,a);tower(c,r,76,139,18,57,35,a);
      brickwork(c,r,39,103,43,38,a.wall,a.block);
      for(let i=0;i<5;i++)rect(c,a.trim,39+i*10,100,5,5);
      windowArch(c,51,107,15,27,'#927fa2'); return;
    }
    if(site.kind==='archive'||site.kind==='hideout') {
      tower(c,r,33,145,50,28,24,a,true);tower(c,r,77,143,23,41,24,a);
      for(let i=0;i<6;i++)pine(c,15+i*17,146+r()*6,18+r()*20,'#31404c','#55616a');return;
    }
    // Main hall, fenestrated gallery and shorter watchtower overlap in depth.
    tower(c,r,27,137,22,50,24,a);tower(c,r,75,132,19,58,27,a);
    brickwork(c,r,35,99,91,42,a.wall,a.block);
    poly(c,a.roofShadow,[[28,98],[47,78],[112,78],[133,99]]);
    for(let i=0;i<4;i++)line(c,a.seam,44-i*4,82+i*4,115+i*4,82+i*4);
    rect(c,a.dark,30,98,100,3);rect(c,a.trim,31,101,100,2);
    for(let i=0;i<7;i++){windowArch(c,41+i*11,110,5,14,a.lamp);rect(c,a.shadow,39+i*11,126,2,14);}
    tower(c,r,43,144,29,74,34,a,true);
    tower(c,r,100,143,27,46,23,a,true);
    if(holy) {rect(c,a.gold,54,21,1,8);rect(c,a.gold,52,24,5,1);}
    for(const [bx,by] of [[72,107],[94,106],[127,125]]) {
      poly(c,holy?'#6886a0':'#a45557',[[bx,by],[bx+5,by],[bx+5,by+13],[bx+2,by+11],[bx,by+14]]);
      line(c,a.gold,bx+2,by+3,bx+2,by+8);
    }
  }

  function broadleaf(c,r,x,y,h,foliage) {
    // Branch tips carry shaded leaf clusters in silhouette, mid-tone and rim light.
    const crownY=y-h*.75;
    poly(c,'#2d393b',[[x-5,y],[x-2,y-h*.5],[x-10,crownY],[x-19,crownY-6],[x-10,crownY-5],[x-2,y-h*.57],[x+5,y-h*.66],[x+10,y-h*.84],[x+14,y-h*.89],[x+8,y-h*.61],[x+2,y-h*.42],[x+4,y],[x+8,y+2]]);
    line(c,'#7e7660',x-1,y-1,x,y-h*.47);line(c,'#a18c68',x,y-h*.49,x+6,y-h*.68);
    const lobes=[[-.32,-.75,.22],[-.21,-.89,.20],[-.05,-.84,.26],[.02,-1,.19],[.23,-.91,.19],[.33,-.76,.20],[.13,-.7,.22],[-.14,-.70,.16]];
    for(const [dx,dy,size] of lobes){
      const cx=x+dx*h,cy=y+dy*h,w=size*h;
      oval(c,foliage[0],cx,cy,w,w*.58);
      for(let n=0;n<13;n++){
        const ang=(n/13)*Math.PI*2,s=w*(.19+r()*.15),tx=cx+Math.cos(ang)*w*.82,ty=cy+Math.sin(ang)*w*.42;
        oval(c,foliage[0],tx,ty,s,s*.66);
        if(n>5)oval(c,foliage[1],tx-1,ty-1,s*.9,s*.55);
      }
      oval(c,foliage[1],cx-1,cy-w*.12,w*.86,w*.4);
      for(let k=0;k<24;k++){
        const dx=(r()*2-1)*w*.76,dy=(r()*2-1)*w*.39;
        if(dx*dx/(w*w)+dy*dy/(w*w*.2)>.68)continue;
        rect(c,dy<0 && k%3===0?foliage[3]:foliage[2],cx+dx,cy+dy,1+r()*3,1);
      }
    }
  }
  function obelisk(c,x,y,h,col) {
    const w=Math.max(3,h*.16);
    poly(c,'#373e4e',[[x-w-2,y],[x-w*.65,y-h*.72],[x,y-h-2],[x+w*.75,y-h*.72],[x+w+2,y]]);
    poly(c,mix(col,'#526072',.38),[[x-w,y-2],[x-w*.48,y-h*.7],[x,y-h],[x+1,y-3]]);
    poly(c,mix(col,'#384455',.63),[[x+1,y-3],[x,y-h],[x+w*.55,y-h*.7],[x+w,y-2]]);
    line(c,col,x-1,y-h*.74,x-2,y-h*.43);
    line(c,col,x-2,y-h*.43,x+1,y-h*.35);rect(c,col,x-1,y-h*.26,2,2);
  }
  function sanctuary(c,r,site,p) {
    if(site.kind==='forest'){
      broadleaf(c,r,86,145,86,['#23484a','#32605a','#57806a','#a7bc85']);
      for(let i=0;i<6;i++) {
        const x=24+i*22,y=137+(i%2)*4;
        obelisk(c,x,y,8+r()*11,'#a9c5a1');star(c,x+3,y-13,site.color);
      }
      return;
    }
    if(site.kind==='graves'){
      for(let i=0;i<15;i++){
        const x=18+(i%8)*16+(i>7?6:0),y=132+Math.floor(i/8)*11+(i%3)*2;
        obelisk(c,x,y,6+r()*6,'#9cabb1');
        if(i%3===0){rect(c,'#8f9ba4',x-4,y-9,9,2);rect(c,'#8f9ba4',x-1,y-14,2,12);}
      }
      broadleaf(c,r,16,143,40,['#303643','#434956','#59616a','#70787d']);return;
    }
    if(site.kind==='rift') {
      for(let i=0;i<10;i++)obelisk(c,21+i*13,137+(i%3)*3,12+r()*25,'#b46e86');
      poly(c,'#3e3046',[[64,139],[75,114],[72,104],[83,97],[91,69],[95,102],[92,115],[99,119],[87,141]]);
      line(c,'#e18a98',91,71,86,102,2);line(c,'#e18a98',86,102,77,110,2);line(c,'#ffa988',78,111,82,120);line(c,'#e18a98',82,120,74,137,2);return;
    }
    if(site.kind==='altar'||site.kind==='shrine') {
      for(let i=0;i<4;i++) {
        const x=85,y=141-i*3,s=43-i*5;
        poly(c,i%2?p[8]:p[7],[[x-s,y],[x-8,y-9],[x+s,y-3],[x+5,y+8]]);
      }
      for(const [x,y,h] of [[53,133,19],[101,128,20],[117,139,13],[79,141,12]])obelisk(c,x,y,h,site.color);
      const y=108;
      poly(c,'#495867',[[75,y],[84,y-19],[94,y],[84,y+18]]);
      poly(c,site.color,[[76,y],[84,y-18],[86,y],[84,y+12]]);
      poly(c,'#91a6ab',[[86,y],[84,y-18],[92,y],[84,y+12]]);
      return;
    }
    architecture(c,r,site);
  }
  function lamp(c,x,y,tall=false) {
    const h=tall?30:19, top=y-h;
    oval(c,'rgba(27,39,44,.24)',x+4,y,7,2);
    rect(c,'#334046',x-2,y-3,5,3);rect(c,'#44484a',x-1,top+3,3,h-4);rect(c,'#a7956c',x-1,top+4,1,h-6);
    oval(c,'rgba(255,203,124,.11)',x,top,7,8);
    poly(c,'#384349',[[x-4,top-4],[x,top-7],[x+4,top-4],[x+3,top+3],[x,top+5],[x-3,top+3]]);
    rect(c,'#f0ac68',x-2,top-3,5,5);rect(c,'#fff0b3',x-1,top-3,2,4);
    rect(c,'#6f6557',x,top-3,1,5);rect(c,'#d8b178',x-3,top-5,7,1);
  }
  function railing(c,r,p) {
    const top=x=>136+Math.round((x-130)*.023);
    for(let x=136;x<W;x++) {
      const y=top(x);
      rect(c,p[8],x,y,1,2);rect(c,p[7],x,y-1,1,1);rect(c,p[8],x,y+4,1,1);
    }
    for(let x=138;x<W;x+=25){
      const y=top(x);
      rect(c,p[8],x-1,y-4,4,12);rect(c,p[7],x-2,y-5,5,2);
      if(x%2) rect(c,'#9b987e',x-2,y-5,3,1);
    }
  }
  function foreground(c,r,site,p,natural) {
    const fall=site.kind==='war'||site.kind==='rift', dark=palette(site)===themes.night;
    const greens=fall?['#4e4045','#705653','#98735e','#bb946e']:dark?['#263b43','#344e50','#486967','#73938a']:['#28454a','#3e5e53','#65816a','#a5a77b'];
    if(!natural){
      // The inlaid academy compass lies in the same ground plane as the actors.
      const x=234,y=186;
      for(const [rx,ry,col] of [[38,12,p[8]],[36,11,p[7]],[32,10,p[8]]]){
        for(let i=0;i<150;i++){
          const t=i*2*Math.PI/150;
          rect(c,col,x+rx*Math.cos(t),y+ry*Math.sin(t),2,1);
        }
      }
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4, dx=Math.cos(a),dy=Math.sin(a);
        poly(c,i%2?p[7]:p[8],[[x+dx*29,y+dy*9],[x-dy*3,y+dx*1.5],[x,y]]);
        poly(c,i%2?p[8]:p[7],[[x+dx*29,y+dy*9],[x+dy*3,y-dx*1.5],[x,y]]);
      }
    }
    // Shrubs at a terrace edge frame the characters without overlapping their footing.
    for(const [x,y] of [[6,223],[23,235],[47,245],[460,238],[478,225],[450,247]]) {
      for(let i=0;i<7;i++){
        const fx=x+(r()-.5)*22,fy=y-r()*10;
        oval(c,greens[0],fx,fy,6+r()*8,3+r()*3);
        oval(c,greens[1],fx-2,fy-2,6,3);
        for(let k=0;k<4;k++)rect(c,greens[2+k%2],fx-6+r()*8,fy-4+r()*3,2,1);
      }
    }
    if(site.kind==='academy'||site.kind==='basilica'||site.kind==='fort') {
      lamp(c,157,145,true);lamp(c,438,149,true);
      // A traveler's stall and two bound crates cluster below the hall steps.
      const x=19,y=150;
      rect(c,'#514547',x,y-16,2,17);rect(c,'#514547',x+30,y-16,2,17);
      poly(c,'#9b625e',[[x-3,y-15],[x+3,y-21],[x+27,y-21],[x+34,y-15],[x+33,y-12],[x-3,y-12]]);
      for(let j=0;j<4;j++)poly(c,'#ceab89',[[x+j*8,y-15],[x+4+j*7,y-20],[x+6+j*7,y-20],[x+3+j*8,y-13],[x+j*8,y-13]]);
      rect(c,'#78604f',x+1,y-3,28,5);rect(c,'#ac8a69',x,y-4,31,2);
      for(let j=0;j<5;j++)oval(c,j%2?'#cf9566':'#c3aa74',x+5+j*5,y-5,2,2);
      for(let i=0;i<2;i++){
        const cx=37+i*8,cy=149+i*2;
        rect(c,'#655547',cx,cy-6,8,7);rect(c,'#aa8a62',cx,cy-7,9,2);line(c,'#b09266',cx,cy-5,cx+6,cy);
      }
    }
    if(natural) forestEdge(c,r,414,150,74,27,p[5],greens[1]);
    // The hanging canopy is deliberately cropped at the image edge.
    broadleaf(c,r,477,166,dark?88:95,greens);
    if(!natural) {
      // A hanging guild standard frames the near side of the same terrace.
      poly(c,'#323d41',[[413,233],[419,232],[438,238],[432,240]]);
      rect(c,'#514a43',415,175,3,58);rect(c,'#b39670',415,174,1,57);
      rect(c,'#685246',414,231,5,3);rect(c,'#ad9977',414,230,5,1);
      rect(c,'#776650',412,175,24,2);rect(c,'#cfb382',413,174,22,1);
      star(c,416,171,'#dac491');
      poly(c,'#60434a',[[419,176],[433,177],[434,203],[429,208],[425,205],[420,210]]);
      poly(c,'#995c60',[[420,176],[430,177],[429,204],[426,202],[421,207]]);
      line(c,'#c29871',421,178,421,204);line(c,'#c29871',431,179,432,202);
      poly(c,'#d7af79',[[426,184],[429,190],[426,196],[423,190]]);
      poly(c,'#94565a',[[426,186],[427,190],[426,193],[425,190]]);
    }
  }
  const landscapes=new Map();
  function landscapeCanvas(id) {
    const site=locations.get(id)||sites[0];
    if(landscapes.has(site.id))return landscapes.get(site.id);
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d',{alpha:false});c.imageSmoothingEnabled=false;
    const seed=sites.indexOf(site)*127+39,r=rng(seed),p=palette(site);
    const natural=['forest','graves','rift','war','hideout','altar','shrine'].includes(site.kind);
    sky(c,r,site,p);paving(c,r,p,natural);
    forestEdge(c,r,-4,140,133,18,p[5],mix(p[5],p[4],.72));
    if(!natural)railing(c,r,p);
    sanctuary(c,r,site,p);foreground(c,r,site,p,natural);
    landscapes.set(site.id,canvas);return canvas;
  }
  function paintLandscape(ctx,id) {
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(nativeHubArt.get(id)||landscapeCanvas(id),0,0,W,H);ctx.restore();
  }
  // Native-pixel camera travel. Bleed around the illustration covers the entire excursion.
  const bleed=12;
  const depthProfiles={
    academy:     {horizon:118,tint:'125,158,209',motif:'books',side:1},
    barracks:    {horizon:104,tint:'235,203,144',motif:'standard',side:-1},
    altar:       {horizon:111,tint:'178,187,204',motif:'crystals',side:1},
    forest:      {horizon:108,tint:'133,192,170',motif:'fern',side:-1},
    tower:       {horizon:122,tint:'156,199,234',motif:'crystals',side:-1},
    archive:     {horizon:105,tint:'190,118,176',motif:'books',side:-1},
    graveyard:   {horizon:117,tint:'136,175,164',motif:'stone',side:1},
    abyss:       {horizon:113,tint:'131,152,214',motif:'crystals',side:-1},
    shrine:      {horizon:114,tint:'237,205,143',motif:'lamp',side:1},
    throne:      {horizon:115,tint:'174,140,193',motif:'stone',side:-1},
    holy:        {horizon:102,tint:'247,216,158',motif:'lamp',side:-1},
    battlefield: {horizon:101,tint:'198,154,122',motif:'standard',side:1},
    hideout:     {horizon:113,tint:'189,128,173',motif:'lamp',side:1},
    guild:       {horizon:111,tint:'221,166,100',motif:'books',side:-1},
    darkSanctum: {horizon:113,tint:'153,151,198',motif:'lamp',side:1}
  };
  const depthScenes=new Map();
  function surface(width,height) {
    const result=document.createElement('canvas');
    result.width=width;result.height=height;
    return result;
  }
  function groundDepth(y,horizon){
    const t=Math.max(0,Math.min(1,(y-horizon)/(H-horizon)));
    return .17+.83*t*t*(3-2*t);
  }
  // A few opaque near-camera props cast silhouettes over the moving ground. Nothing is
  // cut out of the backdrop, so a camera pan cannot uncover a duplicate or a hole.
  function edgeProp(ctx,profile,site) {
    const ink='#232931', cool='#474754', bronze='#87694c', gold='#b49a72';
    ctx.save();
    ctx.translate(profile.side===1?W:0,H);
    ctx.scale(-profile.side,1);
    const footY=-5;
    if(profile.motif==='books'){
      poly(ctx,ink,[[-15,3],[-12,-9],[22,-15],[39,-8],[39,-4],[11,4]]);
      for(const [x,y,w,dye] of [[-4,-7,38,'#735155'],[-8,-11,37,'#534c65'],[-3,-15,30,'#715b4d']]){
        poly(ctx,ink,[[x,y],[x+w-7,y-4],[x+w,y-1],[x+w,y+3],[x+4,y+7],[x,y+5]]);
        poly(ctx,dye,[[x,y],[x+w-7,y-3],[x+w-1,y],[x+4,y+5]]);
        line(ctx,'#b1a18b',x+6,y+5,x+w-2,y+1);
        line(ctx,'#68594f',x+10,y+4,x+w-5,y+1);
        rect(ctx,gold,x+9,y+1,3,1);
      }
    } else if(profile.motif==='standard'){
      line(ctx,ink,5,0,16,-49,3);line(ctx,bronze,7,-1,17,-46);
      poly(ctx,ink,[[17,-55],[20,-46],[15,-45]]);
      line(ctx,'#a19a85',17,-53,16,-47);
      poly(ctx,'#603c41',[[17,-45],[33,-41],[29,-37],[35,-33],[23,-35],[15,-34]]);
      line(ctx,'#ab7a57',17,-44,30,-40);rect(ctx,'#bc9763',21,-40,2,3);
      line(ctx,ink,0,0,3,-31,2);line(ctx,bronze,2,-26,4,-31);
    } else if(profile.motif==='crystals'){
      for(const [x,height,width] of [[1,32,8],[8,22,6],[18,14,5],[25,8,4]]){
        const y=footY+(x%3);
        poly(ctx,ink,[[x-width,y],[x-width+1,y-height*.61],[x+1,y-height],[x+width,y-height*.63],[x+width-1,y-2],[x,y+2]]);
        poly(ctx,mix(site.color,'#313348',.53),[[x-width+2,y-2],[x-width+2,y-height*.6],[x+1,y-height+2],[x+1,y-1]]);
        poly(ctx,mix(site.color,'#283742',.76),[[x+1,y-height+2],[x+width-1,y-height*.58],[x+width-2,y-3],[x+1,y]]);
        line(ctx,mix(site.color,'#bbc3c1',.30),x-width+2,y-height*.59,x+1,y-height+2);
      }
    } else if(profile.motif==='fern'){
      for(const [x,dx,height] of [[-6,41,17],[1,23,30],[10,8,23],[-3,8,42],[9,28,9]]){
        const endX=x+dx,endY=footY-height;
        line(ctx,'#30443c',x,0,endX,endY);
        for(let i=1;i<8;i++){
          const t=i/8,px=x+t*dx,py=t*endY;
          const span=(1-t)*7+1;
          poly(ctx,'#344f42',[[px,py],[px-span,py-span-1],[px+1,py-1]]);
          poly(ctx,i%3?'#426150':'#647a5a',[[px,py],[px+span+2,py-2],[px+3,py-3]]);
        }
      }
    } else if(profile.motif==='lamp'){
      rect(ctx,ink,-5,-7,20,7);rect(ctx,bronze,-4,-8,17,2);
      rect(ctx,ink,3,-30,5,23);rect(ctx,bronze,4,-28,1,19);
      poly(ctx,ink,[[-3,-38],[4,-45],[13,-38],[11,-27],[5,-24],[-1,-28]]);
      poly(ctx,'#a6744d',[[0,-37],[10,-37],[8,-28],[3,-28]]);
      rect(ctx,'#ffdf97',2,-36,3,7);rect(ctx,'#bb8a61',7,-36,1,6);
      rect(ctx,bronze,-2,-39,15,2);rect(ctx,ink,5,-37,1,10);
      rect(ctx,gold,3,-42,3,1);
    } else {
      poly(ctx,ink,[[-9,0],[-8,-25],[-3,-38],[5,-41],[14,-34],[15,-18],[22,-11],[21,-3]]);
      poly(ctx,cool,[[-6,-4],[-5,-25],[-1,-36],[5,-38],[10,-32],[10,-9]]);
      line(ctx,'#78737a',-2,-35,5,-38);line(ctx,'#6a6871',5,-28,2,-18);
      line(ctx,ink,5,-28,4,-20);line(ctx,ink,4,-20,7,-18);
      rect(ctx,'#8b827e',4,-32,2,1);
    }
    ctx.restore();
  }
  function depthScene(site){
    const image=nativeHubArt.get(site.id)||landscapeCanvas(site.id);
    const cached=depthScenes.get(site.id);
    if(cached?.image===image)return cached;
    const profile=depthProfiles[site.id];
    const back=surface(W+2*bleed,H+2*bleed), far=back.getContext('2d');
    far.imageSmoothingEnabled=false;far.drawImage(image,0,0,back.width,back.height);
    const haze=far.createLinearGradient(0,0,0,profile.horizon+bleed+40);
    haze.addColorStop(0,'rgba('+profile.tint+',0.035)');
    haze.addColorStop(.70,'rgba('+profile.tint+',0.105)');
    haze.addColorStop(1,'rgba('+profile.tint+',0)');
    far.fillStyle=haze;far.fillRect(0,0,back.width,back.height);
    // Light is anchored to the illustrated world. Architectural windows cast
    // longer stripes, while sun through the outdoor canopy pools on the ground.
    const indoor=['academy','archive','tower','holy','shrine','throne'].includes(site.id);
    const sun=residents[site.id].light;
    const left=sun>0?1:-1;
    far.save();far.translate(left===1?0:back.width,0);far.scale(left,1);
    const shaft=far.createLinearGradient(0,0,0,H+bleed);
    shaft.addColorStop(0,'rgba(255,229,175,0)');
    shaft.addColorStop(.51,'rgba(255,229,175,'+(indoor?.05:.075)+')');
    shaft.addColorStop(1,'rgba(255,222,164,.015)');
    far.fillStyle=shaft;
    for(const x of indoor?[78,102,127]:[35,68]){
      far.beginPath();far.moveTo(x,0);far.lineTo(x+13,0);
      far.lineTo(x+180,H+bleed);far.lineTo(x+139,H+bleed);far.fill();
    }
    const groundLight=far.createRadialGradient(211,180,1,211,180,114);
    groundLight.addColorStop(0,'rgba(255,217,155,.12)');
    groundLight.addColorStop(1,'rgba(255,217,155,0)');
    far.save();far.translate(0,84);far.scale(1,.58);far.fillStyle=groundLight;
    far.fillRect(50,50,310,270);far.restore();far.restore();
    const near=surface(W+2*bleed,H+2*bleed), front=near.getContext('2d');
    front.translate(bleed,bleed);edgeProp(front,profile,site);
    const result={image,back,near,profile};
    depthScenes.set(site.id,result);
    return result;
  }
  function paintDepthGround(c,scene,camera){
    // Quantize camera displacement, not world depth. Adjacent rows with the same
    // displacement can be drawn together; every destination row is covered exactly once.
    let prevX=0,prevY=0,first=0;
    for(let y=0;y<=H;y++){
      const d=groundDepth(y,scene.profile.horizon);
      const dx=Math.round(camera.x*d),dy=Math.round(camera.y*d);
      if(y>0 && (y===H||dx!==prevX||dy!==prevY)){
        c.drawImage(scene.back,bleed-prevX,bleed+first-prevY,W,y-first,0,first,W,y-first);
        first=y;
      }
      prevX=dx;prevY=dy;
    }
  }
  function depthActor(c,buffer,shadowBuffer,job,x,y,horizon,camera,opts,figureScale=1){
    const d=groundDepth(y,horizon);
    const scale=(.63+.64*d)*figureScale;
    const side=buffer.width,base=88,center=side/2;
    const g=buffer.getContext('2d');g.clearRect(0,0,side,side);
    const resident=opts.resident, sheet=resident&&residentFrames.get(job);
    if(resident){
      if(!sheet)return;
      const frame=opts.reducedMotion?0:Math.floor(opts.timeMs%resident.period/resident.period*8);
      // The original sheets have 144px cells, seven transparent pixels below the heels.
      const cell=sheet.height, rendered=70;
      g.drawImage(sheet,cell*frame,0,cell,cell,center-rendered/2,base-Math.round(rendered*137/144),rendered,rendered);
    }else drawActor(g,job,center,base,opts);
    const size=Math.round(side*scale);
    const footX=Math.round(x+camera.x*d),footY=Math.round(y+camera.y*d);
    const sx=Math.round(center*size/side),sy=Math.round(base*size/side);
    const sh=shadowBuffer.getContext('2d');sh.clearRect(0,0,side,side);sh.drawImage(buffer,0,0);
    sh.globalCompositeOperation='source-in';sh.fillStyle='#283040';sh.fillRect(0,0,side,side);sh.globalCompositeOperation='source-over';
    // Project the actual silhouette through the feet onto the isometric floor.
    c.save();c.translate(footX,footY);c.transform(1,0,-opts.light,-.16,0,0);
    c.globalAlpha=.39;c.drawImage(shadowBuffer,-sx,-sy,size,size);c.restore();
    oval(c,'rgba(24,27,38,.38)',footX,footY,Math.round(8*scale),2);
    oval(c,'rgba(25,26,36,.26)',footX,footY,Math.round(5*scale),1);
    c.drawImage(buffer,footX-sx,footY-sy,size,size);
  }
  // Each work station belongs to one person. Its foot lands just in front of theirs
  // so a counter or tool can overlap the figure's hem while its face stays clear.
  const stationSizes=[43,41,32,31,44,28,33,30,36,27,36,30,28];
  function station(c,site,horizon,camera) {
    const sheet=residentFrames.get('stations');
    if(!sheet)return;
    const n=sites.indexOf(site),who=residents[site.id];
    if(n>=stationSizes.length)return;
    const y=who.y+8,depth=groundDepth(y,horizon);
    const size=Math.round(stationSizes[n]*(.82+.24*depth));
    const x=Math.round(who.x+(n%3===1?1:-1)*(size*.47+2)+camera.x*depth);
    const foot=Math.round(y+camera.y*depth);
    oval(c,'rgba(30,29,40,.28)',x+Math.round(who.light*4),foot+1,Math.round(size*.41),3);
    c.drawImage(sheet,n%4*128,Math.floor(n/4)*128,128,128,
      x-Math.round(size/2),foot-Math.round(size*122/128),size,size);
  }
  function drawActor(ctx,job,x,y,opts) {window.CaladorActors.draw(ctx,job,x,y,opts);}
  function path(c,a,b,color,step=3) {
    const dx=b.mx-a.mx,dy=b.my-a.my,n=Math.ceil(Math.hypot(dx,dy)/step);
    for(let i=0;i<=n;i++){
      const t=i/n, curve=Math.sin(t*Math.PI)*4;
      rect(c,color,a.mx+t*dx,a.my+t*dy+curve,2,1);
    }
  }
  function atlasBase(){
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d',{alpha:false}),r=rng(831);
    rect(c,'#243b48',0,0,W,H);
    const shore=[[14,76],[29,61],[50,65],[65,47],[88,51],[99,36],[114,39],[134,24],[166,32],[181,15],[207,18],[220,10],[242,24],[260,18],[272,23],[298,11],[318,21],[330,12],[347,26],[371,17],[389,24],[403,17],[433,22],[442,37],[432,54],[442,73],[424,89],[443,114],[433,131],[409,136],[414,151],[388,169],[390,188],[374,199],[347,194],[331,205],[304,201],[283,220],[261,224],[247,211],[217,210],[194,221],[177,211],[156,214],[144,199],[123,208],[105,195],[84,207],[64,201],[56,188],[41,193],[29,178],[38,164],[29,157],[25,138],[36,126],[22,115],[30,99],[16,91]];
    const coast=shore.flatMap((a,i)=>{
      const b=shore[(i+1)%shore.length];
      return [a,[Math.round((a[0]+b[0])/2)+(r()-.5)*6, Math.round((a[1]+b[1])/2)+(r()-.5)*5]];
    });
    for(let i=0;i<410;i++){const x=r()*W,y=r()*H;rect(c,i%4?'#304954':'#40585e',x,y,2+r()*5,1);}
    poly(c,'#4b6464',coast.map(([x,y])=>[(x-239)*1.023+239,(y-119)*1.045+120]));
    poly(c,'#a6a28b',coast.map(([x,y])=>[x,y+2]));poly(c,'#6f7d70',coast);
    poly(c,'#737e6f',coast.map(([x,y])=>[(x-239)*.95+239,(y-119)*.92+118]));
    const hillGroups=[[164,42,12],[245,80,11],[47,145,6],[333,143,12],[225,206,4]];
    for(const [x,y,count] of hillGroups)for(let i=0;i<count;i++){
      const dx=x+(r()-.5)*30,dy=y+r()*10,h=4+r()*7;
      poly(c,'#566b63',[[dx-h,dy],[dx,dy-h],[dx+h,dy]]);
      poly(c,'#a3a78b',[[dx-h,dy],[dx,dy-h],[dx+1,dy-h*.52],[dx-2,dy-h*.56]]);
    }
    for(const [x,y,n] of [[102,47,15],[148,89,14],[78,132,11],[385,93,9],[298,162,10]])
      for(let i=0;i<n;i++)pine(c,x+(r()-.5)*25,y+(r()-.5)*9,4+r()*3,'#4e675b','#819078');
    return canvas;
  }
  function mapOverlay(c){
    for(const [a,b] of roadPairs) {
      const start=locations.get(a),end=locations.get(b);
      c.save();c.translate(0,1);path(c,start,end,'#3a4439',4);c.restore();
      path(c,start,end,'#efce8c',4);
    }
    // Cartographer's compass.
    const x=458,y=26;
    line(c,'#b0b8a1',x-7,y,x+7,y);line(c,'#b0b8a1',x,y-8,x,y+8);
    poly(c,'#d5c994',[[x,y-9],[x+2,y],[x,y-1],[x-2,y]]);
    c.font='7px Georgia, serif';c.fillStyle='#d5c994';c.textAlign='center';c.fillText('N',x,y-12);
  }
  let atlas=null, continent=null, atlasRequest=null, reliefMap=null,reliefSource=null;
  function relief(sourceImage){
    if(reliefMap && reliefSource===sourceImage)return reliefMap;
    // A directional emboss follows the actual mountain faces, roofs and coast.
    // Canvas compositing works with local-file assets without sampling pixel data.
    const shaded=surface(W,H),g=shaded.getContext('2d');
    g.imageSmoothingEnabled=false;g.drawImage(sourceImage,0,0,W,H);
    const relief=surface(W,H),e=relief.getContext('2d');
    if('filter' in e){
      e.imageSmoothingEnabled=false;
      e.filter='grayscale(1)';e.drawImage(shaded,0,0);
      e.filter='grayscale(1) invert(1)';e.globalAlpha=.5;
      e.drawImage(shaded,1,1,W-1,H-1,0,0,W-1,H-1);
      g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.87;
      g.drawImage(relief,0,0,W-1,H-1,0,0,W-1,H-1);g.restore();
    }
    reliefSource=sourceImage;reliefMap=shaded;return shaded;
  }
  function locationCrest(c,node,x,y,current){
    // The top and lit/shaded side faces occupy different pixels as the map
    // pieces grow toward the near edge. All pieces share their original anchors.
    const size=node.my<79?3:node.my<145?4:5;
    const color=current?'#f6d48a':node.color,lit=current?'#fff0ba':mix(node.color,'#fff3d2',.38);
    const dark=current?'#866540':mix(node.color,'#403e46',.53);
    const ink='#323c40';
    c.save();c.translate(x,y);c.scale(size/5,size/5);
    if(['barracks','holy','throne'].includes(node.id)){
      poly(c,ink,[[-6,2],[-6,-5],[-4,-5],[-4,-3],[-2,-3],[-2,-6],[0,-6],[0,-3],[2,-3],[2,-6],[5,-7],[5,2],[0,5]]);
      poly(c,color,[[-5,-3],[-3,-2],[0,-3],[0,3],[-5,1]]);
      poly(c,dark,[[0,-3],[4,-5],[4,1],[0,3]]);rect(c,ink,-3,0,1,2);
    }else if(['forest','shrine','graveyard'].includes(node.id)){
      poly(c,ink,[[0,-8],[5,-2],[4,-1],[6,1],[2,2],[1,5],[-1,5],[-2,2],[-6,1],[-4,-2]]);
      poly(c,lit,[[0,-6],[0,1],[-4,0]]);poly(c,dark,[[0,-6],[4,0],[0,2]]);
      rect(c,'#ccaf7e',-1,2,2,3);
    }else if(['academy','archive','hideout'].includes(node.id)){
      poly(c,ink,[[-7,-4],[-3,-4],[0,-2],[3,-4],[6,-4],[6,2],[0,5],[-6,2]]);
      poly(c,lit,[[-5,-3],[-2,-3],[0,-1],[0,3],[-5,1]]);
      poly(c,dark,[[0,-1],[4,-3],[5,-3],[5,1],[0,3]]);
    }else{
      poly(c,ink,[[0,-7],[6,-1],[5,2],[0,5],[-5,2],[-6,-1]]);
      poly(c,lit,[[0,-5],[0,3],[-4,-1]]);
      poly(c,dark,[[0,-5],[4,-1],[0,3]]);
      rect(c,color,0,-4,1,4);
    }
    c.restore();
  }
  function loadContinent(){
    if(!atlasRequest)atlasRequest=new Promise(resolve=>{
      const img=new Image();
      img.onload=()=>{continent=img;resolve(img);};
      img.onerror=()=>{atlasRequest=null;resolve(null);};
      img.src=continentUrl;
    });
    return atlasRequest;
  }
  function atlasView(c,site,highlight){
    if(!continent && !atlas)atlas=atlasBase();
    c.drawImage(relief(continent||atlas),0,0,W,H);
    const veil=c.createLinearGradient(0,0,0,H);
    veil.addColorStop(0,'rgba(184,202,198,.22)');
    veil.addColorStop(.35,'rgba(57,77,73,.12)');
    veil.addColorStop(1,'rgba(20,33,36,.25)');
    c.fillStyle=veil;c.fillRect(0,0,W,H);
    mapOverlay(c);
    c.font='bold 8px "Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';
    for(const node of sites){
      const current=node.id===site.id, focused=node.id===highlight;
      const x=node.mx,y=node.my,height=4+Math.round(y/H*3)+(focused?2:0);
      oval(c,'rgba(22,24,28,.56)',x+3,y+1,4+(current?2:0),2);
      if(focused){oval(c,'#baa46b',x,y,6,2);oval(c,'#586256',x,y,4,1);}
      line(c,'#283337',x+1,y-height,x+1,y);line(c,'#dac398',x,y-height,x,y);
      const top=y-height;
      locationCrest(c,node,x,top,current);
      const width=Math.ceil(c.measureText(node.name).width)+6;
      rect(c,current?'#3a4b47':'rgba(36,56,57,.9)',node.mx-width/2,node.my+6,width,12);
      c.fillStyle=current?'#ffe7af':'#ebe6d2';c.fillText(node.name,node.mx,node.my+12);
    }
  }
  function mount(canvas,options={}) {
    let site=locations.get(options.site)||sites[0], job=options.job||'adventurer', map=false, highlight=site.id, disposed=false;
    let frameRequest=null,lastDraw=-1,visible=true,spiritGrade=options.spiritGrade;
    const c=canvas.getContext('2d',{alpha:false});
    canvas.width=W;canvas.height=H;canvas.style.imageRendering='pixelated';
    canvas.tabIndex=0; canvas.setAttribute('role','button');canvas.style.cursor='pointer';
    const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const actorBuffer=surface(112,112),shadowBuffer=surface(112,112),camera={x:0,y:0};
    let aimX=0,aimY=0,hovering=false,previousMs=0,entryStart=null;
    let hoverResident=false,focused=false,artTicket=0;
    const entryDuration=940;
    function label(){const who=residents[site.id];canvas.setAttribute('aria-label',map?'대륙 지도. 방향키로 거점을 선택하고 Enter로 이동합니다. Escape로 닫습니다.':site.name+'. '+who.role+' '+who.name+'에게 말을 걸려면 Enter 키를 누르세요. M 키로 대륙 지도를 엽니다.');}
    function paint(ms=performance.now()){
      c.imageSmoothingEnabled=false;
      if(map){atlasView(c,site,highlight);return;}
      const reduced=!!motion?.matches,t=reduced?0:ms/1000;
      if(reduced){camera.x=0;camera.y=0;entryStart=null;}
      else {
        const dt=Math.min(.08,Math.max(0,(ms-previousMs)/1000));
        const ease=1-Math.exp(-dt*6);
        const targetX=hovering?aimX:-1.9*Math.sin(t*.34);
        const targetY=hovering?aimY:.9*Math.sin(t*.23);
        camera.x+=(targetX-camera.x)*ease;camera.y+=(targetY-camera.y)*ease;
      }
      previousMs=ms;
      const scene=depthScene(site), horizon=scene.profile.horizon;
      paintDepthGround(c,scene,camera);
      const resident=residents[site.id],light=resident.light;
      // Geometric feet and cast shadows share the same ground transform; figures are
      // sorted back to front and shrink towards the vanishing line.
      depthActor(c,actorBuffer,shadowBuffer,site.id,resident.x,resident.y,horizon,camera,{resident,light,timeMs:t*1000,reducedMotion:reduced});
      station(c,site,horizon,camera);
      const progress=entryStart===null?1:Math.max(0,Math.min(1,(ms-entryStart)/entryDuration));
      const walking=progress<1;
      if(!walking)entryStart=null;
      // Two full gait cycles plant four feet along the diagonal path into the square.
      const approach=1-progress;
      depthActor(c,actorBuffer,shadowBuffer,job,206-approach*36,198-approach*10,horizon,camera,{
        facing:'right',pose:walking?'walk':'idle',frame:walking?(progress*2)%1:undefined,
        timeMs:t*1000,reducedMotion:reduced,spiritGrade,shadow:false,light
      },1.2);
      for(let i=0;i<12;i++){
        const depth=.18+i*.06;
        const x=26+i*37+Math.sin(t*.42+i*1.7)*4+camera.x*depth;
        const y=105+(i*17)%84+Math.cos(t*.5+i)*3+camera.y*depth;
        if((i+Math.floor(t*1.2))%4!==0)continue;
        rect(c,i%2?site.color:'#f7dfa2',x,y,1,1);
      }
      c.drawImage(scene.near,Math.round(camera.x*1.35)-bleed,Math.round(camera.y*1.35)-bleed);
      if((hoverResident||focused) && residentFrames.has(site.id)){
        const depth=groundDepth(resident.y,horizon);
        const x=Math.round(resident.x+camera.x*depth),y=Math.round(resident.y+camera.y*depth-65*(.63+.64*depth));
        const caption=resident.role+' '+resident.name;
        c.save();c.font='bold 9px "Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';
        const width=Math.ceil(c.measureText(caption).width)+12;
        rect(c,'rgba(25,31,37,.94)',x-width/2,y-8,width,13);
        rect(c,'#b89c6b',x-width/2+2,y-8,width-4,1);
        c.fillStyle='#fff1d1';c.fillText(caption,x,y-1);c.restore();
      }
    }
    function requestArtwork(){
      const ticket=++artTicket;
      if(map) {
        if(!continent)loadContinent().then(img=>{if(img&&!disposed&&map)paint();});
        return;
      }
      const id=site.id,kind=job;
      const redrawWhenReady=img=>{if(img && ticket===artTicket && !disposed && !map && site.id===id && job===kind)paint();};
      for(const key of [id,'stations'])if(!residentFrames.has(key))loadResident(key).then(redrawWhenReady);
      if(window.CaladorActors?.load && !window.CaladorActors.ready?.(kind))window.CaladorActors.load(kind).then(redrawWhenReady);
      if(!nativeHubArt.has(id))loadHub(id).then(img=>{
        if(img)nativeHubArt.set(id,img);
        redrawWhenReady(img);
      });
    }
    function loop(ms){
      if(disposed)return;
      if(!map && !document.hidden && ms-lastDraw>=32){paint(ms);lastDraw=ms;}
      frameRequest=requestAnimationFrame(loop);
    }
    function stopLoop(){if(frameRequest!==null)cancelAnimationFrame(frameRequest);frameRequest=null;}
    function startLoop(){stopLoop();if(!disposed && visible && !map && !document.hidden && !motion?.matches)frameRequest=requestAnimationFrame(loop);}
    function setMap(value){
      map=Boolean(value);canvas.dataset.atlas=String(map);highlight=site.id;
      if(map)entryStart=null;
      hovering=false;hoverResident=false;camera.x=0;camera.y=0;previousMs=performance.now();
      label();paint();requestArtwork();startLoop();
    }
    function setSite(id){
      const next=locations.get(id);if(!next)return false;
      entryStart=next.id!==site.id && !map && !motion?.matches?performance.now():null;
      site=next;setMap(false);return true;
    }
    function choose(id){if(setSite(id))options.onTravel?.(id);}
    function hit(e){
      const b=canvas.getBoundingClientRect();
      if(!b.width||!b.height)return null;
      const x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
      let best=null,dist=Infinity;
      for(const s of sites){
        const dx=Math.abs(x-s.mx),dy=y-s.my;
        const labelWidth=Math.max(13,s.name.length*4.4);
        if((dx<=labelWidth && dy>=5 && dy<=20)||(dx<=8 && dy>=-18 && dy<=2)||Math.hypot(dx,dy)<12){
          const d=Math.hypot(dx,dy-5);if(d<dist){dist=d;best=s;}
        }
      }
      return best;
    }
    function pointer(e){
      if(!map){options.onInteract?.(site.id);return;}
      const node=hit(e);if(node)choose(node.id);
    }
    function hover(e){
      if(map){const node=hit(e);if(node && node.id!==highlight){highlight=node.id;paint();}return;}
      if(e.pointerType==='touch')return;
      const bounds=canvas.getBoundingClientRect();
      if(!bounds.width || !bounds.height)return;
      const resident=residents[site.id],depth=groundDepth(resident.y,depthProfiles[site.id].horizon);
      const x=(e.clientX-bounds.left)*W/bounds.width-resident.x-camera.x*depth;
      const y=(e.clientY-bounds.top)*H/bounds.height-resident.y-camera.y*depth;
      const near=Math.abs(x)<=23 && y>=-64 && y<=6;
      if(near!==hoverResident){hoverResident=near;paint();}
      if(motion?.matches)return;
      hovering=true;
      aimX=(.5-(e.clientX-bounds.left)/bounds.width)*14;
      aimY=(.5-(e.clientY-bounds.top)/bounds.height)*7;
    }
    function leave(){hovering=false;if(hoverResident){hoverResident=false;paint();}}
    function focus(){focused=canvas.matches(':focus-visible');paint();}
    function blur(){focused=false;paint();}
    function keyboard(e){
      if((e.key==='m'||e.key==='M') && !e.altKey && !e.ctrlKey){e.preventDefault();setMap(!map);return;}
      if(!map){if(e.key==='Enter'||e.key===' '){e.preventDefault();options.onInteract?.(site.id);}return;}
      if(e.key==='Escape'){e.preventDefault();setMap(false);return;}
      if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(highlight);return;}
      const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!dir)return;
      e.preventDefault();const cur=locations.get(highlight);let next=null,best=Infinity;
      for(const node of sites){
        const dx=node.mx-cur.mx,dy=node.my-cur.my,forward=dx*dir[0]+dy*dir[1];if(forward<=0)continue;
        const score=Math.hypot(dx,dy)+Math.abs(dx*dir[1]-dy*dir[0])*1.6;
        if(score<best){next=node;best=score;}
      }
      if(next){highlight=next.id;canvas.setAttribute('aria-label',next.name+' 선택됨. Enter로 이동합니다.');paint();}
    }
    function resume(){paint();startLoop();}
    canvas.addEventListener('click',pointer);canvas.addEventListener('pointermove',hover);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('keydown',keyboard);
    canvas.addEventListener('focus',focus);canvas.addEventListener('blur',blur);
    document.addEventListener('visibilitychange',resume);motion?.addEventListener?.('change',resume);
    const observer=window.IntersectionObserver ? new IntersectionObserver(entries=>{
      visible=entries[0]?.isIntersecting??false;startLoop();
    }) : null;
    observer?.observe(canvas);
    label();paint();requestArtwork();startLoop();
    return {
      setMap,setSite,
      setJob(id,grade){const changed=job!==id;job=id;spiritGrade=grade;paint();if(changed)requestArtwork();},
      get site(){return site.id;},get isMap(){return map;},
      destroy(){disposed=true;stopLoop();observer?.disconnect();canvas.removeEventListener('click',pointer);canvas.removeEventListener('focus',focus);canvas.removeEventListener('blur',blur);canvas.removeEventListener('pointermove',hover);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('keydown',keyboard);document.removeEventListener('visibilitychange',resume);motion?.removeEventListener?.('change',resume);}
    };
  }
  window.CaladorField=Object.freeze({sites:Object.freeze(sites),residents,loadResident,mount,paintLandscape,drawActor,width:W,height:H});
})();
