(() => {
  'use strict';
  const db = globalThis.CaladorSpells;
  const memory = new WeakMap();
  const pageSize = 9;
  function el(tag,className,text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label,onClick,className) {
    const node = el('button',className,label);
    node.type = 'button';
    node.addEventListener('click',onClick);
    return node;
  }
  function filter(label,options,value,onChange) {
    const select = el('select','gr-select');
    select.setAttribute('aria-label',label);
    for (const [id,name] of options) {
      const option = el('option','',name);
      option.value = id;
      select.append(option);
    }
    select.value = value;
    select.addEventListener('change',() => onChange(select.value));
    const field=el('label','gr-filter');field.append(el('span','',label),select);return field;
  }
  function mount(container,profile,onChange,options = {}) {
    const previous = memory.get(container);
    const state = previous?.profile === profile ? previous : {
      profile, q:'', school:'', tier:'', owned:'', page:0, slot:0, message:'',
    };
    memory.set(container,state);
    const root = el('section','grimoire');
    const slots = el('div','gr-slots');
    const cover=el('div','gr-cover'),bookMark=el('div','gr-bookmark'),preparation=el('div','gr-preparation');
    const coverTitle=el('h3','gr-cover-title','주문 편성'),capacity=el('span','gr-capacity');
    const symbol=el('img','gr-cover-art');symbol.src='game/art/ui/book.webp';symbol.alt='';symbol.decoding='async';
    bookMark.append(symbol);preparation.append(coverTitle,capacity,slots);cover.append(bookMark,preparation);
    const filters = el('div','gr-filters');
    const summary = el('div','gr-summary');summary.setAttribute('aria-live','polite');
    const status = el('p','gr-message');
    status.setAttribute('role','status');
    const list = el('div','gr-list');
    const pages = el('nav','gr-pages');
    pages.setAttribute('aria-label','마도서 목록 페이지');
    const search = el('input','gr-search');
    search.type = 'search';
    search.placeholder = '주문 이름이나 효과 검색';
    search.setAttribute('aria-label','주문 이름이나 효과 검색');
    search.value = state.q;
    const setFilter = (key,value) => {
      state[key] = value;
      state.page = 0;
      draw();
    };
    search.addEventListener('input',() => setFilter('q',search.value));
    const searchField=el('label','gr-filter gr-search-field');searchField.append(el('span','','주문 검색'),search);
    filters.append(searchField,
      filter('마법 계열',[['','모든 계열'],...Object.entries(db.categories)],state.school,value => setFilter('school',value)),
      filter('마도서 티어',[['','모든 티어'],...db.tiers.slice(1).map((name,i) => [String(i+1),(i+1)+'티어 · '+name])],state.tier,value => setFilter('tier',value)),
      filter('습득 상태',[['','전체 마도서'],['learned','습득한 마법'],['study','지금 습득 가능'],['equipped','편성한 마법']],state.owned,value => setFilter('owned',value))
    );
    root.append(cover,filters,summary,list,pages,status);
    const scrollPanel=container.closest('dialog')||container;
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    function pageTo(page){
      if(page===state.page)return;
      const forward=page>state.page;state.page=page;draw();
      if(!reduced?.matches)list.animate?.([
        {opacity:.68,transform:'perspective(900px) rotateY('+(forward?-3:3)+'deg) translateX('+(forward?4:-4)+'px)'},
        {opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
    }
    pages.addEventListener('keydown',e=>{
      if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
      const b=pages.querySelector('[data-gr-focus="'+(e.key==='ArrowRight'?'next':'prev')+'"]');
      if(b&&!b.disabled){e.preventDefault();b.click();}
    });
    container.replaceChildren(root);
    function changed(message) {
      state.message = message;
      draw();
      if (typeof onChange === 'function') onChange(profile);
    }
    function drawSlots(limits) {
      slots.replaceChildren();
      for (let i = 0; i < limits.maxSlots; i++) {
        const id = profile.equippedSpells?.[i];
        const name = db.get(id)?.name;
        const slot = el('div','gr-slot' + (state.slot === i ? ' is-current' : ''));
        const prefix = i >= limits.normalSlots ? '정령 ' + (i - limits.normalSlots + 1) : '슬롯 ' + (i + 1);
        const choice = button(prefix + ' · ' + (name || '빈 슬롯'),() => {
          state.slot = i;
          state.message = '';
          draw();
        },'gr-slot-choice');
        choice.dataset.grFocus='slot-'+i;
        choice.setAttribute('aria-pressed',String(state.slot === i));
        if(name && globalThis.CaladorSpellIcons) choice.prepend(CaladorSpellIcons.icon(id,22));
        slot.append(choice);
        if (name) {
          const remove = button('해제',() => {
            if (db.unequip(profile,i)) {
              state.slot = i;
              changed(name + ' 등록을 해제했습니다.');
            }
          },'gr-remove');
          remove.dataset.grFocus='remove-'+i;
          remove.setAttribute('aria-label',prefix + '의 ' + name + ' 해제');
          remove.disabled = !!profile.isCombatLocked;
          slot.append(remove);
        }
        slots.append(slot);
      }
    }
    function draw() {
      const key=root.contains(document.activeElement)?document.activeElement.dataset.grFocus:null;
      const scroll=scrollPanel.scrollTop,bodyScroll=container.scrollTop;
      const limits = db.limits(profile);
      state.slot = Math.max(0,Math.min(Math.max(0,limits.maxSlots-1),state.slot));
      drawSlots(limits);
      const known = new Set(profile.learnedSpells || []);
      const equipped = new Set(profile.equippedSpells || []);
      capacity.textContent=limits.maxSlots?'편성 '+equipped.size+' / '+limits.maxSlots+'칸':'마법사로 전직하면 주문 슬롯이 열립니다.';
      const query = state.q.trim().toLocaleLowerCase('ko');
      const entries = db.all.filter(s => {
        if (state.school && s.category !== state.school) return false;
        if (state.tier && s.tier !== Number(state.tier)) return false;
        if (state.owned === 'learned' && !known.has(s.id)) return false;
        if (state.owned === 'study' && (known.has(s.id) || db.learnReason(profile,s))) return false;
        if (state.owned === 'equipped' && !equipped.has(s.id)) return false;
        return !query || [s.name,db.categories[s.category],s.description,s.target].some(v => v.toLocaleLowerCase('ko').includes(query));
      });
      if (!state.school) entries.sort((a,b) => a.reqLevel-b.reqLevel || a.tier-b.tier);
      const totalPages = Math.max(1,Math.ceil(entries.length/pageSize));
      state.page = Math.max(0,Math.min(totalPages-1,state.page));
      summary.textContent = '마도서 ' + entries.length + '종 · 습득 ' + known.size + '종'
        + (profile.isCombatLocked ? ' · 전투 중 편성 잠금' : '');
      list.replaceChildren();
      for (const spell of entries.slice(state.page*pageSize,(state.page+1)*pageSize)) {
        const row = el('article','gr-entry');
        row.dataset.school = spell.category;row.dataset.spell=spell.id;row.tabIndex=-1;
        row.dataset.grFocus='entry-'+spell.id;
        const info = el('div','gr-info');
        const heading=el('div','gr-spell-heading'), labels=el('div');
        if(globalThis.CaladorSpellIcons) heading.append(CaladorSpellIcons.icon(spell.id,42));
        labels.append(el('span','gr-meta',db.categories[spell.category] + ' · ' + spell.tier + '티어 · Lv.' + spell.reqLevel),el('h4','gr-name',spell.name));
        heading.append(labels);
        info.append(heading,el('p','gr-effect',spell.description),
          el('span','gr-target',spell.target + ' · MP ' + spell.mpCost));
        const actions = el('div','gr-actions');
        if (equipped.has(spell.id)) {
          actions.append(el('span','gr-equipped','편성 중'));
        } else if (known.has(spell.id)) {
          const reason = db.slotReason(profile,spell.id,state.slot);
          const equip = button('슬롯 ' + (state.slot+1) + ' 등록',() => {
            if (db.equip(profile,spell.id,state.slot)) {
              const remaining = Array.from({length:limits.maxSlots},(_,i) => i).find(i => !profile.equippedSpells[i]);
              if (remaining !== undefined) state.slot = remaining;
              changed(spell.name + ' 등록을 마쳤습니다.');
            }
          },'gr-action');
          equip.dataset.grFocus='action-'+spell.id;equip.disabled = Boolean(reason);
          equip.title = reason || '선택한 슬롯에 등록';
          actions.append(equip);
        } else {
          const reason = db.learnReason(profile,spell);
          if (options.canStudy) {
            const study = button(reason ? '습득 잠김' : '습득',() => {
              if (db.learn(profile,spell.id)) changed(spell.name + ' 마도서를 습득했습니다.');
            },'gr-action');
            study.dataset.grFocus='action-'+spell.id;study.disabled = Boolean(reason);
            study.title = reason || '스승에게 마법을 배웁니다.';
            actions.append(study);
          } else {
            const lock = el('span','gr-locked',reason ? '미습득' : '스승에게 습득');
            lock.title = reason || '마법 학원이나 전직 거점을 방문하세요.';
            actions.append(lock);
          }
        }
        row.append(info,actions);
        list.append(row);
      }
      if (!entries.length) list.append(el('p','gr-empty','조건에 맞는 마도서가 없습니다.'));
      pages.replaceChildren();
      if (totalPages > 1) {
        const back = button('이전',() => pageTo(state.page-1),'gr-page');
        const next = button('다음',() => pageTo(state.page+1),'gr-page');
        back.dataset.grFocus='prev';next.dataset.grFocus='next';
        back.disabled = state.page === 0;
        next.disabled = state.page === totalPages-1;
        pages.append(back,el('span','', (state.page+1)+' / '+totalPages),next);
      }
      status.textContent = state.message;
      status.hidden = !state.message;
      if(key){
        let focus=root.querySelector('[data-gr-focus="'+key+'"]:not(:disabled)');
        if(!focus&&key.startsWith('action-'))focus=root.querySelector('[data-gr-focus="entry-'+key.slice(7)+'"]');
        if(!focus&&key.startsWith('remove-'))focus=root.querySelector('[data-gr-focus="slot-'+key.slice(7)+'"]');
        if(!focus&&(key==='next'||key==='prev'))focus=pages.querySelector('button:not(:disabled)');
        (focus||search).focus({preventScroll:true});
      }
      container.scrollTop=bodyScroll;scrollPanel.scrollTop=scroll;
    }
    draw();
    if(state.scrollTop)queueMicrotask(()=>{if(root.isConnected)scrollPanel.scrollTop=state.scrollTop;});
    return {refresh:draw,destroy(){state.scrollTop=scrollPanel.scrollTop;}};
  }
  globalThis.CaladorSpellbook = Object.freeze({mount});
})();
