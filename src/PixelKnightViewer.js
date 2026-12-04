import {
  pixelKnightSprites,
  PIXEL_KNIGHT_LAYERS,
  PIXEL_KNIGHT_GEOMETRY,
  DIRECTION_NAMES,
} from './graphics/pixelKnightSprites.js';
import { knightVisualSpecs } from './graphics/knightVisualSpecs.js';
import { KnightPreviewStage } from './KnightPreviewStage.js';
import { SkillAndPhaseController } from './core/SkillAndPhaseController.js';
import { decaySoulStacks } from './core/CombatStatEngine.js';

const $ = (id) => document.getElementById(id);
const stage = new KnightPreviewStage($('stage'));
const labels = {
  idle: '대기',
  walk: '걷기',
  attack: '공격',
  skill: '스킬',
  ultimate: '궁극기',
  revive: '부활',
};
const partNames = {
  headgear: '투구 · 장식',
  armor: '흉갑 · 견갑',
  cape: '망토 · 천',
  weapon: '주무기',
  shield: '방패 · 보조',
  aura: '오라 · 이펙트',
};
let controller,
  player,
  target,
  rank = 'knight',
  selectedMotion = 'idle',
  selectedSkill = '';
let paused = false,
  clock = Date.now(),
  last = performance.now(),
  nextHud = 0,
  loopAt = Infinity;
let observedSeq = 0,
  toast = '';
const button = (text, action) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.onclick = action;
  return b;
};
function centerStage() {
  const viewport = $('viewport');
  viewport.scrollLeft = Math.max(0, 110 * stage.scale - viewport.clientWidth / 2);
  viewport.scrollTop = Math.max(0, 54 * stage.scale - viewport.clientHeight / 2);
}
function zoom(value) {
  stage.setScale(value);
  const maxHeight = innerWidth >= 1450 ? 436 : innerWidth <= 680 ? 327 : 360;
  $('viewport').style.height = Math.min(maxHeight, 109 * stage.scale) + 'px';
  $('zoom-value').textContent = stage.scale + '×';
  $('zoom-out').disabled = stage.scale === 1;
  $('zoom-in').disabled = stage.scale === 8;
  centerStage();
}
$('zoom-in').onclick = () => zoom(stage.scale + 1);
$('zoom-out').onclick = () => zoom(stage.scale - 1);
$('fit').onclick = () =>
  zoom(Math.max(1, Math.min(8, Math.floor($('viewport').clientWidth / 234))));
DIRECTION_NAMES.forEach((name, i) => $('direction').add(new Option(name, i)));
$('direction').value = '6';
$('direction').onchange = () => {
  stage.direction = Number($('direction').value);
  player.dir = stage.direction;
  if (controller.head) controller.spawnHead(controller.head.hp / controller.head.maxHp);
};
$('pause').onclick = () => {
  paused = !paused;
  $('pause').textContent = paused ? '계속 재생' : '일시 정지';
  $('pause').setAttribute('aria-pressed', String(paused));
};
for (const part of PIXEL_KNIGHT_LAYERS) {
  const label = document.createElement('label'),
    input = document.createElement('input'),
    code = document.createElement('span');
  input.type = 'checkbox';
  input.checked = true;
  input.dataset.layer = part;
  input.onchange = () => {
    stage.visibleLayers[part] = input.checked;
  };
  code.textContent = part === 'aura' ? 'VFX' : part.toUpperCase();
  label.append(input, partNames[part], code);
  $('layers').append(label);
}
$('all-layers').onclick = () => {
  stage.visibleLayers = {};
  $('layers')
    .querySelectorAll('input')
    .forEach((input) => {
      input.checked = true;
    });
};
for (const [state, name] of Object.entries(labels)) {
  const b = button(name, () => play(state));
  b.dataset.motion = state;
  $('motions').append(b);
}
$('play-special').onclick = () => {
  const name = $('special-motion').value;
  play(knightVisualSpecs[rank].motionSet[name].state, name);
};
$('loop').onchange = () => {
  if ($('loop').checked && !['idle', 'walk'].includes(selectedMotion))
    play(selectedMotion, selectedSkill);
  else loopAt = Infinity;
};

