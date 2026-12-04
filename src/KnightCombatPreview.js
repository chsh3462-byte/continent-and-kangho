import { RANKS } from './core/KnightTrial.js';
import { PixelGenerator } from './graphics/PixelGenerator.js';
import { knightVisualSpecs } from './graphics/knightVisualSpecs.js';
import { KnightPreviewStage } from './KnightPreviewStage.js';
import { DIRECTION_NAMES } from './graphics/pixelKnightSprites.js';

const TARGETS = {
  normal: '일반 몬스터',
  demon: '마족',
  lich: '리치',
  archlich: '아크리치',
  dragon: '드래곤',
  boss: '훈련 보스',
  vampire: '뱀파이어 로드',
};
const MOTIONS = {
  idle: '대기',
  walk: '걷기',
  run: '달리기',
  attack: '기본 공격',
  skill: '스킬',
  guard: '방어',
  pray: '기도',
  channel: '집중',
  summon: '소환',
  stealth: '은신',
  hurt: '피격',
  revive: '부활',
  phaseShift: '단계 전환',
  ultimate: '궁극기',
};
const STATS = [
  ['atk', '공격력'],
  ['def', '방어력'],
  ['maxHp', '최대 체력'],
  ['maxMp', '최대 MP'],
  ['critRate', '치명 확률', '%'],
  ['critDmg', '치명 피해', '%'],
  ['armorPen', '방어 관통', '%'],
  ['damageReduction', '피해 경감', '%'],
  ['lifesteal', '흡혈', '%'],
  ['evasion', '회피', '%'],
  ['atkSpeed', '공격 속도', '×'],
  ['moveSpeed', '이동 속도', '×'],
];
const amount = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
function print(value, unit = '') {
  if (!Number.isFinite(value)) return '—';
  if (unit === '%') return decimal.format(value * 100) + '%';
  if (unit === '×') return decimal.format(value) + '×';
  return amount.format(value);
}
const option = (value, name) => new Option(name, value);
const setText = (el, value) => {
  if (el.textContent !== value) el.textContent = value;
};

