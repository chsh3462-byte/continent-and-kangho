// The project's original native-pixel character art, shared by field and turn combat.
(() => {
'use strict';
const ink = '#23352e';
const metal = ['#384855', '#617683', '#a3b3ad', '#e0dcca', '#fff1cd'];
const gold = ['#645032', '#ac7939', '#e0b757', '#ffe49c'];
const skin = ['#714b44', '#b67a5b', '#dfa47b', '#ffce98', '#ffe4b7'];
const wood = ['#3f3b2f', '#654b33', '#89633f', '#b58752', '#d9ae67'];
const jobs = {
  adventurer: {
    cloth: ['#443b32', '#79694b', '#aa946a', '#ddc99c'],
    hair: ['#47372c', '#796044', '#b28a59'],
    head: 'none',
    weapon: 'knife',
  },
  knight: {
    cloth: ['#26374e', '#365679', '#4c82a0', '#8fbec5'],
    hair: ['#60422e', '#a77a48', '#d9ae6e'],
    head: 'helm',
    weapon: 'sword',
  },
  rogue: {
    cloth: ['#343047', '#504462', '#7e6484', '#baa0ad'],
    hair: ['#352d36', '#604552', '#846573'],
    head: 'hood',
    weapon: 'knife',
  },
  mage: {
    cloth: ['#403653', '#69507c', '#916e9a', '#c6a3c3'],
    hair: ['#71513e', '#a18560', '#d9bd83'],
    head: 'hat',
    weapon: 'staff',
  },
  priest: {
    cloth: ['#655642', '#aa986d', '#d1c49a', '#f9edc5'],
    hair: ['#594132', '#976143', '#c99664'],
    head: 'mitre',
    weapon: 'wand',
  },
  swordsman: {
    cloth: ['#373e48', '#566679', '#8098a1', '#bdd0c5'],
    hair: ['#292e36', '#404451', '#656577'],
    head: 'knot',
    weapon: 'saber',
  },
  shadow: {
    cloth: ['#38313c', '#643f4a', '#8f5763', '#bb8790'],
    hair: ['#272c34', '#464353', '#6f6473'],
    head: 'wrap',
    weapon: 'knife',
  },
  taoist: {
    cloth: ['#374544', '#59746d', '#87a18c', '#c2c9a4'],
    hair: ['#323439', '#4b5052', '#707779'],
    head: 'crown',
    weapon: 'talisman',
  },
  healer: {
    cloth: ['#4e4b52', '#827079', '#b39498', '#e1c5b5'],
    hair: ['#302e34', '#574147', '#886166'],
    head: 'pin',
    weapon: 'fan',
  },
};

function art(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  paint(ctx);
  return canvas;
}
function box(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function poly(c, color, points) {
  const ys = points.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) {
    const xs = [];
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[j],
        b = points[i],
        cy = y + 0.5;
      if (a[1] > cy !== b[1] > cy) xs.push(a[0] + ((cy - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const start = Math.ceil(xs[i] - 0.5),
        end = Math.ceil(xs[i + 1] - 0.5);
      if (end > start) box(c, color, start, y, end - start, 1);
    }
  }
}
function oval(c, color, x, y, rx, ry) {
  for (let row = Math.floor(y - ry); row <= y + ry; row++) {
    const width = rx * Math.sqrt(Math.max(0, 1 - ((row - y) / ry) ** 2));
    if (width > 0.5)
      box(c, color, Math.ceil(x - width), row, Math.floor(x + width) - Math.ceil(x - width) + 1, 1);
  }
}
function line(c, col, x1, y1, x2, y2, width = 1) {
  const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= n; i++)
    box(c, col, x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, width, width);
}
function shadow(c, x, y, rx, ry) {
  oval(c, 'rgba(24,41,35,.26)', x, y, rx, ry);
}
function diamond(c, col, x, y, r) {
  poly(c, col, [
    [x, y - r],
    [x + r + 1, y],
    [x, y + r + 1],
    [x - r, y + 1],
  ]);
}
function sparkle(c, x, y, col) {
  box(c, col, x - 1, y, 3, 1);
  box(c, col, x, y - 1, 1, 3);
}

const pixelCanvas = art;
function blade(c, x, y, long = true, curved = false) {
  line(c, metal[0], x, y, x - 9, y - (long ? 17 : 9), 3);
  line(c, metal[2], x + 1, y, x - 8, y - (long ? 16 : 8), 2);
  line(c, metal[4], x + 1, y - 1, x - 8, y - (long ? 16 : 8));
  if (curved) box(c, metal[4], x - 9, y - 18, 1, 3);
  line(c, gold[0], x - 3, y + 1, x + 4, y - 2, 2);
  line(c, gold[2], x - 3, y, x + 3, y - 2);
  line(c, wood[2], x + 1, y + 2, x + 3, y + 5, 2);
}
function equipment(c, job, x, y) {
  switch (job.weapon) {
    case 'saber':
    case 'sword':
    case 'knife':
      blade(c, x, y, job.weapon !== 'knife', job.weapon === 'saber');
      break;
    case 'staff':
    case 'wand':
      line(c, wood[0], x + 2, 34, x - 2, 12, 2);
      line(c, wood[3], x + 2, 33, x - 2, 12);
      if (job.weapon === 'staff') {
        diamond(c, '#533e70', x - 2, 11, 4);
        diamond(c, '#ae83bf', x - 2, 10, 3);
        box(c, '#edd0e6', x - 3, 8, 2, 2);
      } else {
        box(c, gold[1], x - 3, 8, 3, 9);
        box(c, gold[2], x - 5, 10, 7, 3);
        box(c, gold[3], x - 3, 10, 3, 1);
      }
      break;
    case 'talisman':
      poly(c, '#b19350', [
        [x - 4, y - 8],
        [x + 3, y - 10],
        [x + 5, y - 1],
        [x, y + 1],
      ]);
      poly(c, '#f3d99a', [
        [x - 3, y - 8],
        [x + 2, y - 9],
        [x + 4, y - 2],
        [x, y],
      ]);
      box(c, '#ae6645', x, y - 7, 2, 4);
      box(c, '#ae6645', x - 1, y - 5, 4, 1);
      break;
    case 'fan':
      poly(c, '#936754', [
        [x, y],
        [x - 8, y - 5],
        [x - 7, y - 9],
        [x - 2, y - 12],
        [x + 4, y - 10],
        [x + 5, y - 7],
      ]);
      poly(c, '#ead5bb', [
        [x, y - 1],
        [x - 7, y - 6],
        [x - 5, y - 9],
        [x - 2, y - 11],
        [x + 3, y - 9],
        [x + 3, y - 7],
      ]);
      line(c, wood[3], x, y - 1, x - 3, y - 9);
      line(c, wood[3], x, y - 1, x + 1, y - 8);
      break;
  }
}
// Native-pixel accessories keep the silhouette legible at the field camera's scale.
// Palettes share an outline, two local material tones, a highlight, and an accent.
const motifs = {
  satchel: ['..222222..','.21111112.','2113333112','2144444312','2113333312','..23333312','..23354312','..23333312','...222222.'],
  book: ['.2222222','23333342','23324342','23454342','23324342','23333342','24444432','.2222222'],
  leaf: ['....2..','...232.','..2342.','.23432.','234322.','.232...','..2....'],
  feather: ['......2','....232','...2342','..2332.','.2342..','2322...','2......'],
  sun: ['....4....','.4..3..4.','..23232..','..34443..','434454434','..34443..','..23232..','.4..3..4.','....4....'],
  moon: ['...22222','..2344..','.234....','234.....','234.....','.234..4.','..23443.','...2222.'],
  crystal: ['...2...','..343..','.34543.','2345432','.34532.','..332..','...2...'],
  glyph: ['2222222','2344432','234.432','2334432','234.332','2344432','2222222'],
  skull: ['..2222..','.344443.','23444432','23433432','.325523.','..3443..','..3.43..'],
  wing: ['2.......','32......','2432....','.2432...','..24432.','.2234432','...23332','.....232'],
  flame: ['...2...','...32..','.2.432.','2324432','2345432','.34432.','..232..'],
  claw: ['2...2..','32..32.','232.232','.233232','..23432','...232.'],
  tower: ['2.2.2','33333','24432','.343.','.353.','.343.','22222'],
  cross: ['..4..','..3..','43334','..5..','..3..','..4..'],
  blade: ['....4','...43','..432','.432.','232..','232..','.2...'],
  chain: ['..22.','.3442','.4.32','..342','..22.','.342.','232..'],
  fang: ['223322','234432','.2332.','.232..','..2...'],
  star: ['...4...','...3...','..343..','4345434','..343..','...3...','...4...'],
  helm: ['..2222..','.233432.','23344332','23422432','.232232.','..2332..','...22...'],
};
function stamp(c,pattern,x,y,pal,mirror=false) {
  const rows=motifs[pattern];
  if(!rows)return;
  for(let j=0;j<rows.length;j++){
    const row=rows[j];
    for(let i=0;i<row.length;i++){
      const n=row.charCodeAt(i)-48;
      if(n>0 && n<=5)box(c,pal[n-1],x+(mirror?row.length-i-1:i),y+j,1,1);
    }
  }
}
const regalia={
  adventurer: ['satchel','feather','blade','#77936c','#f4d699'],
  mage: ['book','feather','crystal','#a17bad','#e6c280'],
  elementalist:['book','flame','flame','#b45139','#eabe69'],
  archmage:['moon','moon','moon','#8666a2','#edc77b'],
  elementalMaster:['crystals','crystal','crystal','#5a9f9c','#e9c36c'],
  sage:['sun','sun','sun','#9b815a','#fff0a5'],
  spirit:['leaves','leaf','leaf','#6b995f','#d0d791'],
  arcanist:['astrolabe','star','star','#6d789d','#e9bd79'],
  runeMage:['tablets','glyph','glyph','#5798af','#c2d4b3'],
  runeMaster:['runering','crystal','glyph','#72b9b1','#f0d48c'],
  darkMage:['raven','feather','moon','#795284','#c98bb6'],
  necromancer:['bones','skull','skull','#879377','#d6d6ad'],
  lich:['reliquary','crystal','skull','#638f97','#aad8c8'],
  archlich:['crownhalo','claw','skull','#9877aa','#f7db98'],
  warlock:['pact','claw','chain','#8a536a','#e5b27d'],
  demonContractor:['wings','claw','flame','#9f5054','#ffb16f'],
};
function clothPalette(job,dye,tip) {
  return [ink,job.cloth[0],dye,tip,job.cloth[3]];
}
function backGear(c,id,job,rig,back) {
  const d=regalia[id]; if(!d)return;
  const pal=clothPalette(job,d[3],d[4]), x=back?13:24, y=back?20:17;
  const sway=Math.round(rig.hem*.65), bob=Math.round(rig.headY);
  switch(d[0]) {
    case 'satchel':
      stamp(c,'satchel',x,y+1,pal);
      box(c,wood[0],x-1,y,10,4);box(c,'#a0ab76',x,y,8,2);
      box(c,wood[2],x+2,y,1,4);box(c,wood[2],x+6,y,1,4);break;
    case 'book':
      stamp(c,'book',x+1,y+1,pal);line(c,wood[1],x+1,y+2,x+6,y+5);
      box(c,d[4],x+4,y+4,2,2);break;
    case 'moon':
      stamp(c,'moon',x,y-7+bob,pal);
      poly(c,job.cloth[0],[[22,17],[28,14],[29,15],[30+sway,30],[25+sway,26]]);
      line(c,d[4],27,16,29+sway,26);
      break;
    case 'crystals':
      for(const [dx,dy,glow] of [[-1,-4,'#dd886c'],[4,1,'#87bccf'],[0,7,'#d9bc72']])
        stamp(c,'crystal',x+dx+sway,y+dy+bob,[...pal.slice(0,3),glow,'#eae8d5']);
      break;
    case 'sun':
      stamp(c,'wing',x,y-7,pal,true);stamp(c,'wing',x+2,y-4,pal,true);
      if(back)stamp(c,'sun',15,20,pal);break;
    case 'leaves':
      line(c,wood[0],x+2,y+12,x+7,y-7,2);line(c,wood[3],x+3,y+10,x+7,y-6);
      stamp(c,'leaf',x+3,y-10+sway,pal);stamp(c,'leaf',x-1,y-5+sway,pal,true);break;
    case 'astrolabe':
      for(let i=0;i<24;i++){const a=i*tau/24;box(c,i%5===0?d[4]:pal[2],x+3+Math.cos(a)*6,y+Math.sin(a)*7,1,1);}
      line(c,pal[2],x-2,y+4,x+8,y-5);stamp(c,'star',x,y-3,pal);break;
    case 'tablets':case 'runering':
      for(const [dx,dy] of [[0,-6],[5,0],[2,7]]) {
        box(c,job.cloth[0],x+dx+sway,y+dy,4,6);
        box(c,d[3],x+1+dx+sway,y+1+dy,2,4);box(c,d[4],x+1+dx+sway,y+2+dy,1,1);
      }
      if(d[0]==='runering')for(let i=0;i<8;i++){const a=i*tau/8;diamond(c,d[4],19+Math.cos(a)*12,15+Math.sin(a)*13,1);}
      break;
    case 'raven':stamp(c,'wing',x,y-5+sway,pal);stamp(c,'wing',x+2,y,pal);break;
    case 'bones':
      line(c,'#504f41',x,y+10,x+7,y-6,3);line(c,'#d5cfac',x+1,y+9,x+8,y-5);
      stamp(c,'skull',x+4,y-9,pal);break;
    case 'reliquary':case 'crownhalo':
      line(c,pal[2],x+1,y,x+7,y+6);
      stamp(c,'crystal',x+4,y+6+sway,pal);
      if(d[0]==='crownhalo')for(const sign of [-1,1]){stamp(c,'claw',17+sign*10,5+bob,pal,sign>0);stamp(c,'wing',16+sign*11,16,pal,sign>0);}
      break;
    case 'pact':stamp(c,'book',x+1,y+2+sway,pal);stamp(c,'chain',x+3,y-3,pal);break;
    case 'wings':
      for(const sign of [-1,1]) {
        poly(c,pal[1],[[19+sign*5,19],[19+sign*13,12],[19+sign*18,11],[19+sign*15,18],[19+sign*(18+sway),27],[19+sign*10,23]]);
        line(c,pal[2],19+sign*5,19,19+sign*15,14,2);
        line(c,pal[2],19+sign*13,15,19+sign*14,22);
      }break;
  }
}
function robeDetails(c,id,job,rig,back) {
  const d=regalia[id];if(!d)return;
  const pal=clothPalette(job,d[3],d[4]), hem=Math.round(rig.hem),bone=id==='lich'||id==='archlich';
  if(id==='adventurer') {
    if(back){backGear(c,id,job,rig,true);return;}
    poly(c,'#46694c',[[12,18],[18,20],[24,17],[25,20],[21,22],[20+hem,28],[17+hem,25],[17,22],[13,21]]);
    line(c,'#9bb27c',13,18,19,20);line(c,'#725039',13,21,21,27,2);
    box(c,'#d5aa6a',18,23,3,2);box(c,'#614533',21,26,5,4);box(c,'#b48958',21,26,5,1);
    return;
  }
  if(back){backGear(c,id,job,rig,true);return;}
  poly(c,job.cloth[0],[[14,18],[19,20],[24,18],[23,22],[20,24],[20+hem,32],[17+hem,33],[17,24],[13,21]]);
  line(c,d[4],14,19,18,22);line(c,d[3],19,22,23,19);
  line(c,d[3],18,24,18+hem,31,2);
  box(c,d[4],18+hem,29,2,1);diamond(c,d[4],19,22,1);
  if(bone)for(let j=0;j<3;j++) {
    line(c,'#b5ccbb',14,22+j*2,17,23+j*2);line(c,'#cadbcd',20,23+j*2,22,22+j*2);
  }
}
function headDetails(c,id,job,back,side,blink) {
  const d=regalia[id];if(!d)return;
  const pal=clothPalette(job,d[3],d[4]);
  if(id==='adventurer') {
    poly(c,'#5b3f30',[[12,9],[14,5],[20,4],[25,6],[26,11],[24,13],[22,9],[20,11],[18,10],[16,12],[15,10]]);
    line(c,'#b78956',14,7,18,5);box(c,'#d6ac6f',17,5,3,1);
    if(!back){box(c,'#7d4f46',14,15,2,1);box(c,'#e5ac81',16,14,2,1);}
    return;
  }
  if(id==='lich' || id==='archlich') {
    if(!back){
      poly(c,'#60747c',[[12,10],[22,9],[25,12],[23,16],[21,18],[15,17],[13,15]]);
      box(c,'#b8c6b6',14,10,8,4);box(c,'#dce0c7',14,10,5,2);box(c,'#303846',13,13,4,2);
      if(!side)box(c,'#303846',20,12,3,3);box(c,pal[4],14,13,2,1);if(!side)box(c,pal[4],20,13,2,1);
      box(c,'#697a72',17,15,2,1);box(c,'#d2d6bd',15,16,6,1);
    }
    for(const [x,up] of [[13,3],[18,6],[23,4]]) {
      poly(c,pal[1],[[x-2,8],[x-2,4-up],[x,6-up],[x+2,3-up],[x+2,8]]);
      line(c,d[4],x,7,x+1,5-up);
    }
    diamond(c,d[3],18,6,2);return;
  }
  switch(id) {
    case 'mage': case 'elementalist':case 'archmage':
      if(id==='mage'){line(c,job.cloth[0],14,4,21,-1,2);box(c,pal[3],20,-1,3,1);stamp(c,'feather',21,0,pal);}
      else if(id==='elementalist'){stamp(c,'flame',21,2,pal);box(c,'#84b9d8',16,8,2,2);box(c,'#e4c471',19,8,2,2);}
      else {poly(c,pal[1],[[12,9],[15,3],[19,-5],[26,-6],[23,-2],[22,7]]);line(c,pal[2],15,6,21,-3,2);stamp(c,'moon',21,-5,pal);}
      break;
    case 'sage':stamp(c,'wing',11,1,pal);stamp(c,'wing',20,0,pal,true);diamond(c,d[4],18,6,2);break;
    case 'spirit':stamp(c,'leaf',9,5,pal);stamp(c,'leaf',21,2,pal,true);break;
    case 'darkMage':stamp(c,'feather',20,1,pal);line(c,pal[2],13,11,16,8);break;
    case 'necromancer':stamp(c,'skull',18,4,pal);line(c,pal[3],13,9,20,7);break;
    case 'warlock':case 'demonContractor':
      for(const sign of [-1,1]) {
        const x=19+sign*5;
        poly(c,pal[1],[[x,7],[x+sign*4,4],[x+sign*5,-1],[x+sign*3,0],[x+sign*2,3],[x-sign,4]]);
        line(c,d[4],x,5,x+sign*3,2);
      }
      if(id==='demonContractor')diamond(c,d[4],19,6,2);break;
    case 'runeMage':case 'runeMaster':box(c,pal[1],13,7,13,3);box(c,d[4],14,7,8,1);diamond(c,d[3],17,8,2);break;
    case 'arcanist':stamp(c,'star',20,2,pal);break;
    case 'elementalMaster':stamp(c,'crystal',17,-3,pal);box(c,'#8cbdc0',15,8,7,1);break;
  }
  if(!back && !blink && !['hood','wrap'].includes(job.head)) {
    box(c,'#fff5d5',side?14:13,12,1,1);
  }
}

const gearSprites=new Map();
function heldItem(c,job,id,x,y,angle) {
  if(!gearSprites.has(job)) {
    gearSprites.set(job,art(46,46,c=>{
      c.translate(9,3);
      const d=regalia[id];
      if(!d || id==='adventurer'){
        equipment(c,job,9,25);
      }else{
        const pal=clothPalette(job,d[3],d[4]);
        if(job.weapon==='talisman'){
          poly(c,job.cloth[0],[[3,15],[9,11],[15,16],[14,23],[9,26],[4,23]]);
          poly(c,d[3],[[4,16],[9,13],[13,16],[12,22],[9,24],[5,22]]);
          stamp(c,d[2],5,15,pal);
          box(c,d[4],9,23,1,3);
          if(id==='runeMaster'||id==='demonContractor') diamond(c,d[4],2,15,1);
        }else{
          line(c,pal[1],11,34,7,11,3);
          line(c,wood[3],11,33,7,13);line(c,pal[3],8,16,10,16);
          line(c,pal[2],6,13,3,10);line(c,pal[2],8,13,12,10);
          stamp(c,d[2],3,4,pal);
          if(id==='elementalMaster'){diamond(c,'#d98571',3,4,2);diamond(c,'#85c1e2',11,6,2);}
          if(id==='archlich'||id==='sage'||id==='runeMaster'){box(c,pal[3],1,6,2,1);box(c,pal[3],13,4,1,2);}
        }
      }
    }));
  }
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.rotate(angle);
  c.drawImage(gearSprites.get(job),-18,-28);
  c.restore();
}
function person(c, kind, dir, rig, blink) {
  const job = jobs[kind] || jobs.knight,
    p = job.cloth,
    h = job.hair;
  const side = dir === 2 || dir === 6,
    diag = dir % 2 === 1,
    back = dir >= 3 && dir <= 5;
  if (dir > 4) {
    c.translate(38, 0);
    c.scale(-1, 1);
  }
  c.translate(0,Math.round(rig.dy));
  const step=Math.round(rig.step), lift=Math.round(rig.lift);
  const hem=Math.round(rig.hem);
  const head = side ? -3 : diag ? -1 : 0;
  // Boots, heel and reflected light are distinct from the cloak silhouette.
  for (const [x,dy] of [
    [14+step,-Math.max(0,lift)],
    [21-step,-Math.max(0,-lift)],
  ]) {
    box(c, ink, x, 29, 5, 7 + dy);
    box(c, wood[1], x + 1, 31, 3, 3 + dy);
    box(c, wood[0], x - 1, 35 + dy, 6, 2);
    box(c, wood[3], x, 34 + dy, 3, 1);
  }
  c.translate(Math.round(rig.dx),Math.round(rig.crouch));
  if(!back)backGear(c,kind,job,rig,false);
  poly(c, ink, [
    [13, 17],
    [23, 16],
    [27, 20],
    [27, 27],
    [30+hem,31],[25+hem,34],[19+hem,32],[15+hem,34],[9+hem,31],
    [12, 26],
  ]);
  poly(c, p[1], [
    [14, 18],
    [23, 18],
    [25, 21],
    [26, 28],
    [28+hem,31],[24+hem,32],[20+hem,30],[15+hem,32],[11+hem,30],
  ]);
  poly(c, p[2], [
    [15, 19],
    [22, 18],
    [24, 22],
    [23, 28],
    [26+hem,31],[22+hem,30],[18+hem,29],[15+hem,31],[13+hem,30],
  ]);
  if (!back) {
    if (kind === 'knight') {
      poly(c, metal[1], [
        [14, 19],
        [23, 19],
        [24, 24],
        [22, 28],
        [15, 27],
        [13, 23],
      ]);
      box(c, metal[2], 15, 20, 7, 3);
      box(c, metal[3], 15, 20, 5, 1);
      for (let x = 14; x < 24; x += 3) box(c, metal[3], x, 24, 2, 1);
    } else {
      line(c, p[3], 14, 18, 20, 25, 2);
      line(c, p[0], 22, 19, 18, 24);
      line(c, p[3], 23, 19, 19, 24);
    }
    box(c, wood[0], 14, 27, 10, 2);
    box(c, gold[2], 18, 27, 3, 2);
  } else {
    poly(c, p[1], [
      [13, 18],
      [24, 17],
      [25, 23],
      [28+hem,31],[24+hem,32],[20+hem,30],[15+hem,32],[11+hem,31],
      [14, 25],
    ]);
    line(c, p[3], 14, 19, 13, 27);
    line(c, p[0], 22, 20, 24, 29);
    box(c, p[2], 16, 24, 2, 6);
  }
  robeDetails(c,kind,job,rig,back);
  const wristX=10+Math.round(rig.hand), wristY=26+Math.round(rig.handY);
  const freeX=25+Math.round(rig.offX), freeY=26+Math.round(rig.offY);
  if(!back || diag) heldItem(c,job,kind,wristX-1,wristY-1,rig.angle+2.05);
  for(const [sx,wx,wy] of [[11,wristX,wristY],[24,freeX,freeY]]) {
    const elbowX=Math.round((sx+wx)/2)+(sx<19?-1:1), elbowY=Math.round((20+wy)/2);
    line(c,p[0],sx,20,elbowX,elbowY,4);
    line(c,p[1],elbowX,elbowY,wx-1,wy-1,4);
    line(c,p[2],sx,20,elbowX,elbowY,2);
    box(c,p[3],sx,20,3,1);
    box(c,skin[0],wx-1,wy-1,4,4);
    box(c,skin[2],wx-1,wy-1,3,2);
  }
  if (kind === 'knight' && !back) {
    poly(c, metal[0], [
      [24, 23],
      [31, 22],
      [32, 24],
      [31, 30],
      [27, 33],
      [24, 30],
    ]);
    poly(c, metal[2], [
      [25, 24],
      [30, 23],
      [31, 25],
      [30, 29],
      [27, 31],
      [25, 29],
    ]);
    poly(c, p[1], [
      [26, 25],
      [30, 24],
      [29, 29],
      [27, 30],
      [26, 28],
    ]);
    box(c, gold[2], 27, 25, 1, 4);
  }
  c.translate(head+Math.round(rig.headX),Math.round(rig.headY));
  poly(c, h[0], [
    [12, 9],
    [14, 5],
    [21, 4],
    [25, 7],
    [26, 11],
    [25, 16],
    [22, 19],
    [16, 19],
    [12, 16],
  ]);
  if (!back) {
    poly(c, skin[1], [
      [13, 10],
      [23, 9],
      [25, 12],
      [24, 16],
      [21, 18],
      [17, 18],
      [13, 15],
    ]);
    box(c, skin[2], 14, 11, 9, 4);
    box(c, skin[3], 14, 11, 7, 2);
    box(c, skin[2], 16, 14, 6, 3);
    if (side) {
      box(c, skin[2], 11, 13, 3, 2);
      box(c, ink, 14, blink?13:12, 2, blink?1:2);
    } else {
      box(c,ink,14-(diag?1:0),blink?13:12,2,blink?1:2);
      box(c,ink,20-(diag?1:0),blink?13:12,2,blink?1:2);
      box(c, skin[3], 17, 14, 2, 1);
    }
    box(c, skin[0], 17 - (side ? 2 : 0), 16, 3, 1);
    box(c, skin[2], 23, 13, 2, 2);
  } else {
    box(c, h[1], 14, 10, 10, 7);
    box(c, h[2], 14, 11, 3, 4);
  }
  if (job.head === 'helm') {
    poly(c, metal[0], [
      [11, 10],
      [13, 5],
      [18, 3],
      [23, 4],
      [26, 7],
      [26, 13],
      [23, 14],
      [22, 10],
      [15, 10],
      [13, 13],
      [11, 13],
    ]);
    poly(c, metal[1], [
      [12, 10],
      [14, 6],
      [19, 4],
      [23, 5],
      [25, 8],
      [25, 11],
      [22, 9],
      [15, 9],
    ]);
    box(c, metal[2], 15, 6, 7, 2);
    box(c, metal[3], 15, 6, 4, 1);
    box(c, gold[2], 12, 10, 12, 1);
    box(c, metal[2], 23, 10, 2, 5);
    poly(c, p[1], [
      [16, 5],
      [17, 2],
      [22, 1],
      [24, 2],
      [26, 2],
      [24, 4],
      [20, 3],
      [18, 5],
    ]);
    box(c, p[3], 18, 2, 5, 1);
  } else if (job.head === 'hat' || job.head === 'mitre') {
    const hat = job.head === 'hat';
    poly(c, p[0], [
      [10, 10],
      [14, 8],
      [16, 3],
      [hat ? 23 : 20, 0],
      [24, 8],
      [28, 11],
      [24, 12],
      [14, 12],
    ]);
    poly(c, p[2], [
      [12, 10],
      [16, 8],
      [17, 4],
      [hat ? 22 : 20, 2],
      [23, 8],
      [25, 10],
    ]);
    box(c, gold[2], 15, 8, 9, 2);
    box(c, p[3], 17, 4, 2, 3);
  } else if (job.head === 'hood' || job.head === 'wrap') {
    poly(c, p[0], [
      [10, 11],
      [12, 6],
      [16, 3],
      [23, 4],
      [26, 8],
      [26, 16],
      [24, 19],
      [22, 16],
      [23, 10],
      [17, 9],
      [12, 13],
    ]);
    poly(c, p[2], [
      [12, 10],
      [14, 6],
      [18, 4],
      [22, 5],
      [24, 8],
      [18, 7],
    ]);
    if (!back) {
      box(c, p[1], 13, 15, 11, 3);
      box(c, p[2], 13, 15, 6, 1);
    }
  } else {
    poly(c, h[0], [
      [11, 12],
      [12, 7],
      [16, 4],
      [22, 4],
      [26, 8],
      [25, 16],
      [24, 18],
      [22, 15],
      [23, 10],
      [19, 9],
      [17, 11],
      [16, 9],
      [13, 12],
    ]);
    poly(c, h[1], [
      [13, 8],
      [16, 5],
      [21, 5],
      [24, 7],
      [20, 7],
      [18, 8],
      [16, 7],
    ]);
    box(c, h[2], 15, 6, 4, 1);
    if (job.head === 'pin') {
      oval(c, h[0], 23, 6, 4, 4);
      line(c, gold[2], 20, 7, 28, 3);
      box(c, p[3], 26, 2, 2, 2);
    } else {
      oval(c, h[0], 19, 4, 4, 3);
      box(c, job.head === 'crown' ? gold[2] : p[2], 16, 5, 7, 1);
      if (job.head === 'crown') box(c, gold[2], 18, 0, 2, 3);
    }
  }
  headDetails(c,kind,job,back,side,blink);
}
function creature(c, kind, dir, frame, east) {
  if (dir > 4) {
    c.translate(38, 0);
    c.scale(-1, 1);
  }
  const bob = frame % 2,
    step = [0, 1, 0, -1][frame % 4],
    back = dir >= 3 && dir <= 5;
  const front = dir === 0 || dir === 4,
    side = dir === 2 || dir === 6;
  // The caller paints the grounded silhouette once before placing this sprite.
  c.translate(0, -bob);
  if (kind === 'slime') {
    const p = east
      ? ['#384f4d', '#5c8784', '#86b4a2', '#c0cf9c']
      : ['#3e6147', '#648c54', '#9dbd6c', '#e2e5a1'];
    oval(c, p[0], 19, 30, 11, 7);
    oval(c, p[1], 19, 28, 10, 8);
    oval(c, p[2], 17, 26, 7, 6);
    box(c, p[3], 14, 22, 4, 2);
    if (!back) {
      const x = front ? 16 : 14;
      box(c, ink, x - 1, 29, 2, 3);
      if (!side) box(c, ink, x + 6, 29, 2, 3);
      box(c, p[3], x - 1, 29, 1, 1);
    } else {
      box(c, p[2], front ? 17 : 21, 29, 4, 2);
      box(c, p[3], front ? 18 : 22, 28, 2, 1);
    }
    return;
  }
  const wolf = kind === 'wolf';
  const p = wolf
    ? east
      ? ['#414b50', '#68757a', '#929b96', '#c0c2aa']
      : ['#38464a', '#627274', '#89958d', '#c5c3a4']
    : east
      ? ['#503e34', '#806447', '#a8875c', '#d2ad76']
      : ['#503e37', '#795847', '#a57655', '#cca780'];
  const bodyX = front ? 20 : 22,
    bodyW = front ? 8 : 11,
    bodyY = front ? 25 : 26;
  // Tail opposite the muzzle makes diagonal, side and rear silhouettes readable.
  if (!front) {
    const tailY = back ? 19 : 24;
    poly(c, p[0], [
      [26, 26],
      [30, tailY],
      [34, tailY - 7],
      [36, tailY - 9],
      [36, tailY - 1],
      [32, tailY + 4],
      [27, 29],
    ]);
    poly(c, p[2], [
      [28, 26],
      [32, tailY],
      [35, tailY - 5],
      [34, tailY],
      [31, tailY + 3],
    ]);
  }
  for (const [x, d] of [
    [bodyX - bodyW + 2, step],
    [bodyX + bodyW - 4, -step],
    [bodyX - 2, -step],
  ]) {
    box(c, p[0], x, 28, 4, 7 + d);
    box(c, p[1], x + 1, 28, 2, 5 + d);
    box(c, p[0], x - 1, 34 + d, 5, 2);
  }
  oval(c, p[0], bodyX, bodyY, bodyW + 1, 8);
  oval(c, p[1], bodyX, bodyY - 1, bodyW, 7);
  oval(c, p[2], bodyX - 1, bodyY - 3, bodyW - 2, 4);
  box(c, p[3], bodyX - 4, bodyY - 6, 5, 1);
  const hx = front ? 19 : side ? 9 : 12,
    hy = back ? 18 : 24;
  for (const x of [hx - 5, hx + 2]) {
    poly(c, p[0], [
      [x - 1, hy - 2],
      [x, hy - (wolf ? 11 : 8)],
      [x + 5, hy - 4],
      [x + 4, hy],
    ]);
    poly(c, p[2], [
      [x, hy - 3],
      [x + 1, hy - 8],
      [x + 3, hy - 4],
    ]);
  }
  oval(c, p[0], hx, hy + 1, 7, 7);
  oval(c, p[2], hx, hy, 6, 6);
  if (wolf)
    poly(c, p[3], [
      [hx - 5, hy + 1],
      [hx - 2, hy + 2],
      [hx + 1, hy + 2],
      [hx + 6, hy],
      [hx + 4, hy + 5],
      [hx, hy + 8],
      [hx - 3, hy + 6],
    ]);
  if (!back) {
    const fx = front ? hx : hx - 3;
    if (wolf) {
      box(c, p[3], fx - 3, hy + 2, 6, 3);
      box(c, ink, fx - 2, hy + 2, 3, 2);
    } else {
      oval(c, '#825b4b', fx, hy + 4, 5, 3);
      box(c, '#bd8a6c', fx - 3, hy + 2, 6, 2);
      box(c, p[0], fx - 2, hy + 4, 1, 1);
      box(c, p[0], fx + 1, hy + 4, 1, 1);
      box(c, '#e1cea2', fx + 3, hy + 3, 2, 3);
      if (front) box(c, '#e1cea2', fx - 4, hy + 3, 2, 3);
    }
    box(c, ink, fx - 4, hy - 1, 2, 2);
    if (!side) box(c, ink, fx + 3, hy - 1, 2, 2);
    box(c, '#e2b974', fx - 4, hy - 1, 1, 1);
  } else {
    poly(c, p[1], [
      [hx - 6, hy + 1],
      [hx - 2, hy + 2],
      [hx + 1, hy + 4],
      [hx + 6, hy + 1],
      [hx + 4, hy + 6],
      [hx, hy + 8],
    ]);
    if (front)
      poly(c, p[0], [
        [18, 27],
        [23, 27],
        [22, 33],
        [19, 36],
        [17, 33],
      ]);
  }
}

// Frames are sampled at 20 fps. Combat timers run independently of visual hit-stop.
const AnimState = Object.freeze({
  idle: 'idle',
  walk: 'walk',
  run: 'run',
  attack: 'attack',
  skill: 'skill',
  hurt: 'hurt',
  guard: 'guard',
  pray: 'pray',
  channel: 'channel',
  summon: 'summon',
  stealth: 'stealth',
  revive: 'revive',
  phaseShift: 'phaseShift',
  ultimate: 'ultimate',
});

function motion(state, pose, duration, ...effects) {
  return {
    state,
    pose,
    duration,
    effects,
    anticipation: 0.27,
    active: 0.54,
    hitStop: ['attack', 'ultimate'].includes(state) ? 48 : 0,
  };
}
const strike = (pose, ...fx) => motion('attack', pose, 720, ...fx);
const brace = (...fx) => motion('guard', 'brace', 930, ...fx);
const cast = (pose, ...fx) => motion('channel', pose, 950, ...fx);
const ultimate = (pose, ...fx) => motion('ultimate', pose, 1560, ...fx);
function visual(name, description, silhouette, colors, motionSet, phaseVisuals = {}) {
  const [helmet, weapon, shield, cloak, build] = silhouette.split(' ');
  const [dark, steel, light, cloth, trim, glow] = colors.split(' ').map((value) => '#' + value);
  return {
    name,
    appearance: {
      description,
      helmet,
      weapon,
      shield,
      cloak,
      build,
      palette: { dark, steel, light, cloth, trim, glow },
    },
    motionSet,
    vfxSet: Object.fromEntries(Object.entries(motionSet).map(([key, m]) => [key, m.effects])),
    phaseVisuals,
  };
}
const knightVisualSpecs = {
  knight: visual(
    '기사',
    '철제 반투구와 판금 흉갑, 짧은 청색 망토와 원형 방패',
    'open sword round short regular',
    '354451 748792 b8c7c2 385f82 c9ae6f d7f6ff',
    {
      강타: strike('overhead', 'arc'),
      '방패 올리기': brace('guardRing'),
      '기사단의 결의': ultimate('salute', 'rune', 'ascend'),
    },
  ),
  paladin: visual(
    '성기사',
    '금장 백은 갑옷, 십자 문양 방패와 백금 망토',
    'crested longsword cross mantle regular',
    '635e55 b3b4a9 f2ead3 b9a880 e8bf6e fff4b6',
    {
      기도: motion('pray', 'kneel', 1400, 'rune', 'ascend'),
      '성광 베기': strike('sweep', 'arc', 'cross'),
      '성역 선포': ultimate('plant', 'rune', 'dome'),
    },
  ),
  templar: visual(
    '템플러',
    '두꺼운 성전 판금과 성휘 견갑, 백색 서코트와 타워 실드',
    'great sword tower surcoat broad',
    '525b67 a2afae dedecb c6c6ac d5b661 ffed9a',
    {
      '신성 방벽': brace('dome'),
      '빛의 연격': strike('combo', 'multiArc', 'ripple'),
      '성전의 깃발': ultimate('plant', 'banner', 'rune'),
    },
  ),
  crusader: visual(
    '성전 기사단장',
    '날개 왕관 투구와 금장 풀플레이트, 성검과 긴 성휘 망토',
    'wingcrown holyblade tower royal broad',
    '72613c c8aa68 ffeab9 d4cbb3 f3cf65 fff5c7',
    {
      '절대 수호진': motion('guard', 'spread', 1050, 'rune', 'dome'),
      '천상의 일격': strike('overhead', 'lightning', 'ripple'),
      '불멸의 성전사': ultimate('salute', 'pillar', 'skySeal', 'ascend'),
    },
  ),
  inquisitor: visual(
    '단죄관',
    '날개 칼라의 청회색 중갑과 뾰족한 십자가형 심판검',
    'visor greatsword none collar regular',
    '3b4457 768398 acb7bf 435675 bba773 f9cc9d',
    {
      '이단 낙인': cast('point', 'brand'),
      '단죄의 검': strike('leap', 'judgment', 'ripple'),
      '심판의 낙뢰': ultimate('point', 'brand', 'lightning'),
    },
  ),
  highInquisitor: visual(
    '대심문관',
    '붉은 금장 스톨, 후광과 날개 장식, 거대한 심판검',
    'mitre judgeblade none halo broad',
    '51414a 95878a d7c6af 9f4542 e2b573 ffb79b',
    {
      '죄악 청산': strike('combo', 'brand', 'multiArc'),
      '신벌의 사슬': cast('spread', 'chains'),
      '최후의 대심판': ultimate('plant', 'judgment', 'brand', 'detonate'),
    },
  ),
  warlord: visual(
    '전쟁군주',
    '긁힌 붉은 철갑, 붉은 깃털과 도끼날 전투검',
    'plume cleaver buckler torn broad',
    '503d3d 947269 c3977d 9b483b c48a53 ff9f6a',
    {
      '전장의 함성': cast('roar', 'roar', 'sparks'),
      '돌파 강타': strike('dash', 'speed', 'dust'),
      '무한 전선의 패기': ultimate('roar', 'banner', 'roar'),
    },
  ),
  dragon: visual(
    '드래곤 나이트',
    '용린 건틀릿과 뿔 투구, 붉은 용문장 망토와 드래곤 랜스',
    'horns lance scale scaled regular',
    '523f39 98634e d2986a 923c36 c4a356 ffab62',
    {
      '용창 돌격': strike('thrust', 'speed', 'lance'),
      '화염 비늘 갑주': brace('flame', 'scales'),
      용인화: ultimate('roar', 'flame', 'ripple'),
      '용의 축복': ultimate('salute', 'blessing', 'pillar'),
    },
    {
      용인화: { form: 'drake', aura: 'flame' },
      '용의 축복': { form: 'blessed', aura: 'blessing' },
    },
  ),
  dragonLord: visual(
    '용기사단장',
    '용왕의 뿔 투구와 용익 장식, 대형 용살창',
    'dragoncrown dragonspear scale wings broad',
    '554337 b58a59 e8be80 a7533e e4bd61 ffbb7b',
    {
      '비룡 강하': strike('leap', 'ripple', 'dust'),
      '용왕의 포효': cast('roar', 'roar', 'flame'),
      '진·용인화': ultimate('roar', 'dragon', 'flame', 'storm'),
      '진·용의 축복': ultimate('salute', 'dragon', 'blessing', 'storm'),
    },
    {
      용인화: { form: 'drake', aura: 'flame' },
      '용의 축복': { form: 'blessed', aura: 'blessing' },
    },
  ),
  juggernaut: visual(
    '저거너트',
    '초중갑과 겹겹이 쌓인 거대 견갑, 전투 망치와 중방패',
    'slit hammer slab short heavy',
    '424d51 717d7b acb0a1 535e58 a5a078 f4ce8d',
    {
      '분쇄 돌진': strike('dash', 'dust', 'ripple'),
      '강철 피부': brace('scales', 'sparks'),
      '불굴의 거인': ultimate('brace', 'pillar', 'ripple'),
    },
  ),
  bastion: visual(
    '바스티온',
    '성벽 여장을 닮은 요새 중갑, 성채 방패에 새긴 왕실 문장',
    'battlement maul fort fortress heavy',
    '414b4d 737e76 a9b49d 54645d b4a374 ddd39c',
    {
      '대지 고정': brace('fracture', 'ripple'),
      '요새 파쇄타': strike('slam', 'fracture', 'dust'),
      '난공불락의 성벽': ultimate('brace', 'walls', 'rune'),
    },
  ),
  black: visual(
    '흑기사',
    '자주빛 트림의 흑철 갑옷, 흑검과 어두운 망토',
    'barbed darkblade kite torn regular',
    '272831 4b475b 80718a 45364e 977698 be86e0',
    {
      '마기 흡수': cast('reach', 'drain'),
      '어둠의 일격': strike('low', 'arc', 'smoke'),
      '칠흑의 장막': ultimate('spread', 'smoke', 'rune'),
    },
  ),
  hell: visual(
    '혈기사',
    '가시 돋은 흑색·핏빛 갑옷, 찢어진 박쥐 망토와 혈검',
    'fang bloodblade spikes bat regular',
    '302831 6c4350 a46973 762e41 ba686d ff8192',
    {
      '피의 베기': strike('sweep', 'arc', 'drain'),
      '혈액 갑옷': brace('bloodMist', 'dome'),
      '진홍의 만찬': ultimate('spread', 'bloodMist', 'bloodflower', 'drain'),
    },
  ),
  blood: visual(
    '블러드 워든',
    '혈왕관과 핏빛 결정 대검, 길게 늘어지는 진홍 망토',
    'bloodcrown crystalblade none royal broad',
    '382a38 7a4653 bd7078 8c3547 db7f83 ff8c9c',
    {
      '혈왕의 창': strike('thrust', 'lance', 'drain'),
      '핏빛 각성': cast('roar', 'bloodMist', 'ascend'),
      '블러드 진화: 심홍의 군주': ultimate('spread', 'bloodflower', 'flame', 'ripple'),
    },
  ),
  shadow: visual(
    '섀도우 나이트',
    '눈매를 가리는 두건, 경량 흑갑과 그림자 천, 날렵한 검',
    'hood rapier none scarf light',
    '282b38 48465b 74718b 393747 8973a3 b49bdc',
    {
      '그림자 습격': motion('stealth', 'dash', 820, 'ghosts', 'arc'),
      '영혼 잠식': cast('reach', 'tendrils', 'drain'),
      '암영 분신난무': ultimate('combo', 'ghosts', 'multiArc'),
    },
  ),
  phantom: visual(
    '팬텀 나이트',
    '부유하는 반투명 망령 갑주와 푸른 영혼 불꽃의 검',
    'wraith spiritblade none ghost light',
    '303949 526876 8ca6a8 50576d 9b98c0 9ae4f5',
    {
      '망령의 일섬': strike('dash', 'speed', 'arc'),
      유령화: motion('stealth', 'float', 970, 'ghosts', 'smoke'),
      '사령 군단의 밤': ultimate('spread', 'legion', 'multiArc'),
    },
  ),
  death: visual(
    '데스나이트',
    '골격 모티프의 칠흑 장갑, 빛나는 냉기 룬 대검과 사신 망토',
    'skull runeblade none reaper broad',
    '262e3b 465565 83919b 383847 9aa9a8 80cfe9',
    {
      '부패의 저주': cast('spread', 'rune', 'tendrils'),
      '망자 소환': motion('summon', 'plant', 1100, 'summonCircle', 'ascend'),
      '혹한의 룬검': strike('overhead', 'ice', 'arc'),
      '영혼 강탈': cast('reach', 'drain', 'souls'),
      '사신의 영혼 수확': ultimate('sweep', 'souls', 'skySeal', 'drain'),
    },
    { stack: { aura: 'souls', rate: 'tempStatLevel' } },
  ),
  dullahan: visual(
    '듀라한',
    '목에서 마기가 피어나는 목 없는 기사, 무거운 저주갑과 마검·방패',
    'headless curseblade kite torn broad',
    '2f303b 51495c 8c798b 4e3644 a07881 dc8caa',
    {
      '마기 참격': strike('sweep', 'arc', 'smoke'),
      '단두대의 춤': strike('combo', 'multiArc', 'speed'),
      '목 없는 기사의 절규': ultimate('roar', 'roar', 'tendrils', 'storm'),
    },
    {
      1: { form: 'headless', aura: 'mist' },
      2: { form: 'frenzy', aura: 'flame' },
      3: { form: 'severed', aura: 'storm' },
    },
  ),
};



// Native art pixels; helmets, plumes and weapons sit outside the anatomical height.
const poseSteps = 24;
const PIXEL_KNIGHT_GEOMETRY = Object.freeze({
  width: 128,
  height: 112,
  footX: 64,
  footY: 90,
  bodyHeight: 38,
  headHeight: 16,
  bodyToHead: 38 / 16,
  directions: 8,
  frames: poseSteps + 1,
});
const PIXEL_KNIGHT_LAYERS = Object.freeze([
  'cape',
  'armor',
  'headgear',
  'weapon',
  'shield',
  'aura',
]);
const DIRECTION_NAMES = Object.freeze([
  '남',
  '남서',
  '서',
  '북서',
  '북',
  '북동',
  '동',
  '남동',
]);
const tiers = {
  knight: 1,
  paladin: 2,
  warlord: 2,
  black: 2,
  templar: 3,
  inquisitor: 3,
  dragon: 3,
  juggernaut: 3,
  hell: 3,
  shadow: 3,
  crusader: 4,
  highInquisitor: 4,
  dragonLord: 4,
  bastion: 4,
  blood: 4,
  phantom: 4,
  death: 'hidden',
  dullahan: 'hidden',
};
const loop = (state, duration) => ({
  state,
  pose: state,
  duration,
  effects: [],
  hitStop: 0,
  loop: true,
});
const fallbackRevive = {
  state: 'revive',
  pose: 'revive',
  duration: 1350,
  effects: ['pillar', 'rune'],
  hitStop: 0,
};
function shade(hex, factor) {
  return (
    '#' +
    hex
      .slice(1)
      .match(/../g)
      .map((v) =>
        Math.min(255, Math.round(parseInt(v, 16) * factor))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

// The existing combat motion names remain authoritative, so skills and artwork stay aligned.
const pixelKnightSprites = freeze(
  Object.fromEntries(
    Object.entries(knightVisualSpecs).map(([id, spec]) => {
      const a = spec.appearance,
        p = a.palette;
      const motions = Object.values(spec.motionSet);
      const attack = motions.find((m) => m.state === 'attack') || {
        state: 'attack',
        pose: 'sweep',
        duration: 620,
        effects: ['arc'],
        hitStop: 48,
      };
      const skill = motions.find((m) => !['attack', 'ultimate'].includes(m.state)) || attack;
      return [
        id,
        {
          id,
          name: spec.name,
          tier: tiers[id],
          description: a.description,
          geometry: PIXEL_KNIGHT_GEOMETRY,
          palette: {
            outline: shade(p.dark, 0.66),
            shadow: p.dark,
            midtone: p.steel,
            highlight: p.light,
            cloth: p.cloth,
            clothShadow: shade(p.cloth, 0.68),
            clothLight: shade(p.cloth, 1.3),
            trim: p.trim,
            glow: p.glow,
          },
          parts: {
            headgear: { type: a.helmet, anchor: [0, -30] },
            armor: { type: a.build, anchor: [0, -20], engraving: tiers[id] },
            cape: { type: a.cloak, anchor: [0, -24] },
            weapon: { type: a.weapon, anchor: [-8, -16] },
            shield: { type: a.shield, anchor: [8, -15] },
            aura: { type: id, color: p.glow },
          },
          motions: {
            idle: loop('idle', 1200),
            walk: loop('walk', 640),
            attack: { ...attack },
            skill: { ...skill, state: 'skill' },
            ultimate: { ...motions.find((m) => m.state === 'ultimate') },
            revive: { ...fallbackRevive },
          },
          skillMotions: structuredClone(spec.motionSet),
          forms: structuredClone(spec.phaseVisuals),
        },
      ];
    }),
  ),
);

function knightLayerOrder(direction = 0) {
  const dir = ((Math.round(direction) % 8) + 8) % 8;
  if (dir >= 3 && dir <= 5) return ['weapon', 'shield', 'armor', 'cape', 'headgear', 'aura'];
  if (dir === 2 || dir === 6) return ['cape', 'shield', 'armor', 'headgear', 'weapon', 'aura'];
  return ['cape', 'armor', 'headgear', 'weapon', 'shield', 'aura'];
}

// Hold at the actual contact frame, then resume without changing combat simulation time.

const outline = '#292e37';
const headSkin = '#d1a284';
const twoPi = 2 * Math.PI;
const extent = PIXEL_KNIGHT_GEOMETRY.width;
function wing(c, x, y, sign, scale, p) {
  const points = [
    [0, 1],
    [3, -4],
    [11, -8],
    [18, -17],
    [17, -6],
    [13, -1],
    [12, 5],
    [9, 3],
    [5, 8],
    [3, 5],
    [0, 9],
  ];
  const shape = points.map(([dx, dy]) => [x + sign * dx * scale, y + dy * scale]);
  poly(c, p.dark, shape);
  for (const [end, up] of [
    [16, -12],
    [12, -4],
    [8, 2],
  ]) {
    line(c, p.cloth, x, y + 3, x + end * sign * scale, y + up * scale, 2);
    line(c, p.trim, x + sign, y + 1, x + (end - 1) * sign * scale, y + up * scale);
  }
}
function cloak(c, a, w, bob, back) {
  const p = a.palette;
  const short = a.cloak === 'short',
    long = ['royal', 'surcoat', 'reaper', 'ghost', 'fortress'].includes(a.cloak);
  const end = short ? -9 : long ? -1 : -4,
    flare = a.cloak === 'scarf' ? 16 : 11;
  if (a.cloak === 'halo') {
    for (let i = 0; i < 16; i++) {
      const theta = (i * twoPi) / 16;
      diamond(c, p.trim, Math.cos(theta) * 13, -29 + Math.sin(theta) * 12, 1);
    }
    wing(c, -5, -24, -1, 0.64, p);
    wing(c, 5, -24, 1, 0.64, p);
  }
  if (a.cloak === 'wings' || a.cloak === 'bat') {
    const scale = a.cloak === 'wings' ? 0.83 : 0.68;
    wing(c, -5, -23, -1, scale, p);
    wing(c, 5, -23, 1, scale, p);
  }
  poly(c, p.dark, [
    [-w, -24],
    [w, -24],
    [w + 1, -15],
    [flare + bob, end - 1],
    [9+bob,end-2],[7+bob,end+1],[2+bob,end-2],[-3+bob,end],[-7+bob,end-2],[-flare+bob,end+1],
    [-w, -15],
  ]);
  poly(c, p.cloth, [
    [-w + 1, -23],
    [w - 1, -23],
    [w, -15],
    [flare - 1 + bob, end - 2],
    [9+bob,end-3],[7+bob,end],[2+bob,end-3],[-3+bob,end-1],[-6+bob,end-3],[-flare+2+bob,end-1],
    [-w + 1, -15],
  ]);
  if (back || long) {
    line(c, p.trim, -w + 1, -19, -flare + 3, end - 2);
    line(c, p.dark, 3, -17, 6, end - 2);
  }
  if (a.cloak === 'collar' || a.cloak === 'reaper') {
    poly(c, p.cloth, [
      [-10, -31],
      [-2, -24],
      [9, -30],
      [7, -20],
      [-5, -20],
    ]);
    line(c, p.trim, -10, -31, -2, -24);
  }
}
function helm(c, a, x, y, back, side) {
  const p = a.palette,
    h = a.helmet;
  if (h === 'headless') {
    oval(c, outline, x, y + 6, 4, 2);
    box(c, p.glow, x - 2, y + 5, 2, 1);
    return;
  }
  c.save();
  c.translate(x, y);
  if (h === 'hood' || h === 'wraith') {
    poly(c, p.dark, [
      [-7, 2],
      [-6, -4],
      [-1, -8],
      [5, -6],
      [8, -1],
      [7, 8],
      [3, 10],
      [-6, 8],
    ]);
    poly(c, p.cloth, [
      [-6, 1],
      [-5, -3],
      [-1, -6],
      [4, -5],
      [6, -2],
      [2, -3],
      [-2, -2],
    ]);
    if (!back) {
      box(c, outline, -5, 0, 9, 5);
      box(c, p.glow, -4, 1, 2, 1);
      if (!side) box(c, p.glow, 1, 1, 2, 1);
      line(c, p.steel, -5, 4, 4, 3, 2);
    }
    c.restore();
    return;
  }
  poly(c, p.dark, [
    [-7, -1],
    [-5, -5],
    [-1, -7],
    [5, -6],
    [7, -2],
    [7, 5],
    [3, 8],
    [-4, 8],
    [-6, 4],
  ]);
  poly(c, p.steel, [
    [-6, -1],
    [-4, -4],
    [0, -6],
    [4, -5],
    [6, -2],
    [5, 4],
    [3, 7],
    [-3, 7],
    [-5, 3],
  ]);
  line(c, p.light, -5, -2, 0, -5, 2);
  box(c, p.trim, -5, -1, 10, 1);
  if (!back) {
    const open = ['open', 'crested', 'plume'].includes(h);
    poly(c, open ? headSkin : outline, [
      [-6, 0],
      [4, 0],
      [4, 4],
      [1, 6],
      [-3, 6],
      [-5, 4],
    ]);
    if (open) {
      box(c, outline, -5, 1, 2, 2);
      if (!side) box(c, outline, 0, 1, 2, 2);
      box(c, '#825746', -6, 0, 2, 3);
      box(c, '#ffe1ab', -3, 3, 2, 1);
      box(c, '#a97962', -4, 5, 4, 1);
      box(c, p.light, -6,-1,5,1);
    } else {
      box(c, p.glow, -5, 1, side ? 4 : 3, 1);
      if (!side) box(c, p.glow, 0, 1, 3, 1);
      if (h === 'skull') {
        box(c, p.light, -4, 3, 6, 1);
        for (let i = -3; i < 3; i += 2) box(c, p.light, i, 4, 1, 2);
      } else {
        box(c, p.steel, -4, 4, 6, 1);
        box(c, p.trim, -1, 3, 1, 3);
      }
    }
  } else {
    box(c, p.steel, -5, 1, 9, 4);
    line(c, p.dark, 0, -5, 1, 5);
  }
  if (['wingcrown', 'bloodcrown', 'dragoncrown', 'battlement', 'mitre'].includes(h)) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 4,
        height = h === 'battlement' ? 4 : i === 0 ? 7 : 5;
      poly(c, p.trim, [
        [x - 2, -4],
        [x - 2, -5 - height],
        [x + 1, -5 - height],
        [x + 2, -4],
      ]);
      box(c, p.light, x - 1, -4 - height, 1, height - 1);
    }
    diamond(c, p.glow, 0, -4, 2);
  }
  if (['fang', 'barbed', 'horns', 'dragoncrown', 'bloodcrown', 'wingcrown'].includes(h)) {
    for (const sign of [-1, 1]) {
      poly(c, p.trim, [
        [sign * 4, -4],
        [sign * 8, -6],
        [sign * 10, -10],
        [sign * 9, -3],
        [sign * 5, -1],
      ]);
      line(c, p.light, sign * 7, -5, sign * 9, -8);
    }
  }
  if (['open', 'crested', 'plume'].includes(h)) {
    poly(c, p.cloth, [
      [-2, -6],
      [0, -10],
      [5, -11],
      [9, -9],
      [12, -10],
      [10, -6],
      [6, -6],
      [3, -8],
      [1, -6],
    ]);
    box(c, h === 'plume' ? '#ef8d65' : p.light, 1, -9, 5, 1);
  }
  if (h === 'great' || h === 'slit') {
    box(c, p.dark, -7, -1, 12, 2);
    box(c, p.trim, -5, -2, 10, 1);
  }
  c.restore();
}
// Heraldic cuts belong to the armour, so an attached crest moves with its pauldron or helm.
const knightOrders={
  knight:['blade','plume'],paladin:['cross','wing'],templar:['tower','fort'],
  crusader:['sun','radiant'],inquisitor:['blade','visor'],highInquisitor:['star','radiant'],
  warlord:['claw','mane'],dragon:['fang','wyrm'],dragonLord:['wing','wyrm'],
  juggernaut:['tower','iron'],bastion:['tower','fort'],black:['moon','thorn'],
  hell:['fang','thorn'],blood:['flame','blood'],shadow:['chain','veil'],
  phantom:['moon','wisp'],death:['skull','bone'],dullahan:['chain','chain']
};
function knightHelmDetail(c,id,a,lean,back) {
  const type=knightOrders[id]?.[1];
  if(!type || type==='chain')return;
  const p=a.palette, boss=['crusader','highInquisitor','dragonLord','bastion','blood','death'].includes(id);
  const pal=[outline,p.dark,p.steel,p.trim,p.glow];
  c.save();c.translate(lean,-30);
  for(const s of [-1,1]) {
    if(type==='wing'||type==='radiant') {
      const h=boss?7:3;
      poly(c,p.dark,[[s*5,-4],[s*8,-10],[s*(10+h),-11-h],[s*(9+h),-6],[s*10,-2],[s*6,0]]);
      for(let n=0;n<(boss?3:2);n++) {
        const tip=(boss?15:12)-n*2;
        line(c,n%2?p.light:p.trim,s*7,-5+n,s*tip,-9-h+n*3);
      }
    }else if(type==='wyrm'||type==='thorn'||type==='blood'){
      const h=boss?5:2;
      poly(c,p.dark,[[s*4,-5],[s*8,-8],[s*10,-13-h],[s*12,-14-h],[s*12,-8],[s*9,-3],[s*6,-2]]);
      line(c,p.trim,s*6,-5,s*10,-9,2);line(c,p.light,s*10,-10,s*11,-13-h);
      if(type==='blood')diamond(c,p.glow,s*9,-7,1);
      if(type==='wyrm')line(c,p.steel,s*6,0,s*10,2);
    }else if(type==='fort'||type==='iron') {
      const x=s*6;
      poly(c,p.dark,[[x,-5],[x+s*3,-8],[x+s*4,-8],[x+s*4,0],[x+s,3],[x-s,1]]);
      box(c,p.steel,Math.min(x,x+s*3),-4,3,4);
      box(c,p.light,Math.min(x,x+s*3),-5,3,1);
      box(c,p.trim,x,1,1,1);
    }else if(type==='bone'){
      poly(c,p.light,[[s*5,0],[s*10,-4],[s*9,1],[s*7,4],[s*6,6]]);
      box(c,p.steel,s*6,0,2,1);
    }
  }
  if(type==='veil') {
    poly(c,p.cloth,[[1,-6],[7,-8],[14,-6],[17,-8],[14,-3],[6,-3],[2,-1]]);
    line(c,p.trim,5,-5,12,-5);
  }else if(type==='mane'||type==='plume'){
    const n=type==='mane'?3:1;
    for(let j=0;j<n;j++) {
      poly(c,p.dark,[[0,-6],[2+j*3,-12-j],[6+j*3,-14-j],[12+j*2,-11],[13+j*2,-8],[7+j*2,-10],[3,-6]]);
      line(c,j%2?p.trim:p.cloth,2+j*2,-10,6+j*2,-12-j,2);
      box(c,p.light,5+j*3,-12-j,2,1);
    }
  }else if(type==='wisp'){
    for(const [x,y] of [[7,-9],[9,-5],[10,0]])stamp(c,'flame',x,y,pal);
  }else if(type==='visor' && !back){
    line(c,p.light,-7,-1,3,-3);line(c,p.trim,-6,2,-4,6);
  }
  c.restore();
}
function knightMantle(c,id,a,width,back,hem){
  const p=a.palette, mark=knightOrders[id]?.[0];
  if(!mark)return;
  const pal=[outline,p.dark,p.steel,p.trim,p.light];
  if(back){stamp(c,mark,-3+hem,-22,pal);return;}
  if(id!=='knight'){
    const drop=['crusader','highInquisitor','blood','templar','death','bastion'].includes(id)?4:1;
    poly(c,p.dark,[[-3,-13],[4,-13],[4+hem,-6+drop],[1+hem,-7+drop],[-3+hem,-5+drop]]);
    poly(c,p.cloth,[[-2,-12],[3,-12],[3+hem,-7+drop],[1+hem,-8+drop],[-2+hem,-7+drop]]);
    line(c,p.trim,-2,-12,-2+hem,-8+drop);
  }
  const cx=width>7?-3:-2;
  stamp(c,mark,cx,-23,pal);
}
function shoulderDetail(c,a,id,s,x,r) {
  const p=a.palette,type=knightOrders[id]?.[1];
  if(['fort','iron'].includes(type)){
    const rows=type==='fort'?3:2;
    for(let i=0;i<rows;i++){
      const ox=x+s*(r-1+i%2);
      box(c,p.dark,ox-2,-25+i*3,5,3);box(c,p.steel,ox-2,-25+i*3,4,2);
      box(c,p.light,ox-2,-25+i*3,3,1);box(c,p.trim,ox,-24+i*3,1,1);
    }
  }else if(['radiant','wing','wyrm','blood','bone','thorn'].includes(type)){
    const n=type==='wing'?1:2;
    for(let j=0;j<n;j++){
      const x0=x+s*(r-2),y=-23+j*2, tip=x0+s*(5+j*2);
      poly(c,p.dark,[[x0,y-1],[tip,y-5],[tip-s,y],[x0+s,y+2]]);
      line(c,j?p.steel:p.trim,x0,y,tip-s,y-3);
    }
  }else if(type==='chain'||type==='veil') {
    const pal=[outline,p.dark,p.steel,p.trim,p.light];
    stamp(c,'chain',x-2,-24,pal,s>0);
  }
}
function shield(c, a, x, y, raised) {
  const p = a.palette,
    kind = a.shield;
  if (kind === 'none') return;
  c.save();
  c.translate(x, y);
  const wide = ['fort', 'slab', 'tower'].includes(kind),
    rx = wide ? 6 : 5,
    ry = wide ? 10 : 7;
  if (kind === 'round' || kind === 'buckler') {
    oval(c, p.dark, 0, 0, rx + 1, ry);
    oval(c, p.trim, -1, -1, rx - 1, ry - 2);
    oval(c, p.cloth, -1, 0, rx - 2, ry - 3);
    oval(c, p.light, -1, 0, 2, 2);
  } else {
    poly(c, p.dark, [
      [-rx, -ry + 2],
      [0, -ry - 1],
      [rx, -ry + 1],
      [rx, ry - 3],
      [0, ry + 1],
      [-rx, ry - 3],
    ]);
    poly(c, p.trim, [
      [-rx + 1, -ry + 2],
      [0, -ry],
      [rx - 1, -ry + 2],
      [rx - 1, ry - 4],
      [0, ry],
      [-rx + 1, ry - 3],
    ]);
    poly(c, p.cloth, [
      [-rx + 2, -ry + 3],
      [0, -ry + 2],
      [rx - 2, -ry + 3],
      [rx - 2, ry - 4],
      [0, ry - 2],
      [-rx + 2, ry - 4],
    ]);
    if (['cross', 'tower'].includes(kind)) {
      box(c, p.light, -1, -ry + 3, 2, ry + 3);
      box(c, p.light, -3, -3, 6, 2);
    } else if (kind === 'fort') {
      for (let i = -5; i <= 5; i += 4) {
        box(c, p.steel, i, -ry - 3, 3, 4);
        box(c, p.light, i, -ry - 3, 2, 1);
      }
      box(c, p.steel, -4, -7, 8, 9);
      box(c, p.dark, -2, -3, 4, 5);
      diamond(c, p.trim, 0, 4, 2);
    } else diamond(c, p.light, -1, 0, 3);
    if (kind === 'spikes')
      for (let i = -1; i <= 1; i++)
        poly(c, p.light, [
          [3, i * 4 - 1],
          [7, i * 4 - 3],
          [4, i * 4 + 1],
        ]);
  }
  if (raised) box(c, p.glow, -rx + 1, -ry + 2, 3, 1);
  c.restore();
}
function armament(c, a, x, y, angle) {
  const p = a.palette,
    k = a.weapon;
  const pole = ['lance', 'dragonspear'].includes(k),
    hammer = ['hammer', 'maul'].includes(k);
  const length = pole
    ? (k==='dragonspear'?38:34)
    : hammer
      ? (k==='maul'?21:18)
      : ['greatsword', 'judgeblade', 'runeblade', 'crystalblade'].includes(k)
        ? 27
        : k==='rapier'?24:20;
  const vx = Math.cos(angle),
    vy = Math.sin(angle),
    point = (t, n = 0) => [x + vx * t - vy * n, y + vy * t + vx * n];
  const edge = (color, t1, n1, t2, n2, width = 1) =>
    line(c, color, ...point(t1, n1), ...point(t2, n2), width);
  const pommel=pole?-9:-4;
  edge(p.dark,pommel,0,length,0,2);
  edge(p.trim,pommel,0,pole?length-8:3,0);
  if(pole){
    edge(p.light,0,0,8,0);
    for(let i=-6;i<length-11;i+=6) edge(p.steel,i,-1,i+1,1);
    const pennon=pole && k==='dragonspear';
    const root=length-11;
    poly(c,p.cloth,[point(root,0),point(root-2,4),point(root-6,pennon?9:5),point(root-5,2),point(root-8,3),point(root-4,0)]);
    edge(p.trim,root,0,root-3,3);
  }else{
    diamond(c,p.trim,...point(-4),1);
    edge(p.light,-4,-1,-3,-1);
  }
  if (hammer) {
    poly(c, p.dark, [
      point(length - 5, -5),
      point(length + 1, -6),
      point(length + 3, 5),
      point(length - 4, 6),
    ]);
    poly(c, p.steel, [
      point(length - 4, -4),
      point(length, -5),
      point(length + 2, 4),
      point(length - 3, 5),
    ]);
    edge(p.light, length - 4, -4, length, -5, 2);
    edge(p.trim, length - 3, -2, length - 2, 3);
    if(k==='maul'){
      poly(c,p.dark,[point(length-6,4),point(length+2,4),point(length+4,7),point(length-6,8)]);
      edge(p.light,length-5,5,length+1,5);
      for(const n of [-3,0,3])edge(p.trim,length-4,n,length-2,n);
    }else{
      edge(p.trim,length,-4,length+1,3);
      edge(p.light,length-4,3,length-3,4);
    }
  } else {
    const thick = pole
      ? 3
      : k === 'rapier'
        ? 1
        : ['cleaver', 'crystalblade', 'judgeblade', 'runeblade'].includes(k)
          ? 4
          : 2;
    const base = pole ? length - 10 : 3;
    poly(c, p.dark, [
      point(base, -thick),
      point(length - 4, -thick),
      point(length + 2, 0),
      point(length - 3, thick),
      point(base, thick),
    ]);
    poly(c, p.steel, [
      point(base, -thick + 1),
      point(length - 3, -thick + 1),
      point(length + 1, 0),
      point(base, thick - 1),
    ]);
    edge(
      [
        'darkblade',
        'bloodblade',
        'runeblade',
        'spiritblade',
        'crystalblade',
        'holyblade',
        'curseblade',
      ].includes(k)
        ? p.glow
        : p.light,
      base,
      0,
      length + 1,
      0,
    );
    if(pole) {
      edge(p.light,base,-2,length-1,0);
      if(k==='dragonspear'){
        for(const sign of [-1,1]){
          poly(c,p.trim,[point(base-1,0),point(base+2,sign*4),point(base+6,sign*6),point(base+5,sign*3),point(base+3,0)]);
          edge(p.light,base+2,sign*3,base+5,sign*5);
        }
      }
    } else {
      edge(p.trim, 2, -4, 2, 4, 2);
      edge(p.light, 2, -3, 2, 1);
    }
    if(k==='cleaver'||k==='crystalblade'){
      const n=k==='cleaver'?5:6;
      poly(c,p.dark,[point(7,-2),point(14,-n),point(length+1,-3),point(length+3,0),point(12,2)]);
      poly(c,p.steel,[point(9,-2),point(15,1-n),point(length,-2),point(length+1,0),point(12,1)]);
      edge(k==='crystalblade'?p.glow:p.light,14,1-n,length,-2);
    }
    if(k==='holyblade'||k==='judgeblade'){
      edge(p.trim,2,-5,5,-7,2); edge(p.trim,2,4,5,6,2);
      edge(p.light,3,-5,5,-6);diamond(c,p.glow,...point(4),1);
    }
    if(k==='runeblade')for(let i=7;i<length-2;i+=5)edge(p.glow,i,-2,i+2,-1);
  }
}
// Curves are sampled in native pixels. Contact, hips, shoulders and the hand
// are independent: the actor can shift its weight without sliding both boots.
const tau = Math.PI * 2;
const smooth = n => { const u=Math.max(0,Math.min(1,n)); return u*u*(3-2*u); };
function curve(t, keys) {
  for(let i=1;i<keys.length;i++) {
    const [end,b]=keys[i], [start,a]=keys[i-1];
    if(t<=end) return a+(b-a)*smooth((t-start)/(end-start));
  }
  return keys[keys.length-1][1];
}
function samplePose(motion,frame,phase) {
  const t=frame/poseSteps, wave=Math.sin(t*tau), sway=Math.sin(t*tau-.85);
  const rig={dx:0,dy:0,crouch:0,step:0,lift:0,headX:0,headY:0,hem:0,
    hand:0,handY:0,offX:0,offY:0,angle:-2.05,shield:0,stretch:0};
  if(motion==='idle' || motion==='walk' || motion==='run') {
    if(motion==='idle') {
      const inhale=-.62+.77*wave;
      rig.crouch=inhale;
      rig.headY=.58*Math.sin(t*tau-1.2);
      rig.hem=1.6*sway;
      rig.handY=.72*sway;rig.offY=-.7*wave;
      rig.angle+=.075*Math.sin(t*tau-.6);
    } else {
      const stride=motion==='run'?3.6:2.5;
      rig.step=wave*stride;
      rig.lift=Math.sin(t*tau-Math.PI/2)*(motion==='run'?2.5:1.7);
      rig.crouch=-1.3*Math.abs(Math.cos(t*tau));rig.dx=-.65+wave*.65;
      rig.headY=.6*Math.cos(t*tau*2-.75);rig.hem=2.5*sway;
      rig.hand=-wave*1.8;rig.offX=wave*1.5;rig.angle+=wave*.23;
      rig.handY=-Math.max(0,wave);rig.offY=-Math.max(0,-wave);
    }
    return rig;
  }
  const wind=curve(t,[[0,0],[.28,1],[.48,0],[1,0]]);
  const strike=curve(t,[[0,0],[.27,0],[.52,1],[.64,1],[.82,.34],[1,0]]);
  const follow=curve(t,[[0,0],[.4,0],[.65,1],[.84,.52],[1,0]]);
  const recoil=curve(t,[[0,0],[.2,1],[.48,.78],[.85,-.13],[1,0]]);
  const lift=curve(t,[[0,0],[.30,1],[.57,1],[.76,.6],[1,0]]);
  const spell=['cast','charge','point','reach','roar','salute','spread','kneel','plant','float'].includes(motion);
  if(motion==='hurt') {
    rig.dx=(phase===2?2:3)*recoil;rig.crouch=2.8*recoil;rig.headX=1.6*recoil;
    rig.headY=-.6*recoil;rig.hand=1.5*recoil;rig.offX=1.4*recoil;rig.offY=-2*recoil;
    rig.hem=-2*recoil;rig.angle+=.64*recoil;
  } else if(motion==='revive') {
    rig.crouch=6*(1-smooth(t/.72));rig.dy=-2*Math.sin(Math.PI*t);
    rig.headY=2*(1-smooth(t/.68));rig.hem=2.4*lift;rig.stretch=2*strike;
    rig.handY=3*(1-t)-3*strike;rig.offY=rig.handY;rig.angle+=.6*(1-t);
  } else if(motion==='brace') {
    rig.crouch=3*lift;rig.dx=-1.8*lift;rig.shield=-4.5*lift;
    rig.offY=-2.8*lift;rig.hand=1.4*lift;rig.angle-=.48*lift;rig.headY=lift;rig.hem=1.4*lift;
  } else if(spell) {
    rig.dx=1.4*wind-2.4*strike;rig.crouch=1.4*wind-1.5*lift;
    rig.headY=-1.3*lift+.6*follow;rig.headX=-.8*strike;
    rig.hand=2.2*wind-3.5*strike;rig.handY=-6.5*lift+2*follow;
    rig.offX=-1.2*wind+1.5*strike;rig.offY=-2.8*wind-5*strike;
    rig.angle+=.82*wind-.7*strike;rig.hem=-1.2*wind+3.4*follow;rig.stretch=2*strike;
    if(motion==='kneel' || motion==='plant') {rig.crouch+=4.5*lift;rig.angle-=.6*lift;}
    if(motion==='float')rig.dy=-3.5*Math.sin(Math.PI*t);
    if(motion==='roar'||motion==='spread'){rig.hand-=2*lift;rig.offX+=2*lift;rig.stretch+=2*lift;}
  } else {
    const thrust=motion==='dash' || motion==='thrust';
    const heavy=motion==='slam' || motion==='overhead' || motion==='leap';
    rig.dx=2.5*wind-3.8*strike+1*follow;
    rig.crouch=2*wind+1.6*strike;rig.headX=1.1*wind-1.6*strike;rig.headY=-wind+follow;
    rig.hand=(heavy?3.4:2.5)*wind-(thrust?7:4.5)*strike;
    rig.handY=-(heavy?8:4.5)*wind+(heavy?2.8:0)*strike;
    rig.offX=2*strike-1.3*wind;rig.offY=-2*wind+follow;
    rig.shield=1.5*strike-1.6*wind;rig.hem=-1.6*wind+3*follow;
    rig.angle+=(heavy?1.85:1.18)*wind-(heavy?2.05:thrust?1:1.75)*strike;
    rig.step=1.4*wind-2*strike;
    if(motion==='leap')rig.dy=-6*Math.sin(Math.PI*Math.min(1,t/.6));
    if(motion==='low')rig.crouch+=2*strike;
    if(motion==='combo'){rig.angle+=Math.sin(2*tau*t)*strike*.9;rig.hand+=Math.sin(2*tau*t)*strike;}
  }
  return rig;
}
class KnightSprite {
  constructor() {
    this.cache = new Map();
    this.layerCache = new Map();
  }
  portrait(rank = 'knight', phase = 1) {
    const spec = knightVisualSpecs[rank] || knightVisualSpecs.knight;
    const sprite = this.get(rank, spec, 0, 'idle', 0, '', phase);
    return pixelCanvas(48, 48, (c) => {
      box(c, '#172b34', 0, 0, 48, 48);
      oval(c, '#0d1e27', 24, 45, 13, 3);
      c.drawImage(sprite, 24 - sprite.width / 2, 46 - sprite.footY);
    });
  }
  get(rank, spec, dir, pose, frame, form, phase, visible = {}) {
    const mask = PIXEL_KNIGHT_LAYERS.map((name) => (visible[name] !== false ? '1' : '0')).join('');
    const key = [rank, dir, pose, frame, form, phase, mask].join('/');
    if (!this.cache.has(key)) {
      if (this.cache.size >= 384) this.cache.delete(this.cache.keys().next().value);
      const layers = this.getLayers(rank, spec, dir, pose, frame, form, phase);
      const silhouette = pixelCanvas(extent, PIXEL_KNIGHT_GEOMETRY.height, (c) => {
        for (const part of knightLayerOrder(dir))
          if (part !== 'aura' && visible[part] !== false) c.drawImage(layers[part], 0, 0);
      });
      this.cache.set(
        key,
        pixelCanvas(extent, PIXEL_KNIGHT_GEOMETRY.height, (c) => {
          // One native-pixel contour separates the silhouette from foliage and bright VFX.
          for (const [dx, dy] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ])
            c.drawImage(silhouette, dx, dy);
          c.globalCompositeOperation = 'source-in';
          c.fillStyle = pixelKnightSprites[rank]?.palette.outline || outline;
          c.fillRect(0, 0, extent, PIXEL_KNIGHT_GEOMETRY.height);
          c.globalCompositeOperation = 'source-over';
          c.drawImage(silhouette, 0, 0);
          if (visible.aura !== false) c.drawImage(layers.aura, 0, 0);
        }),
      );
    }
    const sprite = this.cache.get(key);
    sprite.footY = PIXEL_KNIGHT_GEOMETRY.footY;
    return sprite;
  }
  getLayers(rank, spec, dir, pose, frame, form, phase) {
    const key = [rank, dir, pose, frame, form, phase].join('/');
    if (!this.layerCache.has(key)) {
      const data = pixelKnightSprites[rank];
      const appearance = data
        ? {
            ...spec.appearance,
            helmet: data.parts.headgear.type,
            build: data.parts.armor.type,
            cloak: data.parts.cape.type,
            weapon: data.parts.weapon.type,
            shield: data.parts.shield.type,
            palette: {
              dark: data.palette.shadow,
              steel: data.palette.midtone,
              light: data.palette.highlight,
              cloth: data.palette.cloth,
              trim: data.palette.trim,
              glow: data.palette.glow,
            },
          }
        : spec.appearance;
      if (this.layerCache.size >= 64) this.layerCache.delete(this.layerCache.keys().next().value);
      this.layerCache.set(
        key,
        Object.fromEntries(
          PIXEL_KNIGHT_LAYERS.map((part) => [
            part,
            pixelCanvas(extent, PIXEL_KNIGHT_GEOMETRY.height, (c) =>
              this.paint(c, appearance, dir, pose, frame, form, phase, part, data),
            ),
          ]),
        ),
      );
    }
    return this.layerCache.get(key);
  }
  paint(c, a, dir, motion, frame, form, phase, part, pixelSpec) {
    const p = a.palette,
      back = dir >= 3 && dir <= 5,
      side = dir === 2 || dir === 6;
    const pose = samplePose(motion, frame, phase),
      heavy = a.build === 'heavy',
      broad = a.build === 'broad' || heavy;
    const width = heavy ? 10 : broad ? 8 : a.build === 'light' ? 5 : 6;
    c.translate(PIXEL_KNIGHT_GEOMETRY.footX, PIXEL_KNIGHT_GEOMETRY.footY);
    if (dir > 4) c.scale(-1, 1);
    c.translate(0,Math.round(pose.dy));
    const lean = side ? -3 : dir % 2 ? -2 : 0,
      bob = Math.round(pose.hem);
    const transformed = form === 'drake',
      ghost = a.helmet === 'wraith';
    if (part === 'cape' && transformed) {
      poly(c, p.dark, [
        [5, -14],
        [12, -9],
        [18, -10],
        [22, -15],
        [22, -9],
        [19, -5],
        [12, -4],
        [4, -7],
      ]);
      line(c, p.trim, 8, -9, 16, -7, 2);
      for (let i = 0; i < 3; i++) diamond(c, p.glow, 10 + i * 3, -10 - (i % 2), 1);
    }
    if (part === 'armor')
      for (const [bx, offset] of [
        [-4, pose.step],
        [3, -pose.step],
      ]) {
        const swinging=bx<0?pose.lift:-pose.lift;
        const dy=(ghost?-2:0)-Math.max(0,Math.round(swinging));
        box(c, p.dark, bx - 1 + offset, -10 + dy, 5, 10);
        box(c, p.steel, bx + offset, -9 + dy, 3, 6);
        box(c, p.dark, bx - 2 + offset, -3 + dy, 6, 3);
        box(c, p.light, bx - 2 + offset, -3 + dy, 3, 1);
        box(c,p.light,bx+offset,-8+dy,2,1);
        box(c,p.trim,bx-1+offset,-6+dy,3,1);
      }
    const torsoX=Math.round(pose.dx*(heavy?.68:1));
    c.translate(torsoX,Math.round(pose.crouch));
    if (part === 'cape') {
      cloak(c, a, width, bob, back);
      const shades = pixelSpec?.palette;
      if (shades)
        for (const x of [-5, 0, 5]) {
          line(c, shades.clothShadow, x, -20, x + bob, -7);
          line(c, shades.clothLight, x - 1, -19, x - 1 + bob, -9);
        }
      if(back)knightMantle(c,pixelSpec?.id,a,width,true,bob);
      if (back && pixelSpec?.tier >= 3) {
        diamond(c, p.trim, 0, -16, 3);
        diamond(c, p.light, 0, -17, 1);
        line(c, p.trim, 0, -13, 0, -7);
      }
    }
    if (part === 'armor') {
      if (!back) {
        poly(c, p.dark, [
          [-width, -23],
          [-4, -26],
          [5, -26],
          [width, -22],
          [width - 1, -11],
          [4, -7],
          [-4, -8],
          [-width, -11],
        ]);
        poly(c, p.steel, [
          [-width + 1, -22],
          [-4, -25],
          [4, -25],
          [width - 1, -22],
          [width - 2, -12],
          [3, -9],
          [-3, -9],
          [-width + 1, -12],
        ]);
        poly(c, p.light, [
          [-width + 1, -23],
          [-3, -24],
          [2, -23],
          [1, -20],
          [-3, -19],
          [-width + 2, -20],
        ]);
        for (let y = -17; y < -11; y += 3) {
          line(c, p.dark, -width + 2, y, 0, y + 2);
          line(c, p.trim, 1, y + 1, width - 2, y - 1);
        }
        if (a.helmet === 'skull')
          for (let j = 0; j < 3; j++) {
            line(c, p.light, -5, -22 + j * 3, 0, -20 + j * 3);
            line(c, p.light, 1, -20 + j * 3, 5, -22 + j * 3);
          }
        box(c, p.dark, -width + 1, -11, width * 2 - 2, 2);
        diamond(c, p.trim, -1, -10, 2);
        // Small linked plates, rivets and a tier crest remain readable at native scale.
        for (const sx of [-1, 1]) {
          box(c, p.light, sx * (width - 2), -22, 1, 1);
          box(c, p.trim, sx * (width - 2), -15, 1, 1);
          for (let row = 0; row < 3; row++) box(c, p.dark, sx * 3, -10 + row, 1, 1);
        }
        if (pixelSpec?.tier >= 3) diamond(c, p.trim, 0, -22, 2);
        if (pixelSpec?.tier === 4) {
          box(c, p.light, 0, -23, 1, 1);
          line(c, p.trim, -4, -18, 0, -16);
          line(c, p.trim, 0, -16, 4, -18);
        }
      }
      if(!back)knightMantle(c,pixelSpec?.id,a,width,false,bob);
      for (const sideDir of [-1, 1]) {
        const x=sideDir*(width+1);
        const wristX=x+Math.round(sideDir<0?pose.hand:pose.offX+pose.shield);
        const wristY=-15+Math.round(sideDir<0?pose.handY:pose.offY);
        const elbowX=Math.round((x+wristX)/2+sideDir), elbowY=Math.round((-21+wristY)/2)+1;
        line(c,p.dark,x-1,-21,elbowX-1,elbowY,4);
        line(c,p.steel,x,-21,elbowX,elbowY,2);
        line(c,p.dark,elbowX-1,elbowY,wristX-1,wristY,4);
        line(c,p.steel,elbowX,elbowY,wristX,wristY,2);
        box(c,p.trim,wristX-1,wristY,3,2);
        const r = heavy ? 6 : broad ? 5 : 3;
        oval(c, p.dark, x, -22, r + 1, heavy ? 6 : 4);
        oval(c, p.steel, x - 1, -23, r, heavy ? 4 : 3);
        box(c, p.light, x - r, -24, r + 1, 1);
        box(c, p.trim, x - r + 1, -20, r + 1, 1);
        if (a.shield === 'scale' || transformed)
          for (let j = 0; j < 3; j++) diamond(c, p.trim, x - 3 + j * 2, -23 + (j % 2), 1);
        if (heavy) {
          box(c, p.dark, x - r, -22, r * 2, 1);
          box(c, p.light, x - r + 1, -21, r * 2 - 3, 1);
        }
        shoulderDetail(c,a,pixelSpec?.id,sideDir,x,r);
      }
    }
    if (part === 'headgear') {
      c.translate(Math.round(pose.headX),Math.round(pose.headY));
      helm(c,a,lean,-30,back,side);
      knightHelmDetail(c,pixelSpec?.id,a,lean,back);
    }
    if (part === 'headgear' && transformed) {
      for (const sign of [-1, 1])
        poly(c, p.glow, [
          [lean + sign * 3, -34],
          [lean + sign * 7, -38],
          [lean + sign * 8, -43],
          [lean + sign * 9, -36],
          [lean + sign * 5, -32],
        ]);
      if (!back)
        poly(c, p.steel, [
          [-7 + lean, -30],
          [-12 + lean, -27],
          [-9 + lean, -25],
          [-3 + lean, -26],
        ]);
    }
    const handX = -width - 1 + Math.round(pose.hand),
      handY = -16 + Math.round(pose.handY);
    if (part === 'weapon') {
      const ready=motion==='idle'||motion==='walk'||motion==='run';
      const bearing=ready?({lance:-.30,dragonspear:-.34,maul:-.30,hammer:-.22,cleaver:-.26,
        judgeblade:-.21,runeblade:-.18,holyblade:-.17,rapier:-.32}[a.weapon]||0):0;
      armament(c,a,handX,handY,pose.angle+bearing+(back?-.13:0));
      box(c, p.dark, handX - 1, handY, 4, 3);
      box(c, p.light, handX - 1, handY, 3, 1);
    }
    const shieldX = motion === 'brace' ? Math.max(0, width - 4) : width + 2;
    if (part === 'shield')
      shield(
        c,
        a,
        shieldX + Math.round(pose.shield+pose.offX),
        -15 + Math.round(pose.offY),
        motion === 'brace',
      );
    if (part === 'aura') {
      if (phase >= 2 && a.helmet === 'headless') {
        const wave=Math.sin(frame/poseSteps*tau);
        const neckX=lean+Math.round(pose.headX);
        poly(c,p.dark,[[neckX-4,-25],[neckX-2,-30],[neckX,-28],[neckX+2,-31+Math.round(wave)],[neckX+3,-25]]);
        line(c,p.glow,neckX-1,-26,neckX,-28+Math.round(wave));
        if(phase>=3) for(let i=0;i<3;i++) box(c,i===1?p.light:p.trim,neckX+5+i*2,-25-i+Math.round(wave),1,1);
      }
      if (form === 'blessed') {
        for (let i = 0; i < 9; i++) {
          const t = (i * Math.PI) / 8;
          box(c, i % 2 ? p.trim : p.glow, Math.cos(t) * 13, -35 - Math.sin(t) * 8, 1, 1);
        }
      }
    }
  }
}


// Robe dyes, headpieces and implements follow each mage's school.
const schools = [
  ['elementalist','원소술사','#eb9669','hat','staff'], ['archmage','아크메이지','#c099e6','hat','staff'],
  ['elementalMaster','엘리멘탈 마스터','#8ad7ba','crown','wand'], ['sage','대현자','#f5d991','mitre','wand'],
  ['spirit','정령술사','#96d69e','pin','wand'], ['arcanist','비전술사','#a8a0e0','crown','staff'],
  ['runeMage','룬마법사','#8ac7e0','wrap','talisman'], ['runeMaster','룬 마스터','#a1e2e5','crown','talisman'],
  ['darkMage','흑마법사','#ae89cb','hood','staff'], ['necromancer','네크로맨서','#a1ba91','hood','staff'],
  ['lich','리치','#93cfca','crown','staff'], ['archlich','아크리치','#c4a2e1','crown','staff'],
  ['warlock','워록','#bb7998','hood','talisman'], ['demonContractor','악마 계약자','#ee9679','crown','talisman']
];
const aliases = new Map([['모험가','adventurer'], ['마법사','mage'], ['견습 마법사','mage']]);
const thiefVisuals = {
  thief: ['#a98047','none'], assassin: ['#695b86','hood'], venomancer: ['#70975b','wrap'],
  trickster: ['#52a3a1','none'], nightblade: ['#4c6590','hood'], phantom_dagger: ['#80b7cd','wrap'],
  bloodweaver: ['#b85166','pin'], venomlord: ['#478b66','crown'], shadowwalker: ['#73618a','hood'],
  shadow_lord: ['#796284','crown'], one_strike_slayer: ['#c9bb9a','knot'], venom_avatar: ['#659572','hood'],
  illusion_master: ['#b78962','crown'], nightstalker: ['#6476a9','hood'], abyssal_reaper: ['#836b9e','hood']
};
for (const [id,[dye,head]] of Object.entries(thiefVisuals)) {
  const definition=globalThis.CaladorAdvancement?.thiefJobsData?.[id];
  if(definition)aliases.set(definition.name,id);
  jobs[id]={cloth:[.32,.53,.78,1].map(factor=>shade(dye,factor)),hair:jobs.rogue.hair,head,weapon:'knife'};
}
for (const [id, name, dye, head, weapon] of schools) {
  aliases.set(name, id);
  jobs[id] = { cloth: [.32,.53,.78,1].map(factor => shade(dye, factor)), hair:jobs.mage.hair,head,weapon };
}
for (const [id, spec] of Object.entries(knightVisualSpecs)) aliases.set(spec.name, id);

// Full-body game artwork is sampled into a small skinned mesh once. The renderer
// moves the head, casting arm, offhand, cape and feet around their own pivots.
const heroIds=new Set(['adventurer','mage',...schools.map(([id])=>id),...Object.keys(knightVisualSpecs),...Object.keys(thiefVisuals)]);
const heroImages=new Map(), heroFrames=new Map();
// Signature plates carry pictured props (smoke pellet, chalice, mask, spectral
// knives). Other offensive actions use the extended weapon plate.
const thiefSignatureArt=new Set([
  '연막 회피','은신 절개','그림자 처형','독안개 살포','역병 폭발','미끼 분신','혼란의 덫','환영 교란극',
  '급소 절단','흑야의 일섬','공간 비약','천검 난무','혈흔 폭발','진홍의 학살자','만독의 성배','심연의 독무',
  '암영 분신','그림자 교환','암흑의 군도','암영 결계','무영의 종말','비도 멸절','필살: 천리일격',
  '역병의 화신','혈독 대폭발','아포칼립스 톡신','다중 환영군','시선 역전','신기루 대극장',
  '그림자 사냥개','밤의 지배자: 영겁암살','심연의 낫 절단','심연의 종말: 사신강림'
]);
const actorScript=typeof document!=='undefined'?document.currentScript?.src:'';
const heroId=name=>aliases.get(name)||name;
const partName=pose=>pose==='attack'?'attack':['skill','ultimate'].includes(pose)?'skill':'idle';
const clamp01=n=>Math.max(0,Math.min(1,n));
const ramp=(a,b,v)=>smooth((v-a)/(b-a));
const mix=(a,b,f)=>a+(b-a)*f;
function imageUrl(id,part){
  const file=(part==='idle'?'':part+'/')+id+'.webp';
  return actorScript?new URL('heroes/'+file,actorScript).href:'game/art/heroes/'+file;
}
function doLoad(id,part) {
  const key=id+'/'+part;
  let state=heroImages.get(key);
  if(state)return state.promise;
  state={image:null,puppet:null,promise:null};
  heroImages.set(key,state);
  state.promise=new Promise(resolve=>{
    const image=new Image();
    image.onload=async()=>{
      if(part!=='idle')await doLoad(id,'idle');
      try{state.puppet=makePuppet(image,id,part);}
      catch{state.puppet=plainPuppet(image,id,part);}
      state.image=image;resolve(image);
    };
    image.onerror=()=>resolve(null);
    image.src=imageUrl(id,part);
  });
  return state.promise;
}
function loadHero(name,pose='idle'){
  const id=heroId(name);
  if(!heroIds.has(id)||typeof Image==='undefined')return Promise.resolve(null);
  const idle=doLoad(id,'idle'), attack=doLoad(id,'attack'), skill=doLoad(id,'skill');
  return ({idle,attack,skill})[partName(pose)];
}
function heroReady(name,pose='idle'){return !!heroImages.get(heroId(name)+'/'+partName(pose))?.image;}
function heroHeight(id){
  if(id==='adventurer')return 49;
  if(Object.hasOwn(thiefVisuals,id)){
    const level=globalThis.CaladorAdvancement?.thiefJobsData?.[id]?.level||4;
    return level>=150?55:level>=80?53:50;
  }
  const tier=tiers[id];
  if(tier===4 || tier==='hidden'||['archlich','demonContractor','lich','sage','runeMaster'].includes(id))return 56;
  if(tier===3||['archmage','necromancer','elementalMaster','warlock','runeMage'].includes(id))return 53;
  return 50;
}
function plainPuppet(image,id,part){
  const neutral=heroImages.get(id+'/idle')?.image || image;
  const scale=heroHeight(id)/neutral.naturalHeight;
  const h=Math.max(1,Math.round(image.naturalHeight*scale)),w=Math.max(1,Math.round(image.naturalWidth*scale));
  return {image,w,h,foot:Math.round(w/2),anchorY:Math.round((image.naturalHeight-2)*scale),id,part};
}
// Restrict the eyelid to actual dark eye pixels surrounded by skin, and keep
// visors, hair ornaments and skulls intact.
const openFaces=new Set(['adventurer','mage','elementalist','archmage','elementalMaster','sage','spirit','arcanist','runeMage','runeMaster','darkMage','necromancer','warlock','demonContractor','knight','paladin','warlord']);
function blinkTexture(source,w,h,cx,id){
  if(!openFaces.has(id))return null;
  const data=new Uint8ClampedArray(source.buffer,source.byteOffset,source.byteLength);
  const skinAt=i=>i>=0&&i+3<data.length&&data[i+3]>205&&data[i]>110&&data[i+1]>74&&data[i]>data[i+1]+7&&data[i+1]>data[i+2]+5;
  const eyes=[];
  for(let y=Math.round(h*.18);y<h*.44;y++)for(let x=Math.max(2,Math.round(cx-h*.13));x<Math.min(w-2,cx+h*.17);x++){
    const idx=(y*w+x)*4;
    if(data[idx+3]<210||data[idx]+data[idx+1]+data[idx+2]>365)continue;
    const cheek=idx+w*8;
    if(!skinAt(cheek)||!(skinAt(idx+4)||skinAt(idx-4)))continue;
    const score=data[cheek+1]-data[idx+1];
    if(score>48)eyes.push({x,y,i:idx/4,v:source[cheek/4],score});
  }
  eyes.sort((a,b)=>b.score-a.score);
  const best=eyes[0];if(!best)return null;
  const blink=new Uint32Array(source);
  const second=eyes.find(e=>Math.abs(e.x-best.x)>=3&&Math.abs(e.x-best.x)<h*.13&&Math.abs(e.y-best.y)<=2);
  for(const e of [best,second].filter(Boolean)){
    blink[e.i]=e.v;
    const above=e.i-w;
    if(skinAt((e.i+1)*4)&&above>0&&(data[above*4+3]>210)&&data[above*4+1]<85)blink[above]=e.v;
  }
  return blink;
}
function makePuppet(image,id,part,density=1) {
  const puppet=plainPuppet(image,id,part);
  for(const key of ['w','h','foot','anchorY'])puppet[key]*=density;
  puppet.density=density;
  const {w,h}=puppet;
  const temp=art(w,h,c=>{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,0,0,w,h);});
  const rgba=temp.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h);
  const src=new Uint32Array(rgba.data.buffer);
  const alpha=(x,y)=>rgba.data[(y*w+x)*4+3];
  // A low empty margin is common around exported transparent sprites.
  let floor=h-1;
  while(floor>h*.78){
    let occupied=0;for(let x=0;x<w;x++)if(alpha(x,floor)>88)occupied++;
    if(occupied>1)break;floor--;
  }
  const footDensity=new Float64Array(w),bodyDensity=new Float64Array(w);
  for(let y=Math.round(h*.18);y<=floor;y++)for(let x=0;x<w;x++){
    if(alpha(x,y)<126)continue;
    if(y>=floor-h*.10)footDensity[x]+=1;
    if(y<h*.82)bodyDensity[x]+=1;
  }
  function midpoint(counts,fallback){
    const total=counts.reduce((sum,n)=>sum+n,0);if(total<1)return fallback;
    let acc=0;for(let i=0;i<counts.length;i++){acc+=counts[i];if(acc>=total*.5)return i;}
    return fallback;
  }
  const foot=midpoint(footDensity,w/2),mass=midpoint(bodyDensity,foot);
  const core=Math.round(mix(foot,mass,.75));
  Object.assign(puppet,{src,blink:blinkTexture(src,w,h,core,id),floor:floor+1,core,vertices:[],triangles:[]});
  // A regular mesh in source pixels keeps even thin polearms and little hands
  // continuous with their sleeves. Output triangles share exactly the same edge.
  const pitch=4*density,xCount=Math.ceil(w/pitch),yCount=Math.ceil(h/pitch);
  for(let iy=0;iy<=yCount;iy++)for(let ix=0;ix<=xCount;ix++){
    const x=Math.min(w,ix*pitch),y=Math.min(h,iy*pitch);
    puppet.vertices.push(jointWeights(x,y,puppet));
    if(ix<xCount&&iy<yCount){
      const i=iy*(xCount+1)+ix,j=i+xCount+1;
      puppet.triangles.push([i,i+1,j+1],[i,j+1,j]);
    }
  }
  return puppet;
}
function jointWeights(x,y,b){
  const h=b.h,ny=y/h,dx=(x-b.core)/h;
  const upper=1-ramp(.69,.98,ny), crown=1-ramp(.36,.51,ny);
  const face=1-ramp(.11,.235,Math.abs(dx));
  const head=crown*face;
  const grip=ramp(.045,.23,dx)*(1-ramp(.68,.95,ny))*(1-.9*head);
  const off=ramp(.04,.20,-dx)*(1-ramp(.65,.86,ny))*(1-.9*head);
  const cloth=ramp(.12,.34,-dx)*ramp(.23,.50,ny)*(1-ramp(.82,1,ny));
  const leg=ramp(.56,.86,ny), left=1-ramp(-.055,.055,dx);
  return {x,y,upper,head,grip,off,cloth,leg,left};
}
function actionStyle(id,pose,o){
  if(pose!=='attack' && pose!=='skill' && pose!=='ultimate')return pose;
  const supplied=String(o.technique||'').toLowerCase(),label=String(o.actionName||'');
  const school=String(o.school||'').toLowerCase();
  if(Object.hasOwn(thiefVisuals,id)){
    if(/투척|살포|비도|덫|성배/.test(label))return 'knifeThrow';
    if(/장막|결계|교환|연막|은신|분신|집중|회피/.test(label))return 'veil';
    if(/난무|연무|군도|천검/.test(label))return 'flurry';
    if(/폭발|독무|톡신|극장|역전/.test(label))return 'hex';
    if(/낫|학살|종말/.test(label))return 'heavy';
    return 'thrust';
  }
  if(/guard|block|brace|방패|수호|방벽|강철 피부/.test(supplied+' '+label))return 'guard';
  if(/heal|bless|buff|support|회복|축복|기도/.test(supplied+school+label))return 'bless';
  if(/summon|spirit|소환|정령왕|사령 군단/.test(supplied+label))return 'summon';
  if(o.magic || (pose!=='attack' && (id==='mage'||schools.some(s=>s[0]===id)))){
    if(/curse|dark|저주|영혼|어둠|심연|피의/.test(school+label))return 'hex';
    if(/beam|rune|룬|광선|번개/.test(supplied+school+label))return 'beam';
    return pose==='ultimate'?'summon':'cast';
  }
  if(/thrust|lance|dash|찌르|돌격|용창/.test(supplied+label)||id==='dragon'||id==='dragonLord')return 'thrust';
  if(/flurry|combo|연격|분신|난무/.test(supplied+label)||id==='shadow'||id==='phantom')return 'flurry';
  if(/heavy|slam|smash|분쇄|파쇄|강타|천상|일격/.test(supplied+label)||['warlord','juggernaut','bastion','death'].includes(id))return 'heavy';
  return 'slash';
}
function puppetPose(style,t,ambient,keyPose,reduced){
  const wave=Math.sin(ambient*tau), delayed=Math.sin(ambient*tau-1.12);
  const k={bodyX:0,bodyY:0,headX:0,headY:0,armX:0,armY:0,angle:0,offX:0,offY:0,capeX:0,capeY:0,step:0,lift:0,
    tilt:0,headTilt:0,stance:0};
  if(style==='idle'){
    if(reduced)return k;
    k.bodyY=-.8*wave;k.headY=-.55*delayed;k.headTilt=.014*delayed;
    k.armY=-.55*wave;k.offY=.48*delayed;k.angle=.03*delayed;
    k.capeX=.9*delayed;k.capeY=.54*wave;
    return k;
  }
  if(style==='walk'||style==='run'){
    if(reduced)return k;
    const stride=Math.sin(t*tau),up=Math.cos(t*tau);
    k.step=3.8*stride;k.lift=2.25*up;k.bodyX=.7*stride;
    k.bodyY=-1.3*Math.abs(stride);k.headX=-.7*stride;k.headY=.74*Math.sin(t*tau*2);
    k.angle=-.16*stride;k.armX=-2.6*stride;k.armY=-.8*up;
    k.offX=1.7*stride;k.capeX=1.9*Math.sin(t*tau-.85);k.tilt=.036*stride;
    return k;
  }
  const wind=curve(t,[[0,0],[.23,1],[.35,.83],[.52,0],[1,0]]);
  const strike=curve(t,[[0,0],[.29,0],[.55,1],[.69,.86],[.84,.32],[1,0]]);
  const follow=curve(t,[[0,0],[.44,0],[.72,1],[.89,.46],[1,0]]);
  let power=keyPose?.38:1;
  const heavy=style==='heavy', thrust=style==='thrust';
  if(style==='hurt'){
    const recoil=curve(t,[[0,0],[.18,1],[.44,.69],[.78,.12],[1,0]]);
    k.bodyX=-3.1*recoil;k.bodyY=1.7*recoil;k.tilt=-.075*recoil;
    k.headX=-1.7*recoil;k.headTilt=-.06*recoil;k.armY=-1.4*recoil;k.angle=-.22*recoil;
    k.offY=-2.1*recoil;k.capeX=1.8*recoil;
  }else if(style==='revive'){
    const rise=1-ramp(.03,.79,t);
    k.bodyY=5.2*rise-1.2*Math.sin(t*Math.PI);k.headY=2.8*rise;k.headTilt=-.07*rise;
    k.armY=4.4*rise-2.5*strike;k.offY=4.2*rise-3*strike;
    k.capeX=2.8*follow;k.capeY=-1.2*strike;k.tilt=-.07*rise;k.stance=1.6*rise;
  }else if(style==='knifeThrow'){
    k.bodyX=-2.4*wind+3.8*strike;k.bodyY=1.7*wind-1.4*strike;
    k.headX=-wind+1.1*strike;k.armX=power*(-5.2*wind+8.3*strike);
    k.armY=power*(-4.5*wind-1.7*strike);k.angle=power*(-.56*wind+.50*strike);
    k.offX=2*wind-3*strike;k.capeX=2*wind-3.1*follow;k.stance=1.8*strike;
    k.tilt=-.07*wind+.105*strike;
  }else if(style==='veil'){
    k.bodyY=1.7*wind+2.4*strike;k.headY=.8*wind+1.2*strike;
    k.armY=-3*strike;k.armX=-2.8*strike;k.offX=2.1*strike;k.offY=-3.2*strike;
    k.capeX=2.3*follow;k.capeY=-1.6*strike;k.headTilt=-.045*strike;k.stance=1.2*strike;
  }else if(style==='guard'){
    k.bodyX=-1.8*wind-.7*strike;k.bodyY=2.9*(wind+strike);k.headY=wind;
    k.offY=-4*wind-4*strike;k.offX=3.5*strike;k.armX=-2.1*wind;
    k.angle=-.16*wind;k.capeX=-1.4*follow;k.stance=.9*strike;
  }else if(['cast','summon','bless','hex','beam'].includes(style)){
    const raise=curve(t,[[0,0],[.25,.70],[.49,1],[.71,.75],[1,0]]);
    const ritual=style==='bless'||style==='summon';
    k.bodyX=-1.35*wind+1.9*strike;k.bodyY=-1.7*raise+.5*follow;
    k.headY=-.9*raise+.7*follow;k.headTilt=.035*wind;
    k.armX=power*(-2*wind+(style==='beam'?7:3)*strike);
    k.armY=power*((ritual?-8:-5.6)*raise+(style==='hex'?2:0)*follow);
    k.angle=power*(-.27*wind+(style==='beam'?.49:.21)*strike);
    k.offY=(ritual?-5.5:-2.5)*raise;k.offX=-2*wind-1.1*strike;
    k.capeX=-3*follow;k.capeY=-1.4*raise;k.tilt=.06*strike;
  }else{
    const burst=style==='flurry'?Math.sin(t*tau*2)*strike:0;
    k.bodyX=(heavy?-2.7:-2)*wind+(thrust?4.1:2.8)*strike;
    k.bodyY=(heavy?2.4:1.6)*wind+1.4*strike;
    k.headX=-1.05*wind+1.2*strike;k.headY=-.65*wind+.6*follow;
    k.armX=power*(-2.7*wind+(thrust?8:4.8)*strike+1.8*burst);
    k.armY=power*((heavy?-6.5:-3.3)*wind+(heavy?3.9:1.4)*strike);
    k.angle=power*((heavy?-.49:-.37)*wind+(thrust?.20:.59)*strike+.22*burst);
    k.offX=1.5*wind-1.6*strike;k.offY=-2.1*wind+.9*follow;
    k.capeX=2.1*wind-3.3*follow;k.stance=(thrust?2.4:1.2)*strike;
    k.tilt=-.055*wind+.075*strike;
  }
  return k;
}
function vertexPoint(v,b,k,yaw){
  const {x,y,upper,head,grip,off,cloth,leg,left}=v;
  const h=b.h,dx=x-b.core,dy=y-h*.60;
  const lean=-k.tilt*(y-h*.85), armDX=x-(b.core+h*.15),armDY=y-h*.48;
  const cos=Math.cos(k.angle)-1,sin=Math.sin(k.angle);
  const legSign=left*2-1;
  let px=x+upper*(k.bodyX+lean)+head*(k.headX-k.headTilt*(y-h*.36));
  let py=y+upper*(k.bodyY+.20*k.tilt*dx)+head*(k.headY+k.headTilt*dx);
  px+=grip*(k.armX+cos*armDX-sin*armDY)+off*k.offX+cloth*k.capeX;
  py+=grip*(k.armY+sin*armDX+cos*armDY)+off*k.offY+cloth*k.capeY;
  px+=leg*legSign*(k.step+k.stance);py-=leg*(left*Math.max(0,k.lift)+(1-left)*Math.max(0,-k.lift));
  px+=yaw*(dx*.18+head*.7+grip*1.7-off*1.1);
  return [px,py];
}
function fillTriangle(dest,dw,dh,src,sw,sh,a,b,c,u,v,w){
  const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(Math.abs(det)<.01)return;
  const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))), x1=Math.min(dw,Math.ceil(Math.max(a[0],b[0],c[0])));
  const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))), y1=Math.min(dh,Math.ceil(Math.max(a[1],b[1],c[1])));
  const inv=1/det;
  const dU=(c[1]-a[1])*inv, dV=(a[1]-b[1])*inv;
  for(let y=y0;y<y1;y++){
    const ry=y+.5-a[1],rx=x0+.5-a[0];
    let bu=(rx*(c[1]-a[1])-ry*(c[0]-a[0]))*inv;
    let bv=((b[0]-a[0])*ry-(b[1]-a[1])*rx)*inv;
    let i=y*dw+x0;
    for(let x=x0;x<x1;x++,i++,bu+=dU,bv+=dV){
      if(bu<-.0001||bv<-.0001||bu+bv>1.0001)continue;
      const sx=Math.floor(u.x+bu*(v.x-u.x)+bv*(w.x-u.x)),sy=Math.floor(u.y+bu*(v.y-u.y)+bv*(w.y-u.y));
      if(sx>=0&&sx<sw&&sy>=0&&sy<sh){
        const color=src[sy*sw+sx];
        if(color>>>24)dest[i]=color;
      }
    }
  }
}
function puppetFrame(b,style,frame,ambientFrame,blink,yaw,reduced){
  const slot=[b.id,b.part,b.density||1,style,frame,style==='idle'?ambientFrame:0,+blink,yaw,+reduced].join('/');
  if(heroFrames.has(slot))return heroFrames.get(slot);
  const k=puppetPose(style,frame/poseSteps,ambientFrame/poseSteps,b.part!=='idle',reduced);
  const density=b.density||1;
  if(density>1){
    for(const key of ['bodyX','bodyY','headX','headY','armX','armY','offX','offY','capeX','capeY','step','lift','stance'])k[key]*=density;
  }
  const pad=14*density,dw=b.w+pad*2,dh=b.h+pad*2;
  const picture=art(dw,dh,c=>{
    if(!b.src){
      // Local file viewers can restrict canvas readback. Keep the artwork and
      // articulated bands available using drawImage, which needs no readback.
      for(let y=0;y<b.h;y+=2){
        const v=jointWeights(b.w*.5,y,{...b,core:b.w*.5}),p=vertexPoint(v,{...b,core:b.w*.5},k,yaw);
        const next=Math.min(2,b.h-y);
        c.drawImage(b.image,0,y/b.h*b.image.height,b.image.width,next/b.h*b.image.height,
          Math.round(pad+p[0]-b.w*.5),Math.round(pad+p[1]),b.w,next+1);
      }
      return;
    }
    const img=c.createImageData(dw,dh),dest=new Uint32Array(img.data.buffer);
    const verts=b.vertices.map(v=>{const p=vertexPoint(v,b,k,yaw);return [p[0]+pad,p[1]+pad];});
    const src=blink&&b.blink?b.blink:b.src;
    for(const [i,j,l] of b.triangles)fillTriangle(dest,dw,dh,src,b.w,b.h,verts[i],verts[j],verts[l],b.vertices[i],b.vertices[j],b.vertices[l]);
    c.putImageData(img,0,0);
  });
  const result={picture,x:-b.foot-pad,y:-b.anchorY-pad};
  if(heroFrames.size>=220)heroFrames.delete(heroFrames.keys().next().value);
  heroFrames.set(slot,result);
  return result;
}
const ditherMasks=new Map();
function wipeMask(n){
  if(!ditherMasks.has(n)){
    const ranks=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    ditherMasks.set(n,art(4,4,c=>ranks.forEach((rank,i)=>{if(rank<n)box(c,'#fff',i%4,Math.floor(i/4),1,1);})));
  }
  return ditherMasks.get(n);
}
function drawFrames(c,a,b,amount) {
  const n=Math.max(0,Math.min(16,Math.round(amount*16)));
  if(!b||n===0){c.drawImage(a.picture,a.x,a.y);return;}
  if(n===16){c.drawImage(b.picture,b.x,b.y);return;}
  // A two-frame ordered dissolve preserves hard pixel edges and produces a
  // clean in-between even when one action extends far beyond its idle pose.
  const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);
  const w=Math.max(a.x+a.picture.width,b.x+b.picture.width)-x;
  const h=Math.max(a.y+a.picture.height,b.y+b.picture.height)-y;
  for(const [frame,op] of [[a,'destination-out'],[b,'destination-in']]){
    const layer=art(w,h,g=>{
      g.drawImage(frame.picture,frame.x-x,frame.y-y);
      g.globalCompositeOperation=op;g.fillStyle=g.createPattern(wipeMask(n),'repeat');g.fillRect(0,0,w,h);
    });
    c.drawImage(layer,x,y);
  }
}
function dragonDetails(c,form,h,frame,front){
  const beat=Math.sin(frame/poseSteps*tau),y=-Math.round(h*.55);
  if(form==='blessed'){
    if(front)return;
    for(let i=0;i<20;i++){const a=i*Math.PI/19;box(c,i%3?'#b2a05c':'#fff5b4',Math.cos(a)*17,-h+5-Math.sin(a)*6,1,1);}
  }else if(form==='drake'){
    if(!front)for(const sign of [-1,1]){
      const dx=Math.round((sign<0?2:1)*beat);
      poly(c,'#573541',[[0,y+4],[sign*7,y-5],[sign*(16+dx),y-11],[sign*(23+dx),y-16],[sign*21,y-7],[sign*22,y+5],[sign*15,y+1],[sign*10,y+7]]);
      poly(c,'#9b5354',[[sign*5,y],[sign*(17+dx),y-10],[sign*20,y-12],[sign*17,y-3],[sign*19,y+2],[sign*14,y-1],[sign*9,y+4]]);
      line(c,'#d49b69',sign*5,y,sign*(19+dx),y-12);line(c,'#793f44',sign*15,y-7,sign*14,y-1);
    }
    else for(const sign of [-1,1])for(let i=0;i<3;i++)diamond(c,i%2?'#9c694e':'#dbaf74',sign*(6+i*2),y+i,1);
  }
}
function resolutionPuppet(state,density){
  if(!state?.puppet)return null;
  if(density===1||!state.puppet.src)return state.puppet;
  if(!state.high){
    try{state.high=makePuppet(state.image,state.puppet.id,state.puppet.part,2);}
    catch{return state.puppet;}
  }
  return state.high;
}
function drawIllustrated(c,id,dir,pose,frame,ambientFrame,clock,o) {
  if(!heroIds.has(id))return false;
  if(!heroImages.has(id+'/idle'))loadHero(id);
  const transform=c.getTransform?.();
  const pixelScale=transform?Math.hypot(transform.a,transform.b):o.scale||1;
  const density=pixelScale>=1.45?2:1;
  const base=resolutionPuppet(heroImages.get(id+'/idle'),density);
  if(!base)return false;
  const d=base.density||1,height=base.h/d;
  const vis=o.visible||o.layers;
  if(vis && Object.values(vis).includes(false))return false;
  const style=actionStyle(id,pose,o),reduced=!!o.reducedMotion;
  const yaw=[-.62,-.16,.72,.23,-.9,.22,.72,0][dir] || 0;
  const mirror=dir>0&&dir<4;
  const blink=!reduced && pose==='idle' && Number.isFinite(clock) && clock%3870>3710;
  let part=partName(pose);
  // Keep the illustrated contact consistent in combat and the journal. A dagger
  // thrust uses the extended weapon plate; the smoke pellet uses the free hand.
  if(Object.hasOwn(thiefVisuals,id)&&part!=='idle'&&o.actionName){
    part=thiefSignatureArt.has(o.actionName)?'skill':'attack';
  }
  const t=frame/poseSteps;
  const reaction=pose==='attack'||pose==='skill'||pose==='ultimate';
  const hot=reaction?resolutionPuppet(heroImages.get(id+'/'+part),d):null;
  const transfer=hot?ramp(.32,.47,t)*(1-ramp(.73,.87,t)):0;
  const baseFrame=transfer<1?puppetFrame(base,style,frame,ambientFrame,blink,yaw,reduced):null;
  const hitFrame=transfer>0?puppetFrame(hot,style,frame,ambientFrame,false,yaw,reduced):null;
  c.save();if(mirror)c.scale(-1,1);
  if(id==='lich'||id==='archlich'){
    for(let i=0;i<15;i++){const a=i*tau/15;box(c,i%3?'#677fa2':'#d7dcb8',Math.cos(a)*14,Math.sin(a)*3,2,1);}
    c.translate(0,-3-(reduced?0:Math.round(Math.sin(ambientFrame/poseSteps*tau))));
  }
  if(o.form)dragonDetails(c,o.form,height,ambientFrame,false);
  if(id==='phantom')c.globalAlpha*=.94;
  c.save();c.scale(1/d,1/d);
  if(transfer===1)c.drawImage(hitFrame.picture,hitFrame.x,hitFrame.y);
  else drawFrames(c,baseFrame,hitFrame,transfer);
  c.restore();
  if(o.form)dragonDetails(c,o.form,height,ambientFrame,true);
  if(id==='dullahan' && (o.phase||1)>=2){
    const y=-Math.round(height*.82),w=Math.round(Math.sin(ambientFrame/poseSteps*tau));
    poly(c,'#796eb0',[[-3,y+5],[-3,y+1],[-1,y-1+w],[0,y+1],[2,y-3],[3,y+4]]);
    line(c,'#ccd9ff',0,y+3,1,y+w);
    if(o.phase>=3){box(c,'#d4e5ef',4,y-2+w,1,1);box(c,'#aaa4e4',6,y-4-w,1,1);}
  }
  c.restore();
  if(id==='spirit' && o.spiritGrade!==0)spiritSprite(c,ambientFrame,o.spiritGrade||1,o.spiritId);
  return true;
}
const armored = new KnightSprite();
const figures = new Map();
function rearHead(ctx,frame,dir) {
  if(dir>4)ctx.scale(-1,1);
  const y=-15-Math.round(Math.sin(frame/poseSteps*tau)*1.8);
  ctx.translate(Math.round(Math.sin(frame/poseSteps*tau-.7)),0);
  for (const [dx,dy] of [[-7,-1],[3,0],[8,3]]) {
    poly(ctx, '#6189ad', [[dx,y],[dx-2,y+5],[dx+1,y+8],[dx+3,y+1]]);
    box(ctx, '#c6faf3', dx,y+2,1,3);
  }
  poly(ctx, '#222339', [[-8,y-10],[-4,y-13],[5,y-12],[8,y-8],[7,y+2],[1,y+5],[-6,y+2]]);
  poly(ctx, '#7a8599', [[-7,y-9],[-3,y-11],[4,y-10],[6,y-7],[6,y],[1,y+3],[-5,y+1]]);
  box(ctx, '#363b51', -6,y-5,12,4); box(ctx, '#c5f7ec', -5,y-4,3,1); box(ctx,'#c5f7ec',2,y-4,3,1);
  line(ctx,'#d6b379',-6,y-8,4,y-9); line(ctx,'#d6b379',0,y-7,0,y+1);
}
function spiritSprite(ctx,frame,grade,element) {
  const x=17+Math.round(Math.sin(frame/poseSteps*tau)), y=-26-Math.round(2*Math.cos(frame/poseSteps*tau));
  const tint={fire:'#fbb983',water:'#86dbe8',wind:'#b6e8b1',earth:'#d2b587',light:'#ffe6a1',dark:'#bc9be1'}[element] || '#91dec7';
  poly(ctx,'#40695f',[[x-7,y],[x-8,y-5],[x-3,y-2],[x+3,y-2],[x+8,y-5],[x+6,y+1],[x+2,y+5],[x-2,y+5]]);
  oval(ctx,tint,x,y,4,3); box(ctx,'#eaffd6',x-2,y-2,4,1); box(ctx,'#204846',x-2,y,1,1); box(ctx,'#204846',x+1,y,1,1);
  if(grade >= 3) sparkle(ctx,x+7,y-6,'#ecffd8');
}
function drawActor(ctx,name,x,y,options={}) {
  const id=aliases.get(name) || name || 'adventurer';
  const facing=options.facing;
  const dirs={left:1,right:7,front:0,back:4,north:4,south:0,east:6,west:2};
  const dir=Number.isInteger(facing)?((facing%8)+8)%8:(dirs[facing]??7);
  const scale=Math.max(1,Math.min(5,Math.round(options.scale || 1)));
  const pose=options.pose || 'idle';
  const clock=Number.isFinite(options.timeMs)?Math.max(0,options.timeMs):null;
  const reduced=!!options.reducedMotion;
  const ambient=reduced?0:clock!==null?(clock%2680)/2680:Math.max(0,options.frame || 0)%1;
  let t=pose==='idle'?ambient:pose==='walk' && !Number.isFinite(options.frame)
    ?(reduced?0:(clock || 0)%620/620):Math.max(0,Math.min(1,options.frame || 0));
  if(reduced && pose==='walk') t=0;
  if(reduced && pose!=='idle' && pose!=='walk') t=t>.15 && t<.83?.52:0;
  const frame=Math.round(t*poseSteps), ambientFrame=Math.round(ambient*poseSteps);
  const phase=options.phase || 1;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
  if(options.shadow!==false) {
    const width=options.rearHead?9:Object.hasOwn(knightVisualSpecs,id)?13:id==='slime'?10:11;
    oval(ctx,'rgba(15,27,38,.35)',0,0,width,2);
    oval(ctx,'rgba(17,24,32,.2)',0,0,width-4,1);
  }
  if(options.rearHead) {
    rearHead(ctx,ambientFrame,dir);
  } else if(drawIllustrated(ctx,id,dir,pose,frame,ambientFrame,clock,options)){
    // Painted artwork and every active class overlay are already composited.
  } else if(Object.hasOwn(knightVisualSpecs,id)) {
    const spec=knightVisualSpecs[id];
    const abilityMotion=options.actionName && spec.motionSet[options.actionName]?.pose;
    const motion=abilityMotion || pixelKnightSprites[id].motions[pose]?.pose || pose;
    const img=armored.get(id,spec,dir,motion,frame,options.form || '',phase,options.visible||options.layers||{});
    if(id==='phantom')ctx.globalAlpha*=.86;
    ctx.drawImage(img,-PIXEL_KNIGHT_GEOMETRY.footX,-PIXEL_KNIGHT_GEOMETRY.footY);
    if(['hell','blood','death','dullahan'].includes(id) && pose!=='idle' && !reduced) {
      for(let i=0;i<3;i++)sparkle(ctx,(i%2?1:-1)*(11+i),-9-((frame+i*7)%22),pixelKnightSprites[id].palette.glow);
    }
  } else {
    const monster=['wolf','boar','slime'].includes(id);
    const kind=monster || Object.hasOwn(jobs,id)?id:'adventurer';
    const magic=options.magic ?? (kind==='mage' || schools.some(([key])=>key===kind));
    const motion=pose==='attack'?'sweep':pose==='skill' || pose==='ultimate'?(magic?'cast':'overhead'):pose;
    const blink=pose==='idle' && !reduced && clock!==null && clock%3870>3710;
    const step=monster && pose!=='idle'?Math.min(3,Math.floor(t*4)):0;
    const key=monster?[kind,dir,step].join('/'):[kind,dir,motion,frame,+blink].join('/');
    if(!figures.has(key)) {
      if(figures.size>=420)figures.delete(figures.keys().next().value);
      figures.set(key,art(76,76,c=>{
        c.translate(19,24);
        if(monster)creature(c,kind,dir,step,false);
        else person(c,kind,dir,samplePose(motion,frame,phase),blink);
      }));
    }
    if(id==='archlich' || id==='lich') {
      for(let i=0;i<14;i++){const a=i*Math.PI/7;box(ctx,i%3?'#66769d':'#ebe0bc',Math.cos(a)*14,Math.sin(a)*4-1,2,1);}
      ctx.translate(0,-4-Math.round(Math.sin(ambient*tau)));
    }
    ctx.drawImage(figures.get(key),-38,-61);
    if(id==='spirit' && options.spiritGrade!==0)spiritSprite(ctx,ambientFrame,options.spiritGrade||1,options.spiritId);
  }
  ctx.restore();
}
window.CaladorActors = Object.freeze({draw:drawActor,load:loadHero,ready:heroReady});
})();
