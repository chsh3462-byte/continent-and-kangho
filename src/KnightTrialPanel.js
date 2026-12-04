import { RANKS } from './core/KnightTrial.js';

const hiddenEvents = new Set(['accept', 'refuse', 'ordeal', 'breakArmor']);
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
};

export function createTrialPanel(trial, { onAction, onReset, onLeave }) {
  const dialog = document.createElement('dialog');
  dialog.id = 'knight-lab';
  dialog.setAttribute('aria-labelledby', 'trial-title');
  dialog.innerHTML = `
    <div class="dialog-title"><h2 id="trial-title">기사 전직 시험장</h2><button type="button" aria-label="필드로 돌아가기" class="close">×</button></div>
    <p>훈련 버튼으로 레벨과 전직 조건을 재현하세요. 시험 캐릭터는 별도로 저장됩니다.</p>
    <div class="trial-status"><strong></strong><span></span></div>
    <p class="trial-progress"></p>
    <div class="trial-tabs" aria-label="시험 항목"><button type="button">정규 전직</button><button type="button">히든 전직</button><button type="button">전체 계보</button></div>
    <div class="trial-content"></div>
    <p class="trial-feedback" role="status"></p>
    <div class="trial-footer"><button type="button" data-reset>새 시험 시작</button><button type="button" data-leave>일반 월드로</button><button type="button" data-field>필드에서 전투</button></div>`;
  document.body.append(dialog);
  let tab = 0;
  const content = dialog.querySelector('.trial-content');
  dialog.querySelector('.close').onclick = dialog.querySelector('[data-field]').onclick = () =>
    dialog.close();
  dialog.querySelector('[data-leave]').onclick = onLeave;
  dialog.querySelector('[data-reset]').onclick = () => {
    if (window.confirm('현재 시험 기록을 초기화하고 후보생으로 시작할까요?')) onReset();
  };
  dialog.addEventListener('close', () => document.getElementById('world').focus());
  const tabs = Array.from(dialog.querySelectorAll('.trial-tabs button'));
  tabs.forEach(
    (b, i) =>
      (b.onclick = () => {
        tab = i;
        render();
      }),
  );
  function render() {
    const s = trial.s;
    dialog.querySelector('.trial-status strong').textContent =
      'Lv. ' + s.level + '  ' + RANKS[s.rank].name;
    dialog.querySelector('.trial-status span').textContent = s.location;
    dialog.querySelector('.trial-progress').textContent = trial.details();
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === tab));
    content.replaceChildren();
    if (tab === 2) {
      const list = make('ol', '', 'trial-tree');
      for (const [id, r] of Object.entries(RANKS)) {
        if (id === 'cadet') continue;
        const li = make('li', '');
        li.append(
          make('b', r.name),
          make(
            'span',
            (r.level ? 'Lv.' + r.level : '레벨 고정') +
              ' · ' +
              (RANKS[r.parent]?.name ?? '기사 계열') +
              ' → ' +
              r.name,
          ),
          make('small', r.condition),
        );
        if (s.history.includes(id)) li.classList.add('achieved');
        list.append(li);
      }
      content.append(list);
      return;
    }
    const actions = trial.actions().filter((a) => hiddenEvents.has(a.id) === (tab === 1));
    if (actions.length) {
      content.append(make('h3', '모의 훈련'));
      const grid = make('div', '', 'trial-actions');
      for (const a of actions) {
        const b = make('button', a.label);
        b.type = 'button';
        b.disabled = !a.enabled;
        b.onclick = () => {
          onAction(a.id, false);
          render();
        };
        grid.append(b);
      }
      content.append(grid);
    }
    content.append(make('h3', tab === 0 ? '다음 전직' : '아크리치의 제안'));
    const routes = trial.routes().filter(([, r]) => (r.parent === '*') === (tab === 1));
    if (!routes.length)
      content.append(
        make(
          'p',
          s.rank === 'cadet'
            ? '기사 전직 후 히든 시험을 시작할 수 있습니다.'
            : '이 계보의 마지막 전직입니다. 필드에서 전투하거나 새 시험을 시작하세요.',
        ),
      );
    for (const [id, r] of routes) {
      const row = make('div', '', 'trial-route'),
        desc = make('div', '');
      desc.append(
        make('strong', r.name),
        make('span', (r.level ? 'Lv.' + r.level + ' · ' : '') + r.condition),
      );
      const b = make('button', r.auto ? '자동 전직' : '전직');
      b.type = 'button';
      b.disabled = !trial.canAdvance(id) || r.auto;
      b.setAttribute('aria-label', r.name + ' 전직');
      b.onclick = () => {
        onAction(id, true);
        render();
      };
      row.append(desc, b);
      content.append(row);
    }
  }
  return {
    dialog,
    render,
    open() {
      render();
      if (!dialog.open) dialog.showModal();
    },
    feedback(text) {
      dialog.querySelector('.trial-feedback').textContent = text;
    },
  };
}