export function createCombatPreview(root, lab, trial) {
  root.innerHTML = `
    <section class="sim-config sim-card" aria-labelledby="sim-config-title">
      <h3 id="sim-config-title">시험 설정</h3>
      <label>기사 계열<select data-config="rank"></select></label>
      <div class="sim-levels">
        <label>레벨<input data-config="level" type="number" min="1" max="150" step="1" required></label>
        <label>스탯 레벨<input data-config="statLevel" type="number" min="0" max="200" step="1" required></label>
      </div>
      <label data-dragon hidden>드래곤 분기<select data-config="dragonRoute"><option value="용인화">토벌 · 용인화</option><option value="용의 축복">계약 · 용의 축복</option></select></label>
      <label data-phase hidden>부활 단계<select data-config="phase"><option value="1">1단계 · 기본</option><option value="2">2단계 · 첫 부활</option><option value="3">3단계 · 두 번째 부활</option></select></label>
      <div class="sim-divider"></div>
      <label>훈련 대상<select data-target></select></label>
      <div class="sim-buttons"><button type="button" data-combat>교전 시작</button><button type="button" data-restore>대상 재소환</button></div>
      <div class="sim-divider"></div>
      <label>피격 부위<select data-part><option value="body">본체</option><option value="head">후방 머리</option></select></label>
      <div class="sim-buttons"><button type="button" data-hit>피격</button><button type="button" data-lethal>치명 피해</button></div>
      <div class="sim-buttons"><button type="button" data-cc="stun">기절 시험</button><button type="button" data-cc="knockback">넉백 시험</button></div>
    </section>
    <section class="sim-center">
      <div class="sim-stage sim-card">
        <div class="sim-stage-title"><strong data-name></strong><span data-rank-level></span></div>
        <div class="sim-stage-viewport"><canvas data-stage role="img" aria-label="기사와 훈련 대상의 실시간 도트 전투 미리보기"></canvas></div>
        <div class="sim-art-controls"><label>방향 <select data-direction aria-label="프리뷰 방향"></select></label><label>배율 <select data-zoom aria-label="프리뷰 확대"><option value="auto">자동</option><option value="1">1×</option><option value="2">2×</option><option value="3">3×</option><option value="4">4×</option><option value="6">6×</option><option value="8">8×</option></select></label><a href="./knight-viewer.html">기사 도감 ↗</a></div>
        <div class="sim-motion"><label>모션<select data-motion></select></label><button type="button" data-play>재생</button><span data-motion-name></span></div>
      </div>
      <div class="sim-vitals sim-card">
        <div class="sim-meter sim-health"><span>HP</span><progress data-hp aria-label="캐릭터 체력"></progress><output></output></div>
        <div class="sim-meter sim-resource"><span></span><progress data-resource aria-label="캐릭터 자원"></progress><output></output></div>
        <div class="sim-meter sim-head" hidden><span>후방 머리</span><progress aria-label="후방 머리 체력"></progress><output></output></div>
      </div>
      <div class="sim-skillset sim-card"><h3>스킬과 궁극기</h3><div class="sim-skills"></div></div>
    </section>
    <aside class="sim-right">
      <section class="sim-stats sim-card"><h3>전투 능력치</h3><dl></dl><p data-effects></p></section>
      <section class="sim-target sim-card"><h3 data-target-name>대상 상태</h3>
        <div class="sim-meter sim-target-hp"><span>HP</span><progress aria-label="대상 체력"></progress><output></output></div>
        <div class="sim-meter sim-armor"><span>방어</span><progress aria-label="대상 방어 게이지"></progress><output></output></div>
        <p data-target-note></p>
      </section>
      <section class="sim-record sim-card"><h3>전투 기록</h3><ol aria-label="전투 기록" tabindex="0"></ol></section>
    </aside>`;
  const find = (s) => root.querySelector(s);
  const fields = Object.fromEntries(
    Array.from(root.querySelectorAll('[data-config]'), (el) => [el.dataset.config, el]),
  );
  const cadet = option('cadet', '기사 후보생');
  cadet.disabled = true;
  fields.rank.add(cadet);
  const groups = { 4: '1차', 30: '2차', 80: '3차', 150: '4차', 0: '히든' };
  for (const tier of [4, 30, 80, 150, 0]) {
    const group = document.createElement('optgroup');
    group.label = groups[tier] + ' 전직';
    for (const [id, r] of Object.entries(RANKS))
      if (id !== 'cadet' && r.level === tier) group.append(option(id, r.name));
    fields.rank.append(group);
  }
  for (const [id, name] of Object.entries(TARGETS)) find('[data-target]').add(option(id, name));
  const common = document.createElement('optgroup'),
    special = document.createElement('optgroup');
  common.label = '공통 동작';
  special.label = '직업 동작';
  for (const [id, name] of Object.entries(MOTIONS)) common.append(option(id, name));
  find('[data-motion]').append(common, special);

  const stage = new KnightPreviewStage(find('[data-stage]'));
  DIRECTION_NAMES.forEach((name, i) => find('[data-direction]').add(option(i, name)));
  find('[data-direction]').value = '6';
  find('[data-direction]').onchange = () => {
    stage.direction = Number(find('[data-direction]').value);
  };
  const fitStage = () => {
    const zoom = find('[data-zoom]').value;
    stage.setScale(
      zoom === 'auto'
        ? Math.max(1, Math.floor(find('.sim-stage-viewport').clientWidth / 234))
        : zoom,
    );
  };
  find('[data-zoom]').onchange = fitStage;
  const stageObserver = new ResizeObserver(fitStage);
  stageObserver.observe(find('.sim-stage-viewport'));
  const art = new PixelGenerator();
  const statNodes = STATS.map(([, name]) => {
    const entry = document.createElement('div'),
      term = document.createElement('dt'),
      value = document.createElement('dd');
    term.textContent = name;
    entry.append(term, value);
    find('.sim-stats dl').append(entry);
    return value;
  });
  const slots = Array.from({ length: 10 }, (_, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.slot = String(i);
    const key = document.createElement('kbd'),
      icon = document.createElement('canvas'),
      name = document.createElement('b'),
      cost = document.createElement('small');
    icon.width = icon.height = 24;
    icon.setAttribute('aria-hidden', 'true');
    icon.getContext('2d').drawImage(art.icon(i, 'knight'), 0, 0, 24, 24);
    key.textContent = String((i + 1) % 10);
    button.append(icon, key, name, cost);
    button.onclick = () => cast(i);
    find('.sim-skills').append(button);
    return { button, name, cost };
  });
  const meter = (selector) => {
    const node = find(selector);
    return {
      node,
      progress: node.querySelector('progress'),
      label: node.querySelector('span'),
      value: node.querySelector('output'),
    };
  };
  const meters = {
    hp: meter('.sim-health'),
    resource: meter('.sim-resource'),
    head: meter('.sim-head'),
    target: meter('.sim-target-hp'),
    armor: meter('.sim-armor'),
  };
  const refs = {
    name: find('[data-name]'),
    rankLevel: find('[data-rank-level]'),
    effects: find('[data-effects]'),
    targetName: find('[data-target-name]'),
    targetNote: find('[data-target-note]'),
    motionName: find('[data-motion-name]'),
    dragon: find('[data-dragon]'),
    phase: find('[data-phase]'),
    part: find('[data-part]'),
    target: find('[data-target]'),
    logs: find('.sim-record ol'),
    motion: find('[data-motion]'),
    combat: find('[data-combat]'),
  };
  let active = false,
    frame = 0,
    nextHud = 0,
    observedRank = '';
  const syncConfig = () => {
    const c = lab.getController(),
      s = trial.s;
    if (!c) return;
    const values = {
      rank: s.rank === 'cadet' ? 'cadet' : c.rank,
      level: c.level ?? s.level,
      statLevel: c.statLevel ?? 0,
      phase: c.phase ?? 1,
      dragonRoute: c.dragonRoute || s.dragon || '용인화',
    };
    for (const [key, value] of Object.entries(values)) {
      const editingNumber = fields[key].type === 'number' && document.activeElement === fields[key];
      if (!editingNumber && fields[key].value !== String(value)) fields[key].value = String(value);
    }
    refs.dragon.hidden = !['dragon', 'dragonLord'].includes(values.rank);
    refs.phase.hidden = values.rank !== 'dullahan';
    if (observedRank !== values.rank) {
      observedRank = values.rank;
      const motions = knightVisualSpecs[observedRank]?.motionSet ?? {};
      special.replaceChildren(...Object.keys(motions).map((name) => option(name, name)));
      refs.motion.value = 'idle';
    }
    const hasHead = Boolean(c.head);
    refs.part.options[1].disabled = !hasHead;
    if (!hasHead) refs.part.value = 'body';
    const t = lab.getTarget();
    if (t && Object.hasOwn(TARGETS, t.type)) refs.target.value = t.type;
  };
  const select = (event) => {
    const c = lab.getController();
    if (!c) return;
    const chosen = fields.rank.value === 'cadet' ? 'knight' : fields.rank.value;
    const num = (key, lo, hi, fallback) => {
      const v = fields[key].valueAsNumber;
      const value = Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : fallback;
      fields[key].value = String(value);
      return value;
    };
    const dragonRoute = ['dragon', 'dragonLord'].includes(chosen) ? fields.dragonRoute.value : '';
    const phase =
      chosen === 'dullahan' && (c.rank === 'dullahan' || event.target === fields.phase)
        ? Number(fields.phase.value)
        : 1;
    lab.select({
      rank: chosen,
      level: num('level', 1, 150, c.level ?? 1),
      statLevel: num('statLevel', 0, 200, c.statLevel ?? 0),
      dragonRoute,
      phase,
    });
    syncConfig();
    refresh();
  };
  Object.values(fields).forEach((el) => el.addEventListener('change', select));
  refs.target.onchange = () => {
    lab.target(refs.target.value);
    refresh();
  };
  find('[data-restore]').onclick = () => {
    lab.target(refs.target.value);
    refresh();
  };
  refs.combat.onclick = () => {
    lab.startCombat();
    refresh();
  };
  find('[data-hit]').onclick = () => {
    lab.incoming(refs.part.value);
    refresh();
  };
  find('[data-lethal]').onclick = () => {
    lab.incoming(refs.part.value, true);
    refresh();
  };
  root.querySelectorAll('[data-cc]').forEach(
    (b) =>
      (b.onclick = () => {
        lab.control(b.dataset.cc);
        refresh();
      }),
  );
  find('[data-play]').onclick = () => {
    const selected = refs.motion.value;
    const spec = knightVisualSpecs[lab.getController()?.rank]?.motionSet[selected];
    lab.motion(spec?.state ?? selected, spec ? selected : '');
    refresh();
  };

  function cast(i) {
    if (slots[i]?.button.disabled) return;
    lab.cast(i);
    refresh();
  }
  function showMeter(m, current, max) {
    const hi = Number.isFinite(max) ? Math.max(0, max) : 0;
    const n = Number.isFinite(current) ? Math.min(hi, Math.max(0, current)) : 0;
    if (m.progress.max !== Math.max(hi, 1)) m.progress.max = Math.max(hi, 1);
    if (m.progress.value !== n) m.progress.value = n;
    setText(m.value, print(n) + ' / ' + print(hi));
  }
  let previousLogs = '';
  function refresh() {
    const c = lab.getController();
    if (!c) return;
    const body = lab.getPlayer(),
      t = lab.getTarget(),
      stats = c.stats;
    syncConfig();
    const rank = trial.s.rank === 'cadet' ? 'cadet' : c.rank,
      loadout = c.loadout;
    setText(refs.name, RANKS[rank]?.name ?? '기사');
    const level = c.level ?? body?.level;
    setText(
      refs.rankLevel,
      'Lv. ' +
        level +
        (c.levelLocked ? ' · 고정' : '') +
        (rank === 'dullahan' ? ' · ' + c.phase + '단계' : ''),
    );
    refs.name.title = (knightVisualSpecs[rank] ?? knightVisualSpecs.knight).appearance.description;
    showMeter(meters.hp, c.hp ?? body?.hp, stats.maxHp);
    showMeter(meters.resource, c.resource, c.resourceMax ?? stats.maxResource);
    meters.head.node.hidden = !c.head;
    if (c.head) showMeter(meters.head, c.head.hp, c.head.maxHp);
    const combat = !!lab.combatActive?.();
    setText(refs.combat, combat ? '교전 중지' : '교전 시작');
    refs.combat.setAttribute('aria-pressed', String(combat));
    setText(meters.resource.label, c.resourceLabel ?? '자원');
    STATS.forEach(([key, , unit], i) => setText(statNodes[i], print(stats[key], unit)));
    const flags = [];
    if (c.shield > 0) flags.push('보호막 ' + print(c.shield));
    if (rank === 'death')
      flags.push(
        '임시 스탯 +' + decimal.format(c.tempStatLevel ?? 0),
        '유효 스탯 ' + decimal.format(stats.effectiveStatLevel),
      );
    if (rank === 'dullahan' && c.phase === 2) flags.push('CC 면역');
    if (rank === 'dullahan' && c.phase === 3) {
      flags.push(
        '본체 무적',
        '재사용 대기 제거 ' + Math.max(0, c.noCooldown ?? 0).toFixed(1) + '초',
      );
    }
    for (const [key, b] of c.buffs ?? []) {
      const remaining = typeof b === 'number' ? b : b.remaining;
      flags.push(
        (b?.name ?? loadout.find((s) => s?.id === key)?.name ?? key) +
          (Number.isFinite(remaining) ? ' ' + Math.ceil(remaining) + '초' : ''),
      );
    }
    setText(refs.effects, flags.join(' · '));
    refs.effects.hidden = !flags.length;
    setText(refs.targetName, t?.name ?? TARGETS[t?.type] ?? '훈련 대상');
    showMeter(meters.target, t?.hp, t?.maxHp);
    meters.armor.node.hidden = !(t?.maxArmorGauge > 0);
    if (!meters.armor.node.hidden) showMeter(meters.armor, t?.armorGauge, t?.maxArmorGauge);
    const def = t && Math.max(0, (t.def ?? 0) * (1 + (t.knightDebuffs?.def ?? 0)));
    const status = { stun: '기절', root: '속박', freeze: '빙결', fear: '공포' };
    setText(
      refs.targetNote,
      [t?.hpInvulnerable ? 'HP 무적' : '', '방어력 ' + print(def), status[t?.knightCC]]
        .filter(Boolean)
        .join(' · '),
    );
    const visual = c.visual;
    const state = visual?.state ?? body?.state ?? 'idle';
    const motion = visual?.skill && knightVisualSpecs[rank]?.motionSet[visual.skill];
    const recent = visual && Date.now() - visual.at < (motion?.duration ?? 1100);
    setText(
      refs.motionName,
      recent ? (visual.skill ?? MOTIONS[state] ?? '') : (MOTIONS[body?.state] ?? '대기'),
    );
    for (let i = 0; i < slots.length; i++) {
      const s = loadout?.[i],
        { button, name, cost } = slots[i];
      const cd = c.cooldowns?.get(s?.id) ?? 0;
      const passive = s?.shape === 'passive';
      const duration = c.noCooldown > 0 ? 0 : cd;
      button.disabled = !s || passive || duration > 0;
      setText(name, s?.name ?? '빈 슬롯');
      const effectiveCost = Math.ceil((s?.cost ?? 0) * (c.noCooldown > 0 ? 0.15 : 1));
      const hint = passive
        ? '패시브'
        : duration > 0
          ? duration.toFixed(1) + '초'
          : effectiveCost
            ? (c.resourceLabel ?? '자원') + ' ' + print(effectiveCost)
            : '';
      setText(cost, hint);
      const title = s
        ? s.name +
          (s.description ? ' · ' + s.description : '') +
          (s.cd ? ' · 재사용 ' + s.cd + '초' : '')
        : '빈 슬롯';
      if (button.title !== title) button.title = title;
    }
    const logs = (c.logs ?? []).slice(-30);
    const sig = JSON.stringify(logs);
    if (sig !== previousLogs) {
      previousLogs = sig;
      const atEnd = refs.logs.scrollTop + refs.logs.clientHeight >= refs.logs.scrollHeight - 4;
      refs.logs.replaceChildren(
        ...(logs.length ? logs : ['교전 또는 스킬을 선택하세요.']).map((text) => {
          const el = document.createElement('li');
          el.textContent = text;
          return el;
        }),
      );
      if (atEnd) refs.logs.scrollTop = refs.logs.scrollHeight;
    }
  }
  function loop(now) {
    if (!active) return;
    const c = lab.getController();
    if (c) stage.draw(c, lab.getPlayer(), lab.getTarget(), Date.now());
    if (now >= nextHud) {
      refresh();
      nextHud = now + 125;
    }
    frame = requestAnimationFrame(loop);
  }
  return {
    cast,
    syncConfig,
    setActive(on) {
      if (on === active) return;
      active = on;
      if (!on) {
        cancelAnimationFrame(frame);
        frame = 0;
        return;
      }
      nextHud = 0;
      refresh();
      frame = requestAnimationFrame(loop);
    },
  };
}
