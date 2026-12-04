import { JobConditionChecker } from './JobConditionChecker.js';
// The source table leaves several thresholds open. These short values are for playtesting.
const satisfied = () => true;
const rank = (name, parent, level, condition, check = satisfied, auto = false) => ({
  name,
  parent,
  level,
  condition,
  check,
  auto,
});

export const RANKS = {
  cadet: rank('기사 후보생', null, 1, '기사 사관학교에서 시작'),
  knight: rank('기사', 'cadet', 4, '사관학교 기본 퀘스트 완료', (s) => s.basic),
  paladin: rank('성기사', 'knight', 30, '성국으로 이동', (s) => s.location === '성국'),
  templar: rank('템플러', 'paladin', 80, '성국 퀘스트 완료', (s) => s.holyQuest),
  crusader: rank('성전 기사단장', 'templar', 150, '템플러로 만렙 도달 시 자동 전직', satisfied, true),
  inquisitor: rank('단죄관', 'paladin', 80, '성국 퀘스트 완료', (s) => s.holyQuest),
  highInquisitor: rank(
    '대심문관',
    'inquisitor',
    150,
    '마족 100마리 처치 · 단죄관 전직 후 마족 경험치만으로 만렙',
    (s) => s.demons >= 100 && s.pure,
  ),
  warlord: rank('전쟁군주', 'knight', 30, '무한 전쟁터로 이동', (s) => s.location === '무한 전쟁터'),
  dragon: rank('드래곤 나이트', 'warlord', 80, '숨겨진 드래곤 토벌 또는 계약', (s) =>
    Boolean(s.dragon),
  ),
  dragonLord: rank('용기사단장', 'dragon', 150, '드래곤 나이트 육성 후 만렙 · 궁극기 계승'),
  juggernaut: rank(
    '저거너트',
    'warlord',
    80,
    'Lv.30~80 구간 누적 피격 피해 10,000 초과',
    (s) => s.damage > 10000,
  ),
  bastion: rank(
    '바스티온',
    'juggernaut',
    150,
    '방어 스킬 없이 보스 공격 5회 연속 생존 후 만렙',
    (s) => s.survived >= 5,
  ),
  black: rank(
    '흑기사',
    'knight',
    30,
    '이교도 히든 장소로 이동',
    (s) => s.location === '이교도 은신처',
  ),
  hell: rank('혈기사', 'black', 80, '뱀파이어 로드에게 충성 맹세', (s) => s.oath),
  blood: rank(
    '블러드 워든',
    'hell',
    150,
    '흡혈 5회 누적 후 만렙 도달 시 진화',
    (s) => s.drains >= 5,
    true,
  ),
  shadow: rank(
    '섀도우 나이트',
    'black',
    80,
    '마기 흡수 3회 달성 후 레벨업',
    (s) => s.absorbLevel > 0 && s.level > s.absorbLevel,
  ),
  phantom: rank(
    '팬텀 나이트',
    'shadow',
    150,
    '리치 50마리 처치로 전직권 획득 후 만렙',
    (s) => s.liches >= 50,
    true,
  ),
  death: rank(
    '데스나이트',
    '*',
    0,
    '아크리치 제안 수락 후 시련 완료',
    (s) => s.offer === '수락' && s.trial,
  ),
  dullahan: rank(
    '듀라한',
    '*',
    0,
    '아크리치 제안 거부 후 방어력 20% 이하',
    (s) => s.offer === '거부' && s.defense <= 20,
  ),
};

export const HIDDEN = ['death', 'dullahan'];
const holyRanks = ['paladin', 'templar', 'crusader', 'inquisitor', 'highInquisitor'];
const warRanks = ['warlord', 'dragon', 'dragonLord', 'juggernaut', 'bastion'];
export const initialState = () => ({
  rank: 'cadet',
  level: 1,
  location: '기사 사관학교',
  basic: false,
  holyQuest: false,
  dragon: '',
  damage: 0,
  demons: 0,
  pure: true,
  survived: 0,
  oath: false,
  drains: 0,
  absorbs: 0,
  absorbLevel: 0,
  liches: 0,
  offer: '',
  trial: false,
  defense: 100,
  revivals: 0,
  history: ['cadet'],
});
const action = (id, label, run, enabled = true) => ({ id, label, run, enabled });

