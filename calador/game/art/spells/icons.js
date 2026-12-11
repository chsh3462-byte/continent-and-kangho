/* Class scripts are intentionally file:// compatible, including the offline build. */
(function (global) {
  'use strict';
  const atlasRoot=new URL('.',document.currentScript.src);
  const cellSize=96;
  function get(id) {
    const spell=global.CaladorSpells.get(id);
    if(!spell) return null;
    const column=Number(spell.id.slice(-2))-1, row=spell.tier-1;
    return {url:new URL(spell.category.toLowerCase()+'.webp',atlasRoot).href,
      x:column*cellSize,y:row*cellSize,size:cellSize,row,column};
  }
  function icon(id,size=40) {
    const tile=get(id);
    if(!tile) return null;
    const frame=document.createElement('span');
    frame.className='calador-spell-icon';
    frame.dataset.spellIcon=id;
    frame.setAttribute('aria-hidden','true');
    frame.style.width=frame.style.height=size+'px';
    frame.style.backgroundImage='url("'+tile.url+'")';
    frame.style.backgroundSize=size*10+'px '+size*5+'px';
    frame.style.backgroundPosition=-tile.column*size+'px '+(-tile.row*size)+'px';
    return frame;
  }
  global.CaladorSpellIcons=Object.freeze({get,icon});
})(globalThis);

