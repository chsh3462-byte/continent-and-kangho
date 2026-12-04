import { RANKS } from './core/KnightTrial.js';
import { mageJobsData, SPIRITS } from './core/mageJobsData.js';

export function createProgressionPanel(engine, changed) {
  const dialog = document.createElement('dialog');
  dialog.className = 'progression-dialog';
  document.body.append(dialog);
  const element = (tag, text, parent = dialog) => {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  };
  function render() {
    dialog.replaceChildren();
    const header = element('div', '');
    header.className = 'progression-header';
    element('h2', '전직 · 계약', header);
    const close = element('button', '닫기', header);
    close.onclick = () => dialog.close();
    const progress = engine.progression;
    if (!progress) {
      element('p', '기사와 마법사 캐릭터의 전직 계보를 이용할 수 있습니다.');
      return;
    }
    const s = progress.s;
    element(
      'p',
      `${progress.name} · Lv.${s.level} / 150 · 전투 스탯 Lv.${engine.knight.statLevel}`,
    );
    element(
      'p',
      '사냥 기록은 캐릭터에 저장됩니다. 전직은 되돌릴 수 없으니 다음 계보를 확인하세요.',
    );
    const routes = element('section', '');
    element('h3', '다음 전직', routes);
    const options = progress.routes();
    if (!options.length)
      element(
        'p',
        s.rank === 'spirit'
          ? '정령술사는 2차 고정 직업입니다. 정령의 종류와 등급으로 성장합니다.'
          : '이 계열의 정점에 도달했습니다.',
        routes,
      );
    for (const [id, spec] of options) {
      const row = element('div', '', routes);
      row.className = 'promotion-row';
      element(
        'strong',
        spec.name + (spec.hidden || ['death', 'dullahan'].includes(id) ? ' · 히든' : ''),
        row,
      );
      const condition =
        spec.condition ||
        (id === 'archlich' ? '리치 상태로 몬스터 50마리 처치' : '이전 직업과 요구 레벨 충족');
      element('small', `Lv.${spec.level || s.level} · ${condition}`, row);
      const button = element('button', progress.canAdvance(id) ? '전직하기' : '조건 미충족', row);
      button.disabled = !progress.canAdvance(id);
      button.onclick = () => {
        // Recheck at the point of mutation; a stale open panel cannot bypass conditions.
        if (!progress.advance(id)) return;
        engine.knightField.configure({ statLevel: engine.knight.statLevel });
        engine.events.log(progress.name + ' 전직 완료');
        changed();
        render();
      };
    }
    const quests = element('section', '');
    element('h3', progress.job === 'mage' ? '계약과 성장' : '전직 의뢰', quests);
    const choice = (id, label = id, enabled = true) => {
      const button = element('button', label, quests);
      button.disabled = !enabled;
      button.onclick = () => {
        if (!progress.choose(id)) return;
        engine.knight.spiritType = s.spiritType;
        engine.knight.spiritGrade = progress.spiritGrade;
        engine.knight.refresh();
        engine.knight.syncVitals();
        engine.events.log(label);
        changed();
        render();
      };
    };
    if (progress.job === 'mage') {
      if (s.rank === 'spirit') {
        element(
          'p',
          `계약: ${progress.spiritName} · 유대 ${s.spiritBond} · 처치 30회마다 등급 상승 (최대 정령왕)`,
          quests,
        );
        element(
          'p',
          '불: 공격 · 물: 회복 · 바람: 이동 · 대지: 방어. 종류를 바꿔도 유대가 유지됩니다. 5번 기술로 소환하세요.',
          quests,
        );
        for (const [id, spirit] of Object.entries(SPIRITS))
          choice(id, spirit.name + ' 정령 계약', id !== s.spiritType);
      } else if (s.rank === 'lich')
        element(
          'p',
          `아크리치 각성: 영혼 ${s.souls} / 50. 리치로 처치한 몬스터만 집계됩니다.`,
          quests,
        );
      else
        element(
          'p',
          'Lv.4 → 30 → 80 → 150에 전직할 수 있습니다. 정령술사는 별도의 3·4차 전직이 없으며, 히든은 리치의 아크리치만 존재합니다.',
          quests,
        );
    } else {
      element(
        'p',
        `기초 토벌 ${Math.min(3, s.kills)}/3 · 성국 마족 토벌 ${s.holyKills}/10 · 마족 ${s.demons}/100 · 리치 ${s.liches}/50`,
        quests,
      );
      element(
        'p',
        `피격 ${Math.floor(s.damage)}/10,001 · 연속 생존 ${s.survived}/5 · 흡혈 ${s.drains}/5 · 마기 흡수 ${s.absorbs}/3`,
        quests,
      );
      if (s.rank === 'knight') {
        element(
          'p',
          '은빛 성채의 사절을 통해 소속을 정하세요. 선택한 소속의 2차 전직이 열립니다.',
          quests,
        );
        for (const place of ['성국', '무한 전쟁터', '이교도 은신처'])
          choice(place, place + ' 사절과 대화', s.location !== place);
      }
      if (s.rank === 'warlord') {
        element(
          'p',
          '숨겨진 드래곤을 토벌하면 용인화, 계약을 선택하면 용의 축복을 계승합니다. 한 번 결정하면 바꿀 수 없습니다.',
          quests,
        );
        choice('용의 축복', '드래곤과 계약', !s.dragon);
      }
      if (s.rank === 'black')
        choice('충성 맹세', '뱀파이어 토벌 후 충성 맹세', s.vampireKills > 0 && !s.oath);
      if (!progress.hidden && s.rank !== 'cadet') {
        element(
          'p',
          '아크리치의 제안: 수락 후 전쟁터 수문장을 토벌하면 데스나이트, 거부 후 아크리치의 방어 게이지를 20% 이하로 낮추면 듀라한의 길이 열립니다.',
          quests,
        );
        if (!s.offer) {
          choice('수락', '제안 수락');
          choice('거부', '제안 거부');
        } else
          element(
            'p',
            `제안 ${s.offer} · 시련 ${s.trial ? '완료' : '미완료'} · 아크리치 방어 ${Math.ceil(s.defense)}%`,
            quests,
          );
      }
      if (s.rank === 'inquisitor')
        element(
          'p',
          s.pure
            ? '순수 마족 경험치 기록 유지 중'
            : '다른 종족 경험치를 획득해 대심문관 조건을 잃었습니다.',
          quests,
        );
    }
    const book = element('details', '');
    element('summary', '전체 계보 보기', book);
    for (const [id, spec] of Object.entries(progress.job === 'mage' ? mageJobsData : RANKS)) {
      const parents =
        spec.parents?.map((key) => mageJobsData[key].name).join(' / ') ||
        RANKS[spec.parent]?.name ||
        (spec.parent === '*' ? '기사 계열' : '시작');
      element(
        'p',
        `${parents} → ${spec.name} · Lv.${spec.level}${id === 'spirit' ? ' · 2차 고정' : ''}`,
        book,
      );
    }
  }
  return {
    dialog,
    open() {
      render();
      if (!dialog.open) dialog.showModal();
    },
  };
}
