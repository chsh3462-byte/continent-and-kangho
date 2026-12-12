'use strict';
(()=>{
// Shared by the field, journal and host-side proximity checks.
const ADVANCEMENT_BALANCE = Object.freeze({
  elementalDamage: 100000,
  elementalChains: 30,
  arcaneKills: 100,
  soulFragments: 50,
  runeChains: 50,
  cursedKills: 100,
  lichSouls: 100,
  academyHits: 3,
  circuitHits: 10,
  bookPages: 3,
});
const SITES = {
  academy: {
    name: '마법 학원',
    description: '기초 마법 입문 · 연습 마력탄 3회 적중',
    x: 430,
    y: 310,
    color: '#9ebeff',
    kind: 'tower',
  },
  barracks: {
    name: '기사 사관학교',
    description: '기초 토벌 의뢰 · 몬스터 3마리 처치',
    x: 510,
    y: 315,
    color: '#e8c87b',
    kind: 'banner',
  },
  altar: {
    name: '원소의 제단',
    description: '원소 공명 · 마탑 시험 · 최종 진리',
    x: 590,
    y: 250,
    color: '#ffb47c',
    kind: 'altar',
  },
  forest: {
    name: '정령의 숲',
    description: '첫 교감 · 정령핵 계약 · 정령계 시련',
    x: 335,
    y: 245,
    color: '#92e9b4',
    kind: 'tree',
  },
  tower: {
    name: '부유 마도탑',
    description: '마력 회로 조율 · 고대 룬 석판',
    x: 590,
    y: 455,
    color: '#b1a6ff',
    kind: 'tower',
  },
  archive: {
    name: '금지된 서고',
    description: '금기 마도서 해독 · 어둠의 서약',
    x: 300,
    y: 440,
    color: '#ce8bdf',
    kind: 'tower',
  },
  graveyard: {
    name: '언데드 묘지',
    description: '망자의 영혼 파편 · 네크로맨서 의식',
    x: 420,
    y: 535,
    color: '#a8c7cf',
    kind: 'altar',
  },
  abyss: {
    name: '심연의 틈',
    description: '악마 계약 · 심연의 군주 시련',
    x: 780,
    y: 420,
    color: '#ed889f',
    kind: 'altar',
  },
  shrine: {
    name: '생명의 성소',
    description: '생명의 성물 · 필락테리 제작',
    x: 535,
    y: 195,
    color: '#fff0ab',
    kind: 'altar',
  },
  throne: {
    name: '아크리치의 왕좌',
    description: '초월 각성 · 기사 히든 의식',
    x: 235,
    y: 285,
    color: '#cfb2f4',
    kind: 'throne',
  },
  holy: {
    name: '성국',
    description: '성기사 계열 전직 · 성국 수호자',
    x: 640,
    y: 325,
    color: '#fff2b4',
    kind: 'banner',
  },
  battlefield: {
    name: '무한 전쟁터',
    description: '전쟁군주 계열 전직 · 용의 계약',
    x: 805,
    y: 510,
    color: '#e8a278',
    kind: 'banner',
  },
  hideout: {
    name: '이교도 은신처',
    description: '흑기사 계열 전직',
    x: 345,
    y: 530,
    color: '#b98fc9',
    kind: 'banner',
  },
  guild:{name:'도적 길드',description:'길드 시험 · 분과 의뢰 · 단검 실기',x:376,y:351,color:'#cba56e',kind:'banner'},
  darkSanctum:{name:'어둠의 성소',description:'나이트스토커의 그림자 시련',x:277,y:488,color:'#afa2df',kind:'altar'},
};
const KNIGHT_SITES = {
  knight: 'barracks',
  paladin: 'holy',
  templar: 'holy',
  crusader: 'holy',
  inquisitor: 'holy',
  highInquisitor: 'holy',
  warlord: 'battlefield',
  dragon: 'battlefield',
  dragonLord: 'battlefield',
  juggernaut: 'battlefield',
  bastion: 'battlefield',
  black: 'hideout',
  hell: 'hideout',
  blood: 'hideout',
  shadow: 'hideout',
  phantom: 'hideout',
  death: 'throne',
  dullahan: 'throne',
};
const MAGE_SITES = {
  mage: 'academy',
  elementalist: 'altar',
  spirit: 'forest',
  arcanist: 'tower',
  darkMage: 'archive',
  archmage: 'altar',
  elementalMaster: 'altar',
  sage: 'altar',
  runeMage: 'tower',
  runeMaster: 'tower',
  necromancer: 'graveyard',
  lich: 'shrine',
  warlock: 'abyss',
  demonContractor: 'abyss',
  archlich: 'throne',
};
// Each named field trial remains earned across saves and subsequent hub visits.
const WORLD_TRIALS = {
  knight: ['knightExam','1-2 · 수석 교관 가렌'], mage:['mageExam','1-3 · 시험관 그리모어'],
  paladin:['paladinExam','2-1 · 수호기사 발렌'], templar:['holyExam','2-4 · 심연의 공작 아자젤'],
  inquisitor:['holyExam','2-4 · 심연의 공작 아자젤'], warlord:['warlordExam','3-1 · 용병대장 크라토스'],
  dragon:['dragonChoice','3-3 · 이그니라크 토벌 또는 계약'], dragonLord:['dragonLordTrial','3-5 · 화염용왕 바하무트'],
  bastion:['bastionTrial','3-4 · 콜로서스에게 무방어 5타 생존'], black:['darkOath','6-1 · 대사제 말파스'],
  hell:['vampireOath','6-2 · 뱀파이어 로드 카밀라'], spirit:['spiritCommunion','4-1 · 실바누스'],
  arcanist:['arcaneTrial','5-1 · 아케인 가디언'],
  darkMage:['darkOath','6-1 · 대사제 말파스'], archmage:['archmageTrial','4-3 · 템페스타와 베히모스'],
  elementalMaster:['archmageTrial','4-3 · 템페스타와 베히모스'], runeMage:['runeTablet','5-2 · 에르메스'],
  sage:['truthTrial','5-3 · 메티스'], runeMaster:['runeMasterTrial','5-3 · 메티스'],
  necromancer:['necroRitual','6-3 · 대사령술사 네크로스'], demonContractor:['abyssTrial','6-4 · 아스모데우스'],
  lich:['phylactery','7-2 · 카르투스'], archlich:['archlichAwakening','일반 리치 영혼 100개를 모은 뒤 7-3 발라크 격파'],
  death:['valakAcceptedTrial','7-3 · 발라크 제안을 수락하고 시련 승리'],
  dullahan:['valakRefusedTrial','7-3 · 발라크 제안 거부 후 방어력 20% 이하로 생존'],
};
const rows = [
  ['apprentice', '견습 마법사', [], 1, '#b7c5e2', '마력탄', '마력 파동'],
  ['mage', '마법사', ['apprentice'], 4, '#99bafa', '화염구', '얼음 화살'],
  ['elementalist', '원소술사', ['mage'], 30, '#efad69', '불꽃 창', '원소 폭풍'],
  ['archmage', '아크메이지', ['elementalist'], 80, '#d694fb', '비전 유성', '천공 붕괴'],
  [
    'elementalMaster',
    '엘리멘탈 마스터',
    ['elementalist'],
    80,
    '#70e6cc',
    '사원소 창',
    '원소 대융합',
  ],
  ['sage', '대현자', ['archmage', 'elementalMaster'], 150, '#fff1b1', '현자의 빛', '만물의 조화'],
  ['spirit', '정령술사', ['mage'], 30, '#8ee6ac', '정령 화살', '정령왕의 숨결'],
  ['arcanist', '비전술사', ['mage'], 30, '#a3a6ff', '비전 화살', '마력 폭발'],
  ['runeMage', '룬마법사', ['arcanist'], 80, '#69c9f4', '룬의 창', '룬 결계'],
  ['runeMaster', '룬 마스터', ['runeMage'], 150, '#a4f4ff', '태초의 룬', '세계의 각인'],
  ['darkMage', '흑마법사', ['mage'], 30, '#c18ad4', '그림자 화살', '암흑 파동'],
  ['necromancer', '네크로맨서', ['darkMage'], 80, '#a7d699', '영혼 창', '망자의 행진'],
  ['lich', '리치', ['necromancer'], 150, '#8adde1', '죽음의 손길', '영혼 폭풍'],
  ['archlich', '아크리치', ['lich'], 150, '#e6bff8', '불멸의 낙인', '영원의 밤'],
  ['warlock', '워록', ['darkMage'], 80, '#ec8aab', '지옥불', '악마의 분노'],
  ['demonContractor', '악마 계약자', ['warlock'], 150, '#ff976d', '계약의 불꽃', '심연의 강림'],
];
const SPIRITS = {
  fire: { name: '불', color: '#ffad6b', atk: 0.12, def: 0, regen: 0, cores: 5 },
  water: { name: '물', color: '#78ceff', atk: 0, def: 0.04, regen: 0.006, cores: 5 },
  wind: { name: '바람', color: '#adf0c7', atk: 0.04, def: 0, regen: 0, speed: 0.05, cores: 5 },
  earth: { name: '땅', color: '#ddbc86', atk: 0, def: 0.16, regen: 0, cores: 5 },
  light: { name: '빛', color: '#fff3b6', atk: 0.04, def: 0.06, regen: 0.004, cores: 15 },
  dark: { name: '어둠', color: '#c797ef', atk: 0.1, def: 0, regen: 0, lifesteal: 0.02, cores: 15 },
};
const SPIRIT_GRADES = ['하급', '중급', '상급', '정령왕'];
const mageJobsData=Object.fromEntries(rows.map(([id,name,parents,level])=>[id,{name,parents,level}]));

// The book specifies milestone types but leaves the cumulative thresholds to balance.
const THIEF_BALANCE=Object.freeze({ambushes:8,bleedApplications:16,poisonDamage:2000,
  stealths:5,evades:8,hiddenAmbushes:18,hiddenEvades:20,hiddenCrits:24,hiddenPoison:4000,hiddenExecutions:3});
const B=THIEF_BALANCE;
const fourthThieves=['shadow_lord','one_strike_slayer','venom_avatar','illusion_master'];
const thiefMetrics=['ambushes','stealths','evades','crits','multiHits','bleedApplications','poisonDamage','executions','marksSpent','decoys'];
const thiefRules=[
  ['thief','도적',['adventurer'],4,'guild','길드 시험에서 연습용 파수 인형을 꺾으세요.','guildExam'],
  ['assassin','암살자',['thief'],30,'guild','길드의 밀서를 금지된 서고에 전달하고 길드에 보고하세요.','letterReport'],
  ['venomancer','맹독술사',['thief'],30,'guild','길드에서 시험 독약을 제조한 뒤 맹독 피해를 주고 제조 시험을 통과하세요.','venomExam'],
  ['trickster','트릭스터',['thief'],30,'guild','교란·함정 시험에서 미끼 분신을 사용하고 승리하세요.','trapExam'],
  ['nightblade','나이트블레이드',['assassin'],80,'guild','은신 기습 적중','', {ambushes:B.ambushes}],
  ['phantom_dagger','팬텀대거',['assassin'],80,'guild','길드의 연타·속도 시련에서 환영 연무를 적중하고 승리하세요.','speedExam'],
  ['bloodweaver','블러드위버',['venomancer'],80,'guild','단검으로 출혈 부여','',{bleedApplications:B.bleedApplications}],
  ['venomlord','베놈로드',['venomancer'],80,'guild','맹독 누적 피해','',{poisonDamage:B.poisonDamage}],
  ['shadowwalker','섀도우워커',['trickster'],80,'guild','은신·회피 시련','',{stealths:B.stealths,evades:B.evades}],
  ['shadow_lord','그림자 군주',['nightblade','shadowwalker'],150,'guild','해당 3차 직업으로 만렙을 달성하세요.'],
  ['one_strike_slayer','일격필살자',['phantom_dagger','nightblade'],150,'guild','해당 3차 직업으로 만렙을 달성하세요.'],
  ['venom_avatar','맹독의 화신',['bloodweaver','venomlord'],150,'guild','해당 3차 직업으로 만렙을 달성하세요.'],
  ['illusion_master','환술지배자',['trickster','shadowwalker'],150,'guild','트릭스터 또는 섀도우워커로 만렙을 달성하세요.'],
  ['nightstalker','나이트스토커',fourthThieves,150,'darkSanctum','그림자·회피 누적 후 어둠의 성소에서 밤의 시련 통과','nightTrial',{ambushes:B.hiddenAmbushes,evades:B.hiddenEvades}],
  ['abyssal_reaper','아비설 리퍼',['shadow_lord','one_strike_slayer','venom_avatar'],150,'abyss','치명·맹독·처형 누적 후 심연의 틈에서 금기 의식 완료','abyssRite',{crits:B.hiddenCrits,poisonDamage:B.hiddenPoison,executions:B.hiddenExecutions}]
];
const thiefJobsData=Object.freeze(Object.fromEntries(thiefRules.map(([id,name,parents,level,site,condition,trial='',metrics={}])=>
  [id,Object.freeze({name,parents,level,site,condition,trial,metrics,hidden:['nightstalker','abyssal_reaper'].includes(id)})])));
const metricNames={ambushes:'은신 기습',stealths:'은신 진입',evades:'회피',crits:'치명타',multiHits:'연타',bleedApplications:'출혈 부여',poisonDamage:'맹독 피해',executions:'처형',marksSpent:'표식 소모',decoys:'분신'};
const meetsThiefMetrics=(s,metrics)=>Object.entries(metrics).every(([k,n])=>s.thiefRecord[k]>=n);

// All progression paths, including field rewards and the training shortcuts, use these predicates.
class JobConditionChecker {
  static eligible(state, id, ranks) {
    const rule = ranks[id];
    if (!rule || ['death','dullahan'].includes(state.rank)) return false;
    const parent = rule.parent === '*' ? state.rank !== 'cadet' : state.rank === rule.parent;
    return parent && state.level >= rule.level && rule.check(state);
  }
  static kills(state, type) {
    if (state.rank === 'inquisitor') {
      if (type === 'demon') state.demons++;
      else if (state.level < 150) state.pure = false;
    }
    if (state.rank === 'shadow' && type === 'lich') state.liches++;

  }
  static bossHit(state, survived, guarded) {
    if (state.rank === 'juggernaut') state.survived = survived && !guarded ? state.survived + 1 : 0;
  }
}
const satisfied = () => true;
const rank = (name, parent, level, condition, check = satisfied, auto = false) => ({
  name,
  parent,
  level,
  condition,
  check,
  auto,
});

const RANKS = {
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
    '전쟁군주 누적 피격 피해 10,000 초과',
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
    '마기 흡수 3회 달성 후 레벨업 · Lv.150에서 3회째 흡수한 경우 다음 필드 전투에서 승리',
    (s) => s.absorbLevel > 0 && (s.level > s.absorbLevel ||
      (s.absorbLevel === 150 && s.cappedAbsorbVictory)),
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

const HIDDEN = ['death', 'dullahan'];
const holyRanks = ['paladin', 'templar', 'crusader', 'inquisitor', 'highInquisitor'];
const warRanks = ['warlord', 'dragon', 'dragonLord', 'juggernaut', 'bastion'];
const initialState = () => ({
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
  cappedAbsorbVictory: false,
  liches: 0,
  offer: '',
  trial: false,
  defense: 100,
  revivals: 0,
  history: ['cadet'],
});

class KnightTrial {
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
      this.s.pure = s.level < 150;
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
    if (this.s.rank === 'warlord') this.s.damage += amount;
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
}
const integer = (n, lo, hi, fallback = lo) =>
  Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : fallback;
const novice = { name: '모험가', level: 1 };
const elements = ['fire', 'ice', 'lightning'];
const mageConditions = {
  mage: (s) => s.academyDone,
  elementalist: (s) => s.resonanceDone,
  spirit: (s) => s.communionDone,
  arcanist: (s) => s.circuitDone,
  darkMage: (s) => s.darkOath,
  archmage: (s) =>
    Math.max(s.fireDamage, s.iceDamage, s.lightningDamage) >= ADVANCEMENT_BALANCE.elementalDamage &&
    s.archmageTrialDone,
  elementalMaster: (s) => s.elementalChains >= ADVANCEMENT_BALANCE.elementalChains,
  sage: (s) => s.truthDone,
  runeMage: (s) => s.runeTablet && s.arcaneKills >= ADVANCEMENT_BALANCE.arcaneKills,
  runeMaster: (s) => s.runeChains >= ADVANCEMENT_BALANCE.runeChains,
  necromancer: (s) => s.necroRitual,
  lich: (s) => s.phylactery,
  warlock: (s) => s.warlockPact,
  demonContractor: (s) => s.cursedKills >= ADVANCEMENT_BALANCE.cursedKills && s.abyssTrialDone,
  archlich: (s) => (s.lichSouls >= ADVANCEMENT_BALANCE.lichSouls && s.worldTrials.includes('archlichAwakening')) && s.awakened,
};
const MAGE_CONDITIONS = {
  mage: '학원 입문 의뢰 수락 → 연습 마력탄 3회 적중 → 학원에 보고',
  elementalist: '화염·빙결·번개 기초 마법 적중 후 원소 공명 시험 완료',
  spirit: '정령핵 3개로 정령의 숲에서 첫 교감 완료',
  arcanist: '마도탑 시험 수락 → 비전 마법 10회 적중 → 회로 조율 완료',
  darkMage: '망자·마족에게 얻은 금서 조각 3개 해독 및 어둠의 서약',
  archmage: '원소술사로 단일 원소 피해 100,000 + 마탑 시험 수호자 처치 및 보고',
  elementalMaster: '원소술사로 같은 적에게 화·빙·뇌 연쇄 30회 (같은 전투)',
  sage: '3차 원소 직업으로 만렙 + 제단 진리 시련 수호자 처치 및 보고',
  runeMage: '부유 마도탑의 고대 룬 석판 해독 + 비전술사 비전 처치 100회',
  runeMaster: '룬마법사로 서로 다른 룬 3개 연쇄 50회 + 만렙',
  necromancer: '묘지·심연의 망자 영혼 파편 50개 수집 및 의식',
  lich: '네크로맨서 만렙 → 생명의 성물 파괴 → 필락테리 제작',
  warlock: '심연 계약 의식에서 최대 체력·마력의 20% 봉헌',
  demonContractor: '워록의 저주 대상 처치 100회 + 심연의 군주 시련 및 만렙',
  archlich: '4차 리치로 일반 리치 영혼 100개를 모은 후 발라크 격파 + 왕좌 각성 의식',
};
class CharacterProgression extends KnightTrial {
  constructor(job, saved, level = 1) {
    super();
    const valid =
      saved &&
      (saved.rank === 'adventurer' || Object.hasOwn(thiefJobsData,saved.rank) ||
        Object.hasOwn(mageJobsData, saved.rank) ||
        Object.hasOwn(RANKS, saved.rank));
    const rank = valid
      ? saved.rank
      : job === 'adventurer'
        ? 'adventurer'
        : job === 'thief'
          ? level >= 4 ? 'thief' : 'adventurer'
        : job === 'mage'
          ? level >= 4
            ? 'mage'
            : 'apprentice'
          : level >= 4
            ? 'knight'
            : 'cadet';
    this.s = {
      ...this.s,
      rank,
      level: integer(level, 1, 150),
      history: [rank],
      kills: 0,
      holyKills: 0,
      souls: 0,
      spiritType: 'fire',
      spiritBond: 0,
      bosses: 0,
      dragonKills: 0,
      vampireKills: 0,
      archlichKills: 0,
      worldTrials: [],
      advancementVersion: 1,
      academyStarted: false,
      academyHits: 0,
      academyDone: false,
      barracksStarted: false,
      barracksKills: 0,
      fireHits: 0,
      iceHits: 0,
      lightningHits: 0,
      resonanceDone: false,
      communionDone: false,
      circuitStarted: false,
      circuitHits: 0,
      circuitDone: false,
      bookPages: 0,
      bookDecoded: false,
      darkOath: false,
      fireDamage: 0,
      iceDamage: 0,
      lightningDamage: 0,
      elementalChains: 0,
      archmageTrialStarted: false,
      archmageTrialKills: 0,
      archmageTrialDone: false,
      truthStarted: false,
      truthKills: 0,
      truthDone: false,
      sageLegacy: '',
      runeTablet: false,
      arcaneKills: 0,
      runeChains: 0,
      soulFragments: 0,
      necroRitual: false,
      relicDestroyed: false,
      phylactery: false,
      warlockPact: false,
      cursedKills: 0,
      abyssTrialStarted: false,
      abyssTrialKills: 0,
      abyssTrialDone: false,
      lichSouls: 0,
      holyGuardian: false,
      awakened: false,
      spiritCores: 0,
      spiritTrials: 0,
      spiritTrialStarted: false,
      spiritTrialKills: 0,
      spiritRank: 1,
      contracts: ['fire'],
    };
    if (valid) {
      for (const [key, value] of Object.entries(this.s)) {
        if (typeof value === 'number') this.s[key] = integer(saved[key], 0, 1000000000, value);
        else if (typeof value === 'boolean')
          this.s[key] = typeof saved[key] === 'boolean' ? saved[key] : value;
      }
      for (const key of ['location', 'dragon', 'offer', 'sageLegacy'])
        if (typeof saved[key] === 'string') this.s[key] = saved[key].slice(0, 40);
      this.s.worldTrials = [...new Set(Array.isArray(saved.worldTrials) ? saved.worldTrials.filter(id => typeof id === 'string').slice(0,100) : [])];
      this.s.history = Array.isArray(saved.history)
        ? saved.history
            .filter((id) => id === 'adventurer' || RANKS[id] || mageJobsData[id] || Object.hasOwn(thiefJobsData,id))
            .slice(-24)
        : [rank];
      this.s.spiritType = SPIRITS[saved.spiritType] ? saved.spiritType : 'fire';
      this.s.contracts = Array.isArray(saved.contracts)
        ? [...new Set(saved.contracts.filter((id) => SPIRITS[id]))]
        : ['fire'];
      if (!this.s.contracts.includes(this.s.spiritType)) this.s.contracts.push(this.s.spiritType);
      // Preserve a previously earned spirit grade, but stop kill-count auto upgrades.
      if (!saved.advancementVersion && rank === 'spirit')
        this.s.spiritRank = Math.min(4, 1 + Math.floor(this.s.spiritBond / 30));
    }
    this.s.advancementVersion = 1;
    this.s.thiefRecord=Object.fromEntries(thiefMetrics.map(k=>[k,integer(valid?saved.thiefRecord?.[k]:0,0,1e9)]));
    this.s.level = thiefJobsData[rank]?.hidden?150:integer(level, 1, 150);
    this.s.statLevel = integer(saved?.statLevel, 1, 200, 1);
    this.s.spiritRank = integer(this.s.spiritRank, 1, 4, 1);
    this.s.basic ||= !['cadet', 'adventurer'].includes(rank);
    this.syncJob();
  }
  syncJob() {
    this.job =
      this.s.rank === 'adventurer' ? 'adventurer' : thiefJobsData[this.s.rank] ? 'thief' : mageJobsData[this.s.rank] ? 'mage' : 'knight';
  }
  get name() {
    return this.s.rank === 'adventurer'
      ? novice.name
      : (thiefJobsData[this.s.rank] || mageJobsData[this.s.rank] || RANKS[this.s.rank]).name;
  }
  get hidden() {
    return !!thiefJobsData[this.s.rank]?.hidden || this.s.rank === 'archlich' || (this.job === 'knight' && super.hidden);
  }
  get maxTrainingLevel() {
    return this.hidden ? this.s.level : this.job === 'knight' ? super.maxTrainingLevel : 150;
  }
  get spiritGrade() {
    return this.s.spiritRank;
  }
  get spiritName() {
    return SPIRIT_GRADES[this.spiritGrade - 1] + ' ' + SPIRITS[this.s.spiritType].name + ' 정령';
  }
  routes() {
    if (this.job === 'adventurer')
      return [
        ['knight', RANKS.knight],
        ['mage', mageJobsData.mage],
        ['thief',thiefJobsData.thief],
      ];
    if(this.job==='thief')return Object.entries(thiefJobsData).filter(([,r])=>r.parents.includes(this.s.rank));
    return this.job === 'mage'
      ? Object.entries(mageJobsData).filter(([, r]) => r.parents.includes(this.s.rank))
      : super.routes();
  }
  siteFor(id) {
    return thiefJobsData[id]?.site || (mageJobsData[id] ? MAGE_SITES[id] : KNIGHT_SITES[id]);
  }
  condition(id) {
    const r=thiefJobsData[id];
    if(r)return [r.condition,...Object.entries(r.metrics).map(([k,n])=>metricNames[k]+' '+Math.min(n,this.s.thiefRecord[k])+'/'+n)].join(' · ');
    return [MAGE_CONDITIONS[id] || RANKS[id]?.condition, WORLD_TRIALS[id]?.[1]].filter(Boolean).join(' · ');
  }
  canAdvance(id, site) {
    if (site !== this.siteFor(id) || (WORLD_TRIALS[id] && !this.s.worldTrials.includes(WORLD_TRIALS[id][0]))) return false;
    const s = this.s;
    if(Object.hasOwn(thiefJobsData,id)){
      const r=thiefJobsData[id];
      return r.parents.includes(s.rank) && s.level>=r.level && (!r.trial || s.worldTrials.includes(r.trial)) && meetsThiefMetrics(s,r.metrics);
    }
    if (this.job === 'adventurer')
      return s.level >= 4 && (id === 'knight' ? s.basic : id === 'mage' && s.academyDone);
    if (this.job === 'knight') return super.canAdvance(id);
    const r = mageJobsData[id];
    return !!r && r.parents.includes(s.rank) && s.level >= r.level && !!mageConditions[id]?.(s);
  }
  advance(id, site) {
    if (!this.canAdvance(id, site)) return false;
    const s = this.s,
      previous = s.rank;
    if (id === 'sage') s.sageLegacy = previous;
    s.rank = id;
    s.history.push(id);
    this.syncJob();
    if (id === 'inquisitor') {
      s.pure = s.level < 150;
      s.demons = 0;
    }
    if (id === 'spirit') {
      s.contracts = ['fire'];
      s.spiritType = 'fire';
      s.spiritRank = 1;
    }
    return true;
  }
  autoAdvance() {
    if (this.job !== 'knight') return;
    const next=this.routes().find(([id,data])=>data.auto && this.canAdvance(id,this.siteFor(id)));
    if (next) this.advance(next[0],this.siteFor(next[0]));
  }
  recordSpell({ skill, damage = 0, chain = false, runeChain = false }) {
    const s = this.s;
    if (!(damage > 0)) return;
    if (s.academyStarted && skill.id === 'trainingBolt') s.academyHits++;
    if (this.job !== 'mage') return;
    if (s.rank === 'mage' && elements.includes(skill.element)) s[skill.element + 'Hits']++;
    if (s.rank === 'mage' && s.circuitStarted && skill.element === 'arcane') s.circuitHits++;
    if (s.rank === 'elementalist' && elements.includes(skill.element))
      s[skill.element + 'Damage'] += Math.floor(damage);
    if (s.rank === 'elementalist' && chain) s.elementalChains++;
    if (s.rank === 'runeMage' && runeChain) s.runeChains++;
  }
  recordThief(stats){
    if(this.job!=='thief' || !stats)return;
    for(const key of thiefMetrics)this.s.thiefRecord[key]=Math.min(1e9,this.s.thiefRecord[key]+integer(stats[key],0,1e9));
  }
  onKill(type, details = {}) {
    const s = this.s;
    s.kills++;
    if (type === 'boss') s.bosses++;
    if (type === 'dragon') s.dragonKills++;
    if (details.triggers?.includes('vampireOath')) s.vampireKills++;
    if (type === 'archlich') s.archlichKills++;
    if (this.job === 'adventurer' || s.rank === 'cadet') {
      if (s.barracksStarted && ++s.barracksKills >= 3) s.basic = true;
      return;
    }
    if (this.job === 'mage') {
      if (s.rank === 'spirit') s.spiritBond++;
      if (s.rank === 'arcanist' && details.element === 'arcane') s.arcaneKills++;
      if (s.rank === 'warlock' && details.cursed) s.cursedKills++;
      if (s.rank === 'lich' && details.rank === 'normal' && details.raceTags?.includes('LICH')) s.lichSouls++;
      if (s.rank === 'lich' && type === 'holyGuardian') s.holyGuardian = true;
      if (s.rank === 'elementalist' && s.archmageTrialStarted && details.triggers?.includes('archmageTrial'))
        s.archmageTrialKills++;
      if (
        ['archmage', 'elementalMaster'].includes(s.rank) &&
        s.truthStarted &&
        details.triggers?.includes('truthTrial')
      )
        s.truthKills++;
      if (s.rank === 'warlock' && s.abyssTrialStarted && details.triggers?.includes('abyssTrial')) s.abyssTrialKills++;
      if (s.rank === 'spirit' && s.spiritTrialStarted && details.triggers?.some(id => ['spiritKingTrial','archmageTrial','elementTrial','spiritCommunion'].includes(id)))
        s.spiritTrialKills++;
    } else {
      JobConditionChecker.kills(s, type);
      if (s.rank === 'paladin' && type === 'demon' && ++s.holyKills >= 10) s.holyQuest = true;

    }
  }
  questOptions() {
    const s = this.s,
      items = [];
    const add = (id, label, site, ready = true) => items.push({ id, label, site, ready });
    if(s.rank==='thief' && s.level>=30){
      const done=id=>s.worldTrials.includes(id);
      if(!done('letterTake'))add('letterTake','길드 밀서 받기 · 금지된 서고로 배달','guild');
      else if(!done('letterDeliver'))add('letterDeliver','봉인된 밀서를 사서에게 전달','archive');
      else if(!done('letterReport'))add('letterReport','사서의 수령인을 길드에 보고','guild');
      if(!done('venomBrew'))add('venomBrew','시험 독약 제조 · 길드 지급 약재 사용','guild');
    }
    if (['adventurer', 'apprentice'].includes(s.rank)) {
      if (!s.academyStarted) add('academyStart', '기초 마법 입문 의뢰 수락', 'academy');
      else if (!s.academyDone)
        add(
          'academyFinish',
          `입문 의뢰 보고 (${s.academyHits}/${ADVANCEMENT_BALANCE.academyHits})`,
          'academy',
          s.academyHits >= ADVANCEMENT_BALANCE.academyHits,
        );
    }
    if (['adventurer', 'cadet'].includes(s.rank) && !s.barracksStarted)
      add('barracksStart', '기초 토벌 의뢰 수락', 'barracks');
    if (s.rank === 'mage') {
      if (!s.resonanceDone)
        add(
          'resonance',
          '화·빙·뇌 원소 공명 시험 보고',
          'altar',
          elements.every((e) => s[e + 'Hits'] > 0),
        );
      if (!s.communionDone)
        add('communion', '첫 정령 교감 · 정령핵 3개', 'forest', s.spiritCores >= 3);
      if (!s.circuitStarted) add('circuitStart', '마력 회로 조율 시험 수락', 'tower');
      else if (!s.circuitDone)
        add(
          'circuitFinish',
          `비전 마법 적중 보고 (${s.circuitHits}/${ADVANCEMENT_BALANCE.circuitHits})`,
          'tower',
          s.circuitHits >= ADVANCEMENT_BALANCE.circuitHits,
        );
      if (!s.bookDecoded)
        add(
          'decodeBook',
          '금기 마도서 해독 · 금서 조각 3개',
          'archive',
          s.bookPages >= ADVANCEMENT_BALANCE.bookPages,
        );
      else if (!s.darkOath) add('darkOath', '어둠의 서약', 'archive');
    }
    if (s.rank === 'elementalist' && !s.archmageTrialDone) {
      if (!s.archmageTrialStarted)
        add(
          'archmageTrialStart',
          '원소 마탑 시험 수락',
          'altar',
          s.level >= 80 &&
            Math.max(s.fireDamage, s.iceDamage, s.lightningDamage) >= ADVANCEMENT_BALANCE.elementalDamage,
        );
      else add('archmageTrialFinish', '원소 수호자 토벌 보고', 'altar', s.archmageTrialKills > 0);
    }
    if (['archmage', 'elementalMaster'].includes(s.rank) && !s.truthDone) {
      if (!s.truthStarted) add('truthStart', '최종 진리 시련 수락', 'altar', s.level >= 150);
      else add('truthFinish', '원소 수호자 토벌 · 진리 보고', 'altar', s.truthKills > 0);
    }
    if (s.rank === 'arcanist' && !s.runeTablet)
      add('runeTablet', '고대 룬 석판 해독', 'tower', s.arcaneKills >= ADVANCEMENT_BALANCE.arcaneKills);
    if (s.rank === 'darkMage') {
      if (!s.necroRitual)
        add(
          'necroRitual',
          '네크로맨서 의식 · 영혼 파편 50개',
          'graveyard',
          s.level >= 80 && s.soulFragments >= ADVANCEMENT_BALANCE.soulFragments,
        );
      if (!s.warlockPact)
        add('warlockPact', '계약 의식 · 최대 체력/마력 20% 봉헌', 'abyss', s.level >= 80);
    }
    if (s.rank === 'necromancer') {
      if (!s.relicDestroyed)
        add('destroyRelic', '생명의 성물 파괴 (되돌릴 수 없음)', 'shrine', s.level >= 150);
      else if (!s.phylactery) add('phylactery', '영혼 성물함 제작', 'shrine', s.level >= 150);
    }
    if (s.rank === 'warlock' && !s.abyssTrialDone) {
      if (!s.abyssTrialStarted)
        add(
          'abyssTrialStart',
          '심연의 군주 시련 수락',
          'abyss',
          s.level >= 150 && s.cursedKills >= ADVANCEMENT_BALANCE.cursedKills,
        );
      else add('abyssTrialFinish', '심연의 군주 토벌 보고', 'abyss', s.abyssTrialKills > 0);
    }
    if (s.rank === 'lich' && !s.awakened)
      add(
        'awaken',
        '아크리치 각성 의식',
        'throne',
        s.level >= 150 && (s.lichSouls >= ADVANCEMENT_BALANCE.lichSouls && s.worldTrials.includes('archlichAwakening')),
      );
    if (s.rank === 'spirit') {
      for (const [id, spirit] of Object.entries(SPIRITS))
        if (id !== s.spiritType)
          add(
            id,
            s.contracts.includes(id)
              ? spirit.name + ' 정령 선택'
              : spirit.name + ' 추가 계약 · 정령핵 ' + spirit.cores + '개',
            'forest',
            s.contracts.includes(id) || (s.spiritCores >= spirit.cores && (!['light','dark'].includes(id) || s.worldTrials.includes('spiritKingTrial'))),
          );
      if (s.spiritRank < 4 && s.level >= [0,60,100,130][s.spiritRank]) {
        add(
          'spiritUpgrade',
          '정령 등급 진화 · 정령핵 ' + s.spiritRank * 20 + '개',
          'forest',
          s.spiritRank < 3 && s.spiritCores >= s.spiritRank * 20,
        );
        if (!s.spiritTrialStarted) add('spiritTrialStart', '정령계 시련 수락', 'forest');
        else
          add(
            'spiritTrialFinish',
            '정령 수호자 토벌 보고 · 등급 진화',
            'forest',
            s.spiritTrialKills > 0 && (s.spiritRank < 3 || s.worldTrials.includes('spiritKingTrial')),
          );
      }
    }
    return items;
  }
  choose(id, site, controller) {
    const s = this.s;
    const option = this.questOptions().find((q) => q.id === id);
    if (option) {
      if (!option.ready || option.site !== site) return false;
      if(['letterTake','letterDeliver','letterReport','venomBrew'].includes(id)){
        s.worldTrials.push(id);return true;
      }
      if (SPIRITS[id]) {
        if (!s.contracts.includes(id)) {
          s.spiritCores -= SPIRITS[id].cores;
          s.contracts.push(id);
        }
        s.spiritType = id;
        return true;
      }
      const flags = {
        academyStart: 'academyStarted',
        academyFinish: 'academyDone',
        barracksStart: 'barracksStarted',
        resonance: 'resonanceDone',
        communion: 'communionDone',
        circuitStart: 'circuitStarted',
        circuitFinish: 'circuitDone',
        decodeBook: 'bookDecoded',
        darkOath: 'darkOath',
        archmageTrialStart: 'archmageTrialStarted',
        archmageTrialFinish: 'archmageTrialDone',
        truthStart: 'truthStarted',
        truthFinish: 'truthDone',
        runeTablet: 'runeTablet',
        necroRitual: 'necroRitual',
        destroyRelic: 'relicDestroyed',
        phylactery: 'phylactery',
        warlockPact: 'warlockPact',
        abyssTrialStart: 'abyssTrialStarted',
        abyssTrialFinish: 'abyssTrialDone',
        awaken: 'awakened',
        spiritTrialStart: 'spiritTrialStarted',
      };
      if (id === 'warlockPact') {
        if (
          !controller ||
          controller.hp <= controller.maxHp * 0.2 ||
          controller.resource < controller.resourceMax * 0.2
        )
          return false;
        controller.hp -= controller.maxHp * 0.2;
        controller.resource -= controller.resourceMax * 0.2;
        controller.syncVitals();
      }
      if (id === 'communion') s.spiritCores -= 3;
      if (id === 'decodeBook') s.bookPages -= ADVANCEMENT_BALANCE.bookPages;
      if (id === 'necroRitual') s.soulFragments -= ADVANCEMENT_BALANCE.soulFragments;
      if (id === 'spiritUpgrade' || id === 'spiritTrialFinish') {
        if (id === 'spiritUpgrade') s.spiritCores -= s.spiritRank * 20;
        else {
          s.spiritTrials++;
          s.spiritTrialStarted = false;
          s.spiritTrialKills = 0;
        }
        s.spiritRank++;
        return true;
      }
      s[flags[id]] = true;
      return true;
    }
    if (this.job !== 'knight') return false;
    const places = { 성국: 'holy', '무한 전쟁터': 'battlefield', '이교도 은신처': 'hideout' };
    if (s.rank === 'knight' && places[id] === site) s.location = id;
    else if (s.rank === 'black' && id === '충성 맹세' && site === 'hideout' && s.vampireKills > 0)
      s.oath = true;
    else return false;
    return true;
  }
  actions() {
    return [];
  }
}

window.CaladorAdvancement = {CharacterProgression,RANKS,mageJobsData,thiefJobsData,THIEF_BALANCE,SPIRITS,SPIRIT_GRADES,SITES,KNIGHT_SITES,MAGE_SITES};
})();
