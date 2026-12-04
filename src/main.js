import { PixelGenerator } from './graphics/PixelGenerator.js';
import { GameEngine } from './core/GameEngine.js?v=calador-2';
import { JOBS, EAST, WEST, CD, COST, slotNames } from './core/Classes.js';
import { FirebaseSync } from './network/FirebaseSync.js';
import { KnightTrial, RANKS } from './core/KnightTrial.js';
import { createTrialPanel } from './KnightTrialPanel.js';
import { KnightSprite } from './graphics/KnightSprite.js';

const $ = (id) => document.getElementById(id),
  art = new PixelGenerator();
const knightArt = new KnightSprite();
const channels = { all: '전체', local: '지역', party: '파티', system: '시스템' };
let channel = 'all',
  messages = [],
  seen = new Set(),
  draftEast = false,
  draftJob = 'knight',
  soundOn = false,
  audio,
  toastTimer,
  profile;
const getStored = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Private browsing may disable saving. */
  }
};
const saveKey = (p) => 'two-realms.v1.' + p.job + '.' + p.name;
const trialKey = 'two-realms.knight-trial.v1';
const trialMode = new URLSearchParams(location.search).get('trial') === 'knight';
const trialSave = trialMode ? getStored(trialKey) : null;
const trial = trialMode ? new KnightTrial(trialSave?.progress) : null;
let trialPanel;
function save() {
  if (engine?.ready && profile) {
    if (trial) {
      store(trialKey, { progress: trial.s, character: engine.snapshot() });
      return;
    }
    store(saveKey(profile), engine.snapshot());
    store('two-realms.last', profile);
  }
}
function notice(msg) {
  $('toast').textContent = msg;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 1900);
}
function tone(kind) {
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    const o = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime;
    o.type = 'triangle';
    o.frequency.setValueAtTime(kind === 'coin' ? 780 : kind === 'skill' ? 310 : 440, t);
    o.frequency.exponentialRampToValueAtTime(kind === 'skill' ? 125 : 900, t + 0.1);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(gain).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.16);
  } catch {
    /* Audio may be unavailable. */
  }
}
function icon(host, kind) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  host.replaceChildren(c);
  const g = c.getContext('2d');
  const paths = {
    person: ['6,2 10,2 11,4 10,7 6,7 5,4', '3,14 3,11 6,9 10,9 12,11 12,14'],
    book: ['1,3 5,3 8,5 11,3 15,3 15,12 11,12 8,14 5,12 1,12 1,3', '8,5 8,14'],
    compass: ['8,1 14,8 8,15 2,8 8,1', '10,5 9,9 6,11 7,7 10,5'],
    chat: ['1,3 14,3 14,10 7,10 3,14 3,10 1,10 1,3', '4,6 11,6'],
    mute: ['1,6 4,6 8,2 8,14 4,10 1,10 1,6', '11,6 15,10', '15,6 11,10'],
    sound: ['1,6 4,6 8,2 8,14 4,10 1,10 1,6', '11,5 13,8 11,11', '13,2 16,8 13,14'],
    swords: [
      '2,1 5,2 13,11 11,12 3,4 2,1',
      '13,1 10,2 3,11 5,12 12,4 13,1',
      '9,13 14,9',
      '1,10 6,14',
      '12,13 14,15',
      '3,13 1,15',
    ],
  };
  g.strokeStyle = '#dbc797';
  g.lineWidth = 1.6;
  g.lineJoin = 'miter';
  for (const path of paths[kind] || []) {
    g.beginPath();
    for (const [i, pt] of path.split(' ').entries()) {
      const [x, y] = pt.split(',').map(Number);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
}
for (const el of document.querySelectorAll('[data-icon]')) icon(el, el.dataset.icon);
function heraldry() {
  const c = $('crest').getContext('2d');
  const poly = (col, pts) => {
    c.fillStyle = col;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill();
  };
  poly('#bc985b', [
    [2, 4],
    [8, 5],
    [14, 1],
    [20, 5],
    [26, 4],
    [25, 18],
    [21, 24],
    [14, 31],
    [7, 25],
    [3, 19],
  ]);
  poly('#753f3c', [
    [5, 7],
    [9, 8],
    [14, 5],
    [19, 8],
    [23, 7],
    [22, 18],
    [19, 23],
    [14, 27],
    [8, 22],
    [6, 18],
  ]);
  poly('#9f5750', [
    [5, 7],
    [9, 8],
    [14, 5],
    [14, 27],
    [8, 22],
    [6, 18],
  ]);
  c.fillStyle = '#edcf8f';
  c.fillRect(13, 7, 2, 16);
  c.fillRect(9, 17, 10, 2);
  c.fillRect(12, 23, 4, 2);
  c.fillStyle = '#fff0cb';
  c.fillRect(13, 8, 1, 9);
  const g = $('coin').getContext('2d');
  g.fillStyle = '#8e6534';
  g.fillRect(2, 2, 9, 8);
  g.fillRect(4, 1, 5, 10);
  g.fillStyle = '#e3b954';
  g.fillRect(2, 3, 8, 6);
  g.fillRect(4, 2, 4, 8);
  g.fillStyle = '#ffdf85';
  g.fillRect(4, 2, 4, 2);
  g.fillRect(3, 4, 1, 3);
  g.fillStyle = '#b38337';
  g.fillRect(6, 4, 2, 4);
}
heraldry();
function renderMessages() {
  const log = $('messages');
  log.replaceChildren();
  for (const m of messages.filter((m) => channel === 'all' || channel === m.channel).slice(-50)) {
    const row = document.createElement('div');
    row.className = 'message ' + m.channel;
    const tag = document.createElement('b');
    tag.textContent = '[' + channels[m.channel] + '] ';
    row.append(tag, document.createTextNode((m.name ? m.name + ' · ' : '') + m.text));
    log.append(row);
  }
  log.scrollTop = log.scrollHeight;
}
function receive(m) {
  if (m.id && seen.has(m.id)) return;
  if (m.id) {
    seen.add(m.id);
    if (seen.size > 400) seen.delete(seen.values().next().value);
  }
  messages.push(m);
  if (messages.length > 160) messages.shift();
  renderMessages();
  if (m.actorId) engine.bubble(m);
}
const log = (text) => receive({ channel: 'system', text });
function setChannel(key) {
  channel = key;
  for (const el of document.querySelectorAll('.chat-tabs button')) {
    const on = el.dataset.channel === key;
    el.classList.toggle('active', on);
    el.setAttribute('aria-selected', on);
  }
  const isSystem = key === 'system';
  $('chat-input').disabled = isSystem;
  $('chat-form').querySelector('button').disabled = isSystem;
  $('chat-input').placeholder = isSystem ? '시스템 알림' : 'Enter 키로 대화하기';
  renderMessages();
}
for (const [key, name] of Object.entries(channels)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.dataset.channel = key;
  b.setAttribute('role', 'tab');
  b.onclick = () => setChannel(key);
  document.querySelector('.chat-tabs').append(b);
}
setChannel('all');
$('chat-form').onsubmit = (ev) => {
  ev.preventDefault();
  if (sync.sendChat(channel, $('chat-input').value)) $('chat-input').value = '';
  $('world').focus();
};
const sync = new FirebaseSync(
  {
    onStatus(s) {
      $('mode').textContent = trial
        ? '전직 시험 월드'
        : s.online
          ? '온라인 월드'
          : s.reason === 'connecting'
            ? '접속 중'
            : '로컬 월드';
      $('people').textContent = s.count + '명 접속';
      if (s.reason === 'unavailable' || s.reason === 'disconnected')
        log('연결이 끊겨 로컬 모드로 전환했습니다.');
    },
    onPlayer: (id, p) => engine.remote(id, p),
    onWorld: (w) => engine.applyWorld(w),
    onCommand: (c) => engine.command(c),
    onReward: (r) => engine.reward(r),
    onChat: receive,
  },
  trial ? {} : undefined,
);
function autoUI(v) {
  $('auto').setAttribute('aria-pressed', v);
  $('auto-status').textContent = v ? 'ON' : 'OFF';
}
const inputBlocked = () =>
  $('creator').open ||
  $('guide').open ||
  trialPanel?.dialog.open ||
  document.activeElement === $('chat-input');
const engine = new GameEngine($('world'), $('labels'), art, sync, {
  hud,
  save,
  log,
  notice,
  auto: autoUI,
  sound: tone,
  inputBlocked,
  trialPaused: () => trialPanel?.dialog.open,
  previewActive: () => trialPanel?.previewActive(),
});
engine.trial = trial;
let shownLoadout;
let shownPortrait;
function characterPortrait(job, rank = 'knight', phase = 1) {
  return job === 'knight' ? knightArt.portrait(rank, phase) : art.portrait(job);
}
function drawTo(el, src) {
  const g = el.getContext('2d');
  g.clearRect(0, 0, el.width, el.height);
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, el.width, el.height);
}
function prepareHud(p) {
  $('char-name').textContent = p.name;
  $('job-name').textContent = JOBS[p.job].name;
  $('resource').textContent = p.east ? '내공' : 'MP';
  $('realm').textContent = trial
    ? '서양 대륙 · 칼라도르'
    : p.east
      ? '동방 대륙 · 천하 중원'
      : '서양 대륙 · 아르카디아';
  $('map-name').textContent = p.east ? '청죽골 산문' : '은빛 성채 앞마당';
  shownPortrait = [p.job, engine.knight?.rank || 'knight', engine.knight?.phase || 1].join('/');
  drawTo($('portrait'), characterPortrait(p.job, engine.knight?.rank, engine.knight?.phase));
  autoUI(!!engine.auto);
  const knight = engine.knight;
  shownLoadout = knight?.loadout;
  $('slots').replaceChildren();
  slotNames(p.job).forEach((name, i) => {
    const skill = knight?.loadout[i];
    const b = document.createElement('button'),
      key = (i + 1) % 10;
    b.className = 'slot';
    if (knight) {
      b.disabled = !skill || skill.shape === 'passive';
      name = skill?.name ?? '빈 슬롯';
      b.title =
        key +
        ' · ' +
        name +
        (skill?.shape === 'passive'
          ? ' · 지속 효과'
          : skill
            ? ' · ' +
              knight.resourceLabel +
              ' ' +
              skill.cost +
              ' · 기본 재사용 ' +
              knight.cooldown(skill).toFixed(1) +
              '초'
            : '');
    } else {
      b.title =
        key +
        ' · ' +
        name +
        (COST[i] ? ' · ' + (p.east ? '내공 ' : 'MP ') + COST[i] : '') +
        ' · 재사용 ' +
        CD[i] +
        '초';
    }
    b.setAttribute('aria-label', b.title);
    const c = document.createElement('canvas');
    c.width = c.height = 24;
    drawTo(c, art.icon(i, p.job));
    const k = document.createElement('kbd');
    k.textContent = key;
    const cool = document.createElement('span');
    cool.className = 'cool';
    const count = document.createElement('em');
    b.append(c, k, cool, count);
    b.onclick = () => engine.use(i);
    $('slots').append(b);
  });
}
function hud() {
  if (!engine.p) return;
  const p = engine.p;
  const portraitKey = [p.job, engine.knight?.rank || 'knight', engine.knight?.phase || 1].join('/');
  if (portraitKey !== shownPortrait) {
    shownPortrait = portraitKey;
    drawTo($('portrait'), characterPortrait(p.job, engine.knight?.rank, engine.knight?.phase));
  }
  if (shownLoadout !== engine.knight?.loadout) prepareHud(profile);
  if (trial) {
    $('job-name').textContent = RANKS[trial.s.rank].name;
    $('resource').textContent = engine.knight?.resourceLabel || trial.resource;
  }
  $('level').textContent = 'Lv. ' + p.level;
  for (const [name, max] of [
    ['hp', p.maxHp],
    ['mp', engine.knight?.resourceMax ?? p.maxMp],
  ]) {
    const value = name === 'mp' && engine.knight ? engine.knight.resource : p[name];
    $(name + '-value').textContent = Math.ceil(value) + ' / ' + max;
    $(name + '-fill').style.width = (100 * value) / Math.max(1, max) + '%';
  }
  const exp = p.xp / p.level;
  $('exp-fill').style.width = exp + '%';
  $('exp-value').textContent = exp.toFixed(1) + '%';
  $('gold').textContent = p.gold.toLocaleString('ko-KR');
  $('coords').textContent = Math.round(p.x) + ' , ' + Math.round(p.y);
  if (!$('map-content').hidden)
    engine.map.drawMinimap($('minimap').getContext('2d'), p.x, p.y, engine.remotes.values());
  Array.from($('slots').children).forEach((b, i) => {
    if (engine.knight) {
      const skill = engine.knight.loadout[i],
        remaining = engine.knight.cooldowns.get(skill?.id) || 0;
      b.querySelector('.cool').style.height =
        Math.min(
          100,
          (100 * remaining) / Math.max(0.1, engine.knight.cooldown(skill || { cd: 0 })),
        ) + '%';
    } else
      b.querySelector('.cool').style.height =
        Math.max(0, (100 * (engine.cool[i] - Date.now())) / (CD[i] * 1000)) + '%';
    if (i >= 8) b.lastChild.textContent = p.pots[i - 8];
  });
}
function choose(east, job) {
  draftEast = east;
  draftJob = job || (east ? EAST : WEST)[0];
  for (const b of document.querySelectorAll('[data-east]')) {
    const active = (b.dataset.east === 'true') === east;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', active);
  }
  $('jobs').replaceChildren();
  for (const key of east ? EAST : WEST) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = JOBS[key].name;
    b.setAttribute('aria-pressed', key === draftJob);
    b.classList.toggle('active', key === draftJob);
    b.onclick = () => choose(east, key);
    $('jobs').append(b);
  }
  $('selected-job').textContent = JOBS[draftJob].name;
  $('job-desc').textContent = JOBS[draftJob].role;
  drawTo($('preview'), characterPortrait(draftJob));
}
function openDialog(id) {
  engine.keys.clear();
  $(id).showModal();
}
$('create').onclick = () => {
  choose(profile.east, profile.job);
  $('nickname').value = '';
  $('party').value = profile.partyId || '';
  openDialog('creator');
};
$('help').onclick = () => openDialog('guide');
for (const b of document.querySelectorAll('.close,.close-guide'))
  b.onclick = () => b.closest('dialog').close();