function stamp() {
  controller.visual.at = clock;
  observedSeq = controller.visual.seq;
}
function play(state, name = '') {
  selectedMotion = state;
  selectedSkill = name;
  stage.animator.transition = null;
  player.state = ['idle', 'walk'].includes(state) ? state : 'idle';
  const spec = pixelKnightSprites[rank];
  const def = name ? spec.skillMotions[name] : spec.motions[state];
  // Common buttons resolve to this class's own motion instead of a generic animation.
  if (!name && ['attack', 'skill', 'ultimate'].includes(state)) {
    name =
      Object.keys(spec.skillMotions).find(
        (key) =>
          spec.skillMotions[key].pose === def?.pose &&
          (state === 'skill' || spec.skillMotions[key].state === state),
      ) || '';
  }
  controller.pose(state, name, target);
  stamp();
  loopAt =
    $('loop').checked && !['idle', 'walk'].includes(state)
      ? clock + (def?.duration || 1000) + 160
      : Infinity;
  $('motions')
    .querySelectorAll('button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.motion === state)));
}

function palette(spec) {
  $('palette').replaceChildren();
  const names = {
    outline: '외곽선',
    shadow: '그림자',
    midtone: '중간톤',
    highlight: '하이라이트',
    cloth: '망토',
    trim: '금속 장식',
    glow: '발광',
  };
  for (const [key, name] of Object.entries(names)) {
    const row = document.createElement('div'),
      color = document.createElement('i'),
      code = document.createElement('code');
    row.className = 'swatch';
    color.style.backgroundColor = spec.palette[key];
    code.textContent = spec.palette[key].toUpperCase();
    row.append(color, name, code);
    $('palette').append(row);
  }
}
function actualAction(run) {
  loopAt = Infinity;
  selectedMotion = '';
  selectedSkill = '';
  player.state = 'idle';
  stage.animator.transition = null;
  run();
  stamp();
  $('motions')
    .querySelectorAll('button')
    .forEach((b) => b.setAttribute('aria-pressed', 'false'));
  draw();
}
function stateControls() {
  const host = $('state-controls');
  host.replaceChildren();
  toast = '';
  if (['dragon', 'dragonLord'].includes(rank)) {
    for (const [route, name] of [
      ['용인화', '토벌 · 용인화'],
      ['용의 축복', '계약 · 용의 축복'],
    ]) {
      const b = button(name, () => {
        choose(rank, { dragonRoute: route });
        actualAction(() => {
          controller.resource = controller.resourceMax;
          controller.cast(5, target);
          toast = name + ' 발동';
        });
      });
      b.dataset.form = route;
      host.append(b);
    }
    host.append(button('변신 해제', () => choose(rank)));
  } else if (rank === 'death') {
    host.append(
      button('영혼 +30', () =>
        actualAction(() => {
          controller.tempStatLevel += 30;
          controller.refresh();
          controller.pose('channel', '영혼 강탈', target);
        }),
      ),
    );
    host.append(
      button('영혼 수확', () =>
        actualAction(() => {
          controller.cooldowns.clear();
          controller.recovery = 0;
          controller.resource = 100;
          controller.cast(5, target);
        }),
      ),
    );
    host.append(
      button('중첩 초기화', () =>
        actualAction(() => {
          controller.tempStatLevel = 0;
          controller.refresh();
        }),
      ),
    );
  } else if (rank === 'dullahan') {
    const revive = button('다음 부활', () =>
      actualAction(() => {
        if (controller.phase < 3) controller.damageTaken(1e9, { unavoidable: true });
      }),
    );
    revive.id = 'advance-phase';
    host.append(revive);
    const select = document.createElement('select');
    select.id = 'hit-part';
    select.setAttribute('aria-label', '피격 대상');
    select.add(new Option('B · 본체', 'body'));
    select.add(new Option('H · 후방 머리', 'head'));
    select.onchange = () => {
      stage.selectedPart = select.value;
    };
    host.append(
      select,
      button('선택 부위 피격', () =>
        actualAction(() => {
          const amount = controller.damageTaken(
            controller.maxHp * 0.15 * (1 + controller.stats.def / 100),
            { part: stage.selectedPart, unavoidable: true },
          );
          toast =
            (stage.selectedPart === 'head' ? '후방 머리' : '본체') + ' 피해 ' + Math.round(amount);
        }),
      ),
      button('1단계로', () => choose(rank)),
    );
  } else {
    host.append(
      button('고유 궁극기', () => play('ultimate')),
      button('피격 동작', () =>
        actualAction(() => {
          controller.damageTaken(controller.maxHp * 0.1 * (1 + controller.stats.def / 100), {
            unavoidable: true,
          });
        }),
      ),
      button('회복', () => actualAction(() => controller.heal(controller.maxHp))),
    );
  }
}

function choose(id, overrides = {}) {
  rank = id;
  player = { x: 0, y: 0, dir: stage.direction, state: 'idle', hp: 1 };
  target = { id: 'preview', x: 18, y: 12, hp: 1e8, maxHp: 1e8, def: 40, type: 'normal' };
  controller = new SkillAndPhaseController(
    { rank, level: 150, statLevel: 100, ...overrides },
    {
      player,
      targets: () => [target],
      allies: () => [],
      random: () => 0.99,
      openPoint: (x, y) => ({ x, y }),
      move: (body, dx, dy) => {
        body.x += dx;
        body.y += dy;
      },
      relocate: () => {},
      utility: () => true,
    },
  );
  stage.animator.previous = null;
  stage.animator.transition = null;
  stage.animator.lastHead = null;
  stage.selectedPart = 'body';
  const spec = pixelKnightSprites[id];
  $('class-name').textContent = spec.name;
  $('tier').textContent =
    spec.tier === 'hidden'
      ? 'HIDDEN CLASS · 히든 전직'
      : 'TIER ' + String(spec.tier).padStart(2, '0') + ' · ' + spec.tier + '차 전직';
  $('description').textContent = spec.description;
  $('roster')
    .querySelectorAll('button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rank === id)));
  $('special-motion').replaceChildren(
    ...Object.keys(spec.skillMotions).map((name) => new Option(name, name)),
  );
  palette(spec);
  stateControls();
  play('idle');
  draw();
}
for (const tier of [1, 2, 3, 4, 'hidden']) {
  const heading = document.createElement('p');
  heading.className = 'roster-group';
  heading.textContent =
    tier === 'hidden'
      ? '히든 · 금단의 계보'
      : tier + '차 · ' + ['', '서약', '분기', '각성', '계승'][tier];
  $('roster').append(heading);
  for (const [id, spec] of Object.entries(pixelKnightSprites)) {
    if (spec.tier !== tier) continue;
    const b = button('', () => choose(id));
    b.className = 'roster-button';
    b.dataset.rank = id;
    const c = document.createElement('canvas');
    c.width = 56;
    c.height = 54;
    c.setAttribute('aria-hidden', 'true');
    const sprite = stage.animator.sprites.get(id, knightVisualSpecs[id], 0, 'idle', 0, '', 1);
    c.getContext('2d').drawImage(
      sprite,
      PIXEL_KNIGHT_GEOMETRY.footX - 28,
      PIXEL_KNIGHT_GEOMETRY.footY - 52,
      56,
      54,
      0,
      0,
      56,
      54,
    );
    const name = document.createElement('span'),
      sub = document.createElement('small');
    name.textContent = spec.name;
    sub.textContent = id.replace(/([A-Z])/g, ' $1').toUpperCase();
    name.append(sub);
    b.append(c, name);
    $('roster').append(b);
  }
}
$('stage').onclick = (event) => {
  const rect = $('stage').getBoundingClientRect();
  const part = stage.pick(
    (event.clientX - rect.left) / stage.scale,
    (event.clientY - rect.top) / stage.scale,
  );
  if (part && controller.head) {
    stage.selectedPart = part;
    $('hit-part').value = part;
    draw();
  }
};
function draw() {
  stage.draw(controller, player, target, clock);
  if (clock < nextHud && !paused) return;
  nextHud = clock + 80;
  const frame = stage.lastFrame;
  $('motion-status').textContent =
    (frame?.event?.skill || labels[frame?.def.state] || frame?.def.state || '대기') +
    (frame?.hitStopped ? ' · 타격 정지' : '');
  $('target-status').textContent = controller.head
    ? 'B 본체 무적 / H 후방 머리 약점'
    : DIRECTION_NAMES[stage.direction] + ' · 2.4등신';
  $('state-tag').textContent = rank === 'dullahan' ? 'PHASE 0' + controller.phase : 'AWAKENING';
  let text = '직업별 고유 동작과 승급 장비를 확인할 수 있습니다.';
  if (rank === 'death') {
    const n = controller.tempStatLevel;
    const loss = n - decaySoulStacks(n, 1, controller.stats.soulDecayReduction || 0);
    text =
      '임시 스탯 +' +
      n.toFixed(1) +
      ' · 다음 1초 소모 ' +
      loss.toFixed(2) +
      ' · 중첩이 많을수록 빠르게 소모';
  } else if (rank === 'dullahan') {
    text =
      controller.phase === 1
        ? '1단계 · 다음 부활로 방어력을 버리고 공격 강화'
        : controller.phase === 2
          ? '2단계 · 방어력 0 / 공격 강화 / 상태이상 면역'
          : '3단계 · 본체 무적 · 머리만 피격 · 노쿨타임 ' +
            controller.noCooldown.toFixed(1) +
            ' / 60초';
    $('advance-phase').disabled = controller.phase >= 3;
    $('hit-part').options[1].disabled = !controller.head;
  } else if (['dragon', 'dragonLord'].includes(rank)) {
    const active = [...controller.buffs].filter(([id]) => /[dD]ragon/.test(id));
    text = active.length
      ? controller.dragonRoute + ' · ' + Math.ceil(active[0][1].remaining) + '초 남음'
      : '토벌은 용의 신체와 화염, 계약은 축복의 문양과 빛으로 표현합니다.';
  }
  $('state-status').textContent = text + (toast ? ' · ' + toast : '');
  for (const [key, entity] of [
    ['body', { hp: controller.hp, maxHp: controller.maxHp }],
    ['head', controller.head],
  ]) {
    if (!entity) continue;
    $(key + '-hp').max = entity.maxHp;
    $(key + '-hp').value = entity.hp;
    $(key + '-value').textContent = Math.ceil(entity.hp) + ' / ' + entity.maxHp;
  }
  $('head-vital').hidden = !controller.head;
}
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (!paused && !document.hidden) {
    clock += dt * 1000;
    controller.tick(dt);
    if (controller.visual.seq !== observedSeq) stamp();
    if (clock >= loopAt) play(selectedMotion, selectedSkill);
  }
  draw();
  requestAnimationFrame(frame);
}
choose('knight');
zoom(Math.max(2, Math.min(8, Math.floor($('viewport').clientWidth / 234))));
requestAnimationFrame(frame);