export class KnightTrial {
  constructor(saved) {
    this.s = initialState();
    if (
      saved &&
      Object.hasOwn(RANKS, saved.rank) &&
      Number.isInteger(saved.level) &&
      saved.level >= 1 &&
      saved.level <= 150 &&
      Array.isArray(saved.history)
    ) {
      Object.assign(this.s, saved);
    }
  }
  get hidden() {
    return HIDDEN.includes(this.s.rank);
  }
  get holy() {
    return holyRanks.includes(this.s.rank);
  }
  get resource() {
    return this.holy
      ? '신성력'
      : this.s.rank === 'death'
        ? '영혼'
        : this.s.rank === 'dullahan'
          ? '마기'
          : 'MP';
  }
  get power() {
    if (this.s.rank === 'death') return 1.55;
    if (warRanks.includes(this.s.rank)) return 1.25;
    return this.s.history.length >= 3 ? 1.12 : 1;
  }
  get ultimate() {
    return ['dragon', 'dragonLord'].includes(this.s.rank) ? this.s.dragon : '';
  }
  get lifeSteal() {
    return ['hell', 'blood'].includes(this.s.rank);
  }
  get maxTrainingLevel() {
    const s = this.s;
    if (this.hidden) return s.level;
    if (
      (s.rank === 'juggernaut' && s.survived < 5) ||
      (s.rank === 'hell' && s.drains < 5) ||
      (s.rank === 'shadow' && s.liches < 50)
    )
      return 149;
    // Leave room to perform the level-up that completes Shadow Knight's requirement.
    if (s.rank === 'black' && s.absorbs < 3) return 149;
    return 150;
  }
  routes() {
    return Object.entries(RANKS).filter(
      ([, r]) =>
        r.parent === this.s.rank || (r.parent === '*' && this.s.rank !== 'cadet' && !this.hidden),
    );
  }
  canAdvance(id) {
    return JobConditionChecker.eligible(this.s, id, RANKS);
  }
  advance(id) {
    if (!this.canAdvance(id)) return false;
    this.s.rank = id;
    this.s.history.push(id);
    if (id === 'inquisitor') {
      this.s.pure = true;
      this.s.demons = 0;
    }
    if (this.routes().some(([key, r]) => r.auto && this.canAdvance(key))) this.autoAdvance();
    return true;
  }
  autoAdvance() {
    const next = this.routes().find(([id, r]) => r.auto && this.canAdvance(id));
    if (next) this.advance(next[0]);
  }
  levelTo(n, source = '훈련') {
    const s = this.s;
    if (this.hidden || n <= s.level) return;
    if (s.rank === 'inquisitor' && source !== '마족') s.pure = false;
    s.level = Math.max(s.level, Math.min(this.maxTrainingLevel, n));
    this.autoAdvance();
  }
  onDamage(amount) {
    if (this.s.rank === 'warlord' && this.s.level <= 80) this.s.damage += amount;
  }
  onDrain() {
    if (this.s.rank === 'hell') {
      this.s.drains++;
      this.autoAdvance();
    }
  }
  onGuard() {
    if (this.s.rank === 'juggernaut') this.s.survived = 0;
  }
  onAbsorb() {
    const s = this.s;
    if (s.rank === 'black' && ++s.absorbs === 3) s.absorbLevel = s.level;
  }
  actions() {
    const s = this.s,
      actions = [];
    const add = (...args) => actions.push(action(...args));
    // Keep third-tier entry at Lv.80 or above possible after absorption.
    const targets = { cadet: 4, knight: 30, paladin: 80, warlord: 80, black: 80 };
    const target = Math.min(targets[s.rank] ?? 150, this.maxTrainingLevel);
    if (!this.hidden && s.level < target && s.rank !== 'inquisitor') {
      add('train', 'Lv.' + target + '까지 훈련', () => this.levelTo(target));
    } else if (s.rank === 'black' && s.absorbLevel === s.level && s.level < 150) {
      add('train', '한 레벨 훈련', () => this.levelTo(s.level + 1));
    }
    switch (s.rank) {
      case 'cadet':
        add(
          'basic',
          '기본 퀘스트 완료',
          () => {
            s.basic = true;
          },
          !s.basic,
        );
        break;
      case 'knight':
        for (const place of ['성국', '무한 전쟁터', '이교도 은신처'])
          add(
            place,
            place + ' 이동',
            () => {
              s.location = place;
            },
            s.location !== place,
          );
        break;
      case 'paladin':
        add(
          'holyQuest',
          '성국 퀘스트 완료',
          () => {
            s.holyQuest = true;
          },
          !s.holyQuest,
        );
        break;
      case 'inquisitor':
        add('demons', '마족 25마리 토벌', () => {
          s.demons += 25;
          this.levelTo(s.level + 18, '마족');
        });
        break;
      case 'warlord':
        add(
          'slay',
          '드래곤 토벌 · 용인화',
          () => {
            s.dragon = '용인화';
          },
          !s.dragon,
        );
        add(
          'pact',
          '드래곤 계약 · 용의 축복',
          () => {
            s.dragon = '용의 축복';
          },
          !s.dragon,
        );
        add('damage', '피격 피해 +5,000', () => this.onDamage(5000), s.level <= 80);
        break;
      case 'juggernaut':
        add(
          'boss',
          '보스 공격 1회 생존',
          () => {
            s.survived++;
          },
          s.survived < 5,
        );
        add('guard', '방어 사용 · 연속 기록 초기화', () => this.onGuard(), s.survived > 0);
        break;
      case 'black':
        add(
          'oath',
          '뱀파이어 로드에게 맹세',
          () => {
            s.oath = true;
          },
          !s.oath,
        );
        add('absorb', '마기 흡수 1회', () => this.onAbsorb(), s.absorbs < 3);
        break;
      case 'hell':
        add('drain', '흡혈 1회', () => this.onDrain(), s.drains < 5);
        break;
      case 'shadow':
        add(
          'liches',
          '리치 10마리 토벌',
          () => {
            s.liches += 10;
          },
          s.liches < 50,
        );
        break;
    }
    if (!this.hidden && s.rank !== 'cadet') {
      if (!s.offer) {
        add('accept', '아크리치 제안 수락', () => {
          s.offer = '수락';
        });
        add('refuse', '아크리치 제안 거부', () => {
          s.offer = '거부';
        });
      } else if (s.offer === '수락')
        add(
          'ordeal',
          '아크리치 시련 완료',
          () => {
            s.trial = true;
          },
          !s.trial,
        );
      else
        add(
          'breakArmor',
          '방어력 20%까지 낮추기',
          () => {
            s.defense = 20;
          },
          s.defense > 20,
        );
    }
    return actions;
  }
  act(id) {
    const a = this.actions().find((a) => a.id === id && a.enabled);
    if (!a) return false;
    a.run();
    this.autoAdvance();
    return true;
  }
  details() {
    const s = this.s;
    if (this.hidden)
      return s.rank === 'dullahan'
        ? '레벨 고정 · 마기 사용 · 현재 ' + (Math.min(2, s.revivals) + 1) + ' / 3 페이즈'
        : '레벨 고정 · 타격과 처치로 임시 스탯 획득 · 중첩에 따라 소모 가속';
    const lines = [];
    if (this.holy) lines.push('교전 중 7번 기도로 신성력 충전');
    if (s.rank === 'inquisitor')
      lines.push('마족 ' + s.demons + '/100 · 마족 경험치만 획득 ' + (s.pure ? '유지' : '실패'));
    if (s.rank === 'warlord')
      lines.push('누적 피격 피해 ' + s.damage.toLocaleString() + ' / 10,000 초과');
    if (s.dragon) lines.push('선택한 궁극기 · ' + s.dragon);
    if (s.rank === 'juggernaut') lines.push('방어 없이 보스 공격 생존 ' + s.survived + '/5회');
    if (s.rank === 'hell') lines.push('흡혈 ' + s.drains + '/5회');
    if (s.rank === 'black')
      lines.push(
        '마기 흡수 ' + s.absorbs + '/3회' + (s.absorbLevel ? ' · 달성 레벨 ' + s.absorbLevel : ''),
      );
    if (s.rank === 'shadow') lines.push('리치 ' + s.liches + '/50마리');
    if (s.offer)
      lines.push(
        '아크리치 제안 ' + s.offer + (s.offer === '거부' ? ' · 방어력 ' + s.defense + '%' : ''),
      );
    return lines.join(' · ');
  }
}