for (const d of document.querySelectorAll('dialog'))
  d.addEventListener('close', () => $('world').focus());
for (const b of document.querySelectorAll('[data-east]'))
  b.onclick = () => choose(b.dataset.east === 'true');
$('nickname').oninput = () => $('nickname').setCustomValidity('');
$('party').oninput = () => $('party').setCustomValidity('');
$('creation').onsubmit = (ev) => {
  ev.preventDefault();
  const name = $('nickname').value.trim(),
    partyId = $('party').value.trim();
  if (!name) {
    $('nickname').setCustomValidity('캐릭터 이름을 입력하세요.');
    $('nickname').reportValidity();
    return;
  }
  if (partyId && !/^[\p{L}\p{N}_-]+$/u.test(partyId)) {
    $('party').setCustomValidity('문자, 숫자, 밑줄과 하이픈을 사용할 수 있습니다.');
    $('party').reportValidity();
    return;
  }
  save();
  $('creator').close();
  start({ name, east: draftEast, job: draftJob, partyId });
};
function toggleAuto() {
  if (engine.ready) engine.setAuto(!engine.auto);
}
$('auto').onclick = toggleAuto;
$('sound').onclick = () => {
  soundOn = !soundOn;
  icon($('sound').firstElementChild, soundOn ? 'sound' : 'mute');
  $('sound').setAttribute('aria-pressed', soundOn);
  $('sound').title = soundOn ? '효과음 끄기' : '효과음 켜기';
  $('sound').setAttribute('aria-label', $('sound').title);
  tone('item');
};
for (const [button, body, title] of [
  ['map-toggle', 'map-content', '지도'],
  ['chat-toggle', 'chat-body', '채팅'],
]) {
  $(button).onclick = () => {
    const node = $(body);
    node.hidden = !node.hidden;
    $(button).textContent = node.hidden ? '+' : '−';
    $(button).setAttribute('aria-expanded', !node.hidden);
    $(button).setAttribute('aria-label', title + (node.hidden ? ' 펼치기' : ' 접기'));
  };
}
$('world').onpointerdown = (ev) => {
  if (ev.button !== 0) return;
  $('world').focus();
  const q = engine.view.coordinates(ev.clientX, ev.clientY);
  engine.click(q.x, q.y);
};
window.addEventListener('keydown', (ev) => {
  if (ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const key = ev.key.toLowerCase();
  if (inputBlocked()) {
    if (key === 'escape' && document.activeElement === $('chat-input')) $('world').focus();
    return;
  }
  if (key === 'enter' && document.activeElement?.tagName === 'BUTTON') return;
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
    ev.preventDefault();
    engine.keys.add(key);
    return;
  }
  if (ev.repeat) return;
  if (key === 'enter') {
    ev.preventDefault();
    if ($('chat-body').hidden) $('chat-toggle').click();
    if (channel === 'system') setChannel('all');
    $('chat-input').focus();
  }
  if (key === 'r') toggleAuto();
  if (key === 'h') openDialog('guide');
  if (key === 'tab' && document.activeElement === $('world')) {
    ev.preventDefault();
    engine.cycle();
  }
  if (/^\d$/.test(key)) engine.use((Number(key) + 9) % 10);
});
window.addEventListener('keyup', (ev) => engine.keys.delete(ev.key.toLowerCase()));
window.addEventListener('blur', () => engine.keys.clear());
window.addEventListener('pagehide', () => {
  save();
  sync.leave();
});
setInterval(save, 5000);
async function start(next) {
  profile = next;
  messages = [];
  seen.clear();
  prepareHud(profile);
  log((profile.east ? '청죽골 산문' : '은빛 성채 앞마당') + '에 입장했습니다.');
  log('땅을 클릭해 이동하고, R 키로 자동 사냥을 시작하세요.');
  await engine.enter(
    profile,
    trial ? { ...trialSave?.character, level: trial.s.level } : getStored(saveKey(profile)) || {},
  );
  if (trial) trialPanel.open();
}
function trialUrl(active) {
  const url = new URL(location.href);
  if (active) url.searchParams.set('trial', 'knight');
  else url.searchParams.delete('trial');
  return url.href;
}
$('knight-trial').onclick = () => {
  if (trialPanel) {
    engine.keys.clear();
    trialPanel.open();
  } else {
    save();
    location.assign(trialUrl(true));
  }
};
$('knight-art').onclick = () => {
  save();
  location.assign(new URL('./knight-viewer.html', location.href).href);
};
if (trial) {
  $('create').hidden = true;
  trialPanel = createTrialPanel(trial, {
    lab: {
      getController: () => engine.knight,
      getPlayer: () => engine.p,
      getTarget: () => engine.knightField?.dummy,
      select: (config) => engine.knightField?.select(config),
      cast: (slot) => engine.knightField?.cast(slot, true),
      incoming: (part, lethal = false) => engine.knightField?.incoming(part, lethal),
      motion: (state, skill = '') => engine.knight?.pose(state, skill, engine.knightField.dummy),
      target: (type) => engine.knightField?.setTarget(type),
      control: (type) => engine.knight?.control(type),
      startCombat: () => {
        const f = engine.knightField;
        if (!f) return;
        f.labCombat = !f.labCombat;
        if (f.labCombat) f.controller.combat = 6;
        f.controller.log(f.labCombat ? '모의 교전 시작' : '모의 교전 중지');
        return f.labCombat;
      },
      combatActive: () => !!engine.knightField?.labCombat,
    },
    onLeave() {
      save();
      location.assign(trialUrl(false));
    },
    onReset() {
      Object.assign(trial.s, new KnightTrial().s);
      engine.ready = false;
      store(trialKey, { progress: trial.s, character: {} });
      location.reload();
    },
    onAction(id, promote) {
      const before = trial.s.rank;
      const label = promote ? RANKS[id].name : trial.actions().find((a) => a.id === id)?.label;
      if (!(promote ? trial.advance(id) : trial.act(id))) return;
      const p = engine.p;
      const changed = before !== trial.s.rank;
      if (changed) {
        engine.knightField.configure({ statLevel: trial.s.statLevel });
      }
      if (p.level !== trial.s.level || changed) {
        p.xp = 0;
        engine.knight.level = trial.s.level;
        engine.knight.refresh();
        engine.knight.heal(engine.knight.maxHp);
        engine.knight.syncVitals();
      }
      const msg = changed ? RANKS[trial.s.rank].name + ' 전직 완료' : label;
      if (changed) {
        engine.setAuto(false);
        prepareHud(profile);
        engine.localFx(RANKS[trial.s.rank].name, '#ffda8c');
        tone('item');
      }
      trialPanel.feedback(msg);
      log(msg);
      hud();
      save();
    },
  });
}
const last = getStored('two-realms.last');
start(
  trial
    ? { name: '시험 기사', east: false, job: 'knight', partyId: '' }
    : last && Object.hasOwn(JOBS, last.job) && typeof last.name === 'string'
      ? last
      : { name: '여행자', east: false, job: 'knight', partyId: '' },
).catch((err) => {
  console.error(err);
  notice('필드를 불러오지 못했습니다. 새로고침해 주세요.');
});
