'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {inflateSync}=require('node:zlib');
global.window=globalThis;
require('../game/advancement.js');
require('../game/art/bestiary/bestiary.js');
const {WorldRegionDB:regions,ZoneEncounterDB:zones}=require('../game/world/world.json');
const art=path.join(__dirname,'../game/art');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function webpFiles(folder,ids) {
  const dir=path.join(art,folder);
  const expected=[...new Set(ids)].sort();
  const actual=fs.readdirSync(dir).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5)).sort();
  assert.deepEqual(actual,expected);
  const unique=new Set();
  for(const id of expected) {
    const bytes=fs.readFileSync(path.join(dir,id+'.webp'));
    assert.equal(bytes.toString('ascii',0,4),'RIFF',id);
    assert.equal(bytes.toString('ascii',8,12),'WEBP',id);
    assert.equal(bytes.readUInt32LE(4)+8,bytes.length,id);
    assert.ok(bytes.length>256,id);
    unique.add(digest(bytes));
  }
  assert.equal(unique.size,expected.length,'every illustration has distinct content');
}
test('eight regions, continent map and all 36 named zone backgrounds resolve',()=>{
  assert.equal(regions.length,8);assert.equal(zones.length,36);
  webpFiles('regions',['continent',...regions.map(r=>r.id)]);
  webpFiles('zones',zones.map(z=>z.id));
});
test('49 careers each have a portrait and three distinct, loadable full-body pose assets',()=>{
  const {RANKS,mageJobsData,thiefJobsData}=CaladorAdvancement;
  const jobs=['adventurer',...Object.keys(RANKS).filter(key=>key!=='cadet'),
    ...Object.keys(mageJobsData).filter(key=>key!=='apprentice'),...Object.keys(thiefJobsData)];
  assert.equal(new Set(jobs).size,49);
  webpFiles('portraits',jobs);
  for(const folder of ['heroes','heroes/attack','heroes/skill'])webpFiles(folder,jobs);
  for(const id of jobs){
    const poses=['heroes','heroes/attack','heroes/skill'].map(folder=>digest(fs.readFileSync(path.join(art,folder,id+'.webp'))));
    assert.equal(new Set(poses).size,3,id);
  }
});
test('every quest site has its own resident sprite sheet',()=>{
  webpFiles('npcs',[...Object.keys(CaladorAdvancement.SITES),'stations']);
  webpFiles('hubs',['guild','darkSanctum']);
});
test('all 40 field boss identities, including each member of linked encounters, have individual illustrations',()=>{
  const ids=zones.flatMap(z=>z.fieldBoss.members.map(enemy=>enemy.id));
  assert.equal(new Set(ids).size,40);
  webpFiles('bosses',ids);
});
// Our atlas contract is 8-bit indexed PNG with one transparent palette entry.
// Decode the real PNG scanlines to catch a missing alpha palette or an empty crop.
function readAtlas(filename) {
  const bytes=fs.readFileSync(filename);
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const blocks=[];
  let width,height,alpha,palette;
  for(let pos=8;pos<bytes.length;) {
    const length=bytes.readUInt32BE(pos),tag=bytes.toString('ascii',pos+4,pos+8);
    const data=bytes.subarray(pos+8,pos+8+length);
    if(tag==='IHDR') {
      width=data.readUInt32BE(0);height=data.readUInt32BE(4);
      assert.deepEqual([width,height,data[8],data[9],data[12]],[512,512,8,3,0]);
    } else if(tag==='PLTE') palette=data;
    else if(tag==='tRNS') alpha=data;
    else if(tag==='IDAT') blocks.push(data);
    pos+=length+12;
  }
  assert.ok(alpha?.includes(0),'transparent palette entry');
  const scan=inflateSync(Buffer.concat(blocks)),pixels=Buffer.alloc(width*height);
  assert.equal(scan.length,(width+1)*height);
  for(let y=0;y<height;y++) {
    const row=y*(width+1),filter=scan[row];
    assert.ok(filter<=4);
    for(let x=0;x<width;x++) {
      const i=y*width+x, left=x?pixels[i-1]:0,above=y?pixels[i-width]:0,diag=x&&y?pixels[i-width-1]:0;
      const p=left+above-diag, dl=Math.abs(p-left),du=Math.abs(p-above),dd=Math.abs(p-diag);
      const paeth=dl<=du && dl<=dd?left:du<=dd?above:diag;
      pixels[i]=scan[row+1+x]+[0,left,above,(left+above)>>1,paeth][filter];
    }
  }
  assert.equal(alpha[pixels[0]],0,'page corner is clear');
  return {width,height,alpha,pixels,palette};
}
test('137 normal and 36 elite monsters have distinct, populated, alpha-correct atlas rectangles',()=>{
  const normal=zones.flatMap(z=>z.normalMonsters),elite=zones.flatMap(z=>z.eliteMonsters);
  assert.deepEqual([normal.length,elite.length],[137,36]);
  const ids=[...normal,...elite].map(m=>m.id).sort(), frames=CaladorBestiary.frames;
  assert.deepEqual(Object.keys(frames).sort(),ids);
  const numbers=[...new Set(Object.values(frames).map(f=>f[0]))].sort((a,b)=>a-b);
  assert.equal(numbers.length,11);
  const pages=new Map(numbers.map(num=>[num,readAtlas(path.join(art,'bestiary','troops-'+String(num).padStart(2,'0')+'.png'))]));
  const unique=new Set();
  for(const id of ids) {
    const [page,x,y,w,h]=frames[id],src=pages.get(page);
    assert.ok(CaladorBestiary.has(id) && w>=25 && h>=25 && x>=0 && y>=0 && x+w<=src.width && y+h<=src.height,id);
    const rgba=Buffer.alloc(w*h*4),colors=new Set();let coverage=0;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
      const index=src.pixels[(y+j)*src.width+x+i], dest=(j*w+i)*4;
      if((src.alpha[index] ?? 255)===0) continue;
      src.palette.copy(rgba,dest,index*3,index*3+3);rgba[dest+3]=255;
      colors.add(index);coverage++;
    }
    assert.ok(colors.size>8 && coverage>700 && coverage<w*h,id);
    unique.add(digest(rgba));
  }
  assert.equal(unique.size,173);
});
