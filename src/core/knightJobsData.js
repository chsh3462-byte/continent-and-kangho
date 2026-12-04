// Rates are fractions, coefficients are multiples of attack and times are seconds.
// Unspecified distances, costs, cooldowns and secondary effect amounts are tuning values.
export const GROWTH = {
  maxLevel: 150,
  maxStatLevel: 200,
  base: { hp: 500, atk: 20, def: 10 },
  level: { hp: 45, atk: 4.5, def: 3 },
  statLevel: { hp: 30, atk: 3.5, def: 2.5 },
};

const resources = {
  stamina: { type: 'stamina', label: '스태미나', max: 100, maxMp: 30 },
  sacredPower: { type: 'sacredPower', label: '신성력', max: 100, maxMp: 0 },
  rage: { type: 'rage', label: '분노', max: 100, maxMp: 0 },
  demonicEnergy: { type: 'demonicEnergy', label: '마기', max: 100, maxMp: 0 },
};

function skill(id, name, coef, cost, cd, shape, range, effects = {}) {
  return { id, name, coef, cost, cd, shape, range, duration: 0, ...effects };
}
function stance(id, name, cost, cd, duration, buff, effects = {}) {
  return skill(id, name, 0, cost, cd, 'self', 0, { duration, buff, ...effects });
}
function passive(id, name, passiveStats) {
  return skill(id, name, 0, 0, 0, 'passive', 0, { passiveStats });
}

const basic = skill('basic', '기본 공격', 1, 0, 0.65, 'single', 34);
const prayer = stance(
  'prayer',
  '기도',
  0,
  4,
  3,
  { resourceRegen: 12, hpRegen: 0.012 },
  { combatOnly: true, channel: true },
);
const focus = stance('focus', '집중', 0, 10, 0, {}, { restoreResource: 24 });
const recall = skill('recall', '거점 귀환', 0, 0, 18, 'self', 0);
const hpPotion = skill('hpPotion', '체력 물약', 0, 0, 4, 'self', 0);
const resourcePotion = skill('resourcePotion', '자원 물약', 0, 0, 4, 'self', 0);
const dragonBreath = skill('dragonBreath', '용왕의 숨결', 3.8, 10, 2.5, 'cone', 105, {
  element: 'fire',
  requiresBuff: 'trueDragonForm',
});

const form = stance('dragonForm', '용인화', 45, 32, 15, {
  atk: 0.55,
  atkSpeed: 0.35,
  fireBasicArea: true,
});
const blessing = stance('dragonBlessing', '용의 축복', 45, 32, 18, {
  atk: 0.35,
  def: 0.35,
  hp: 0.3,
  critDmg: 0.4,
  hpRegen: 0.02,
  resourceRegen: 3,
});
const trueForm = stance('trueDragonForm', '진·용인화', 55, 36, 15, {
  atk: 0.8,
  atkSpeed: 0.35,
  armorPen: 0.3,
  fireBasicArea: true,
  breath: true,
});
const trueBlessing = stance(
  'trueDragonBlessing',
  '진·용의 축복',
  55,
  36,
  18,
  {
    atk: 0.5,
    def: 0.5,
    hp: 0.5,
    damageReduction: 0.25,
    critDmg: 0.4,
    hpRegen: 0.02,
    resourceRegen: 3,
  },
  { shieldHp: 0.25 },
);

function trait(parent, minLevel, condition, mechanics, extra = {}) {
  return { parent, minLevel, condition, mechanics, levelLocked: false, automatic: false, ...extra };
}

function job(
  id,
  name,
  hpMultiplier,
  atkMultiplier,
  defMultiplier,
  resource,
  specialTraits,
  skills,
  ultimate,
  extras = {},
) {
  const statGrowth = {
    hpMultiplier,
    atkMultiplier,
    defMultiplier,
    armorPen: 0,
    critRate: 0,
    lifesteal: 0,
    evasion: 0,
    ...extras.stats,
  };
  return {
    id,
    name,
    baseStats: GROWTH.base,
    statGrowth,
    ...statGrowth,
    resourceSystem: resources[resource],
    specialTraits,
    skills,
    ultimate,
    ...(extras.routes ? { ultimates: extras.routes } : {}),
  };
}

export const knightJobsData = {
  knight: job(
    1,
    '기사',
    1.1,
    1.1,
    1.1,
    'stamina',
    trait('cadet', 4, '기사 사관학교 기본 퀘스트 완료', ['academyQuest', 'threeBranches']),
    [
      skill('heavyStrike', '강타', 1.5, 7, 2.4, 'single', 38),
      stance(
        'raiseShield',
        '방패 올리기',
        10,
        7,
        3,
        { damageReduction: 0.25, def: 0.15 },
        { guard: true },
      ),
    ],
    stance('resolve', '기사단의 결의', 30, 24, 10, { atk: 0.2, def: 0.2, hp: 0.15 }),
  ),

  paladin: job(
    2,
    '성기사',
    1.25,
    1.15,
    1.3,
    'sacredPower',
    trait('knight', 30, '성국으로 이동', ['noMana', 'combatPrayer']),
    [prayer, skill('holySlash', '성광 베기', 1.8, 25, 3, 'single', 43, { element: 'holy' })],
    stance(
      'sanctuary',
      '성역 선포',
      40,
      28,
      8,
      { def: 0.3, hpRegen: 0.03 },
      {
        allies: { def: 0.3, hpRegen: 0.03 },
        radius: 100,
      },
    ),
  ),

  templar: job(
    3,
    '템플러',
    1.45,
    1.25,
    1.55,
    'sacredPower',
    trait('paladin', 80, '성국 퀘스트 완료', ['barrier', 'fieldCommand', 'combatPrayer']),
    [
      stance('holyBarrier', '신성 방벽', 22, 9, 7, { def: 0.25 }, { shieldHp: 0.2, guard: true }),
      skill('lightFlurry', '빛의 연격', 2.2, 26, 4, 'area', 65, { element: 'holy' }),
    ],
    stance(
      'crusadeBanner',
      '성전의 깃발',
      45,
      30,
      12,
      { hp: 0.25, def: 0.4 },
      {
        debuff: { atk: -0.2 },
        radius: 100,
      },
    ),
  ),

  crusader: job(
    4,
    '성전 기사단장',
    1.75,
    1.45,
    1.85,
    'sacredPower',
    trait('templar', 150, '템플러로 만렙 도달', ['maxLevelPromotion', 'combatPrayer'], {
      automatic: true,
    }),
    [
      stance(
        'absoluteGuard',
        '절대 수호진',
        25,
        10,
        5,
        { damageReduction: 0.5, ccResist: 0.75 },
        { guard: true },
      ),
      skill('heavenStrike', '천상의 일격', 3.2, 30, 5, 'area', 72, {
        element: 'holy',
        debuff: { stun: 1.5 },
      }),
    ],
    stance(
      'immortalCrusader',
      '불멸의 성전사',
      50,
      32,
      15,
      { hp: 0.4, def: 0.6, resourceRegen: 12 },
      {
        healHp: 0.4,
      },
    ),
  ),

  inquisitor: job(
    5,
    '단죄관',
    1.3,
    1.45,
    1.3,
    'sacredPower',
    trait('paladin', 80, '성국 퀘스트 완료', ['brand', 'demonOnlyExperience', 'combatPrayer']),
    [
      skill('brand', '이단 낙인', 0, 12, 3, 'single', 86, {
        duration: 10,
        debuff: { def: -0.2, vulnerability: 0.15, brand: 1 },
        maxBrands: 3,
      }),
      skill('condemn', '단죄의 검', 2.6, 25, 4, 'single', 45, { element: 'holy', demonBonus: 0.3 }),
    ],
    skill('judgmentBolt', '심판의 낙뢰', 4.2, 45, 23, 'single', 115, {
      element: 'holy',
      armorPen: 0.4,
    }),
    { stats: { armorPen: 0.2 } },
  ),

  highInquisitor: job(
    6,
    '대심문관',
    1.45,
    1.75,
    1.45,
    'sacredPower',
    trait('inquisitor', 150, '마족 100마리 처치와 마족 경험치만으로 만렙 달성', [
      'pureDemonHunt',
      'execution',
      'combatPrayer',
    ]),
    [
      skill('purge', '죄악 청산', 3.8, 30, 4, 'single', 65, {
        element: 'holy',
        coefAtMaxBrands: 5.2,
        maxBrands: 3,
      }),
      skill('chains', '신벌의 사슬', 0, 18, 7, 'single', 92, {
        element: 'holy',
        duration: 4,
        debuff: { root: 2, dotCoef: 0.7 },
      }),
    ],
    stance('finalJudgment', '최후의 대심판', 50, 30, 12, {
      atk: 0.45,
      armorPen: 0.6,
      executeBelow: 0.3,
    }),
    { stats: { armorPen: 0.35 } },
  ),

  warlord: job(
    7,
    '전쟁군주',
    1.3,
    1.25,
    1.2,
    'rage',
    trait('knight', 30, '무한 전쟁터로 이동', ['battleMomentum', 'incomingDamageCounter']),
    [
      stance('warCry', '전장의 함성', 12, 10, 8, { atk: 0.2, moveSpeed: 0.15 }),
      skill('breakthrough', '돌파 강타', 2, 18, 4, 'area', 68, { dash: true }),
    ],
    stance('endlessFront', '무한 전선의 패기', 38, 26, 10, {
      atk: 0.3,
      hp: 0.15,
      knockbackImmune: true,
    }),
  ),

  dragon: job(
    8,
    '드래곤 나이트',
    1.45,
    1.55,
    1.35,
    'rage',
    trait('warlord', 80, '숨겨진 드래곤 토벌 또는 계약 퀘스트 완료', ['permanentDragonRoute']),
    [
      skill('lanceCharge', '용창 돌격', 2.6, 20, 4, 'line', 92, { dash: true }),
      stance(
        'flameScales',
        '화염 비늘 갑주',
        16,
        9,
        6,
        { def: 0.25, reflect: 0.25 },
        { guard: true },
      ),
    ],
    form,
    { routes: { slay: form, pact: blessing } },
  ),

  dragonLord: job(
    9,
    '용기사단장',
    1.65,
    1.85,
    1.5,
    'rage',
    trait('dragon', 150, '드래곤 나이트로 만렙 달성', ['inheritDragonRoute', 'dragonBreath']),
    [
      skill('wyvernDive', '비룡 강하', 4, 30, 5.5, 'area', 90, {
        dash: true,
        debuff: { airborne: 1, stun: 1 },
      }),
      stance(
        'dragonRoar',
        '용왕의 포효',
        20,
        10,
        8,
        { atk: 0.25 },
        {
          debuff: { atk: -0.25 },
          allies: { atk: 0.25 },
          radius: 100,
        },
      ),
    ],
    trueForm,
    { routes: { slay: trueForm, pact: trueBlessing } },
  ),

  juggernaut: job(
    10,
    '저거너트',
    1.75,
    1.25,
    1.7,
    'rage',
    trait('warlord', 80, '해당 레벨대 누적 피격 피해 10,000 초과', [
      'cumulativeDamage',
      'ironSkin',
      'unguardedBossHits',
    ]),
    [
      skill('crushCharge', '분쇄 돌진', 2.2, 18, 4.5, 'line', 66, {
        defScaling: 0.45,
        knockback: 16,
        dash: true,
      }),
      passive('steelSkin', '강철 피부', { hp: 0.2, critTakenReduction: 0.3 }),
    ],
    stance('giant', '불굴의 거인', 42, 28, 12, { hp: 0.35, def: 0.5, atkPerHit: 0.04 }),
  ),

  bastion: job(
    11,
    '바스티온',
    2.2,
    1.35,
    2.1,
    'rage',
    trait('juggernaut', 150, '방어 스킬 없이 보스 공격을 5회 맞고 생존', [
      'bossEndurance',
      'oneLethalGuard',
    ]),
    [
      stance(
        'anchor',
        '대지 고정',
        18,
        12,
        8,
        { damageReduction: 0.45, rooted: true },
        {
          guard: true,
          radius: 90,
          debuff: { taunt: 8 },
        },
      ),
      skill('fortressStrike', '요새 파쇄타', 3.5, 28, 7, 'single', 42, {
        scaling: 'currentHpPlusDef',
      }),
    ],
    stance('bastionWall', '난공불락의 성벽', 48, 32, 15, { hp: 0.5, def: 0.8, lastStandSeconds: 3 }),
  ),

  black: job(
    12,
    '흑기사',
    1.2,
    1.3,
    1.15,
    'demonicEnergy',
    trait('knight', 30, '이교도 은신처로 이동', ['demonicAbsorption', 'absorptionLevelUp']),
    [
      skill('absorb', '마기 흡수', 1.6, 0, 4, 'single', 65, {
        element: 'dark',
        onHitResource: 12,
        onHitHealHp: 0.03,
        absorption: true,
      }),
      skill('shadowStrike', '어둠의 일격', 1.95, 15, 3.2, 'single', 42, { element: 'dark' }),
    ],
    stance('darkVeil', '칠흑의 장막', 35, 24, 10, { atk: 0.25, evasion: 0.2, darkFollowupCoef: 0.3 }),
  ),

  hell: job(
    13,
    '혈기사',
    1.5,
    1.5,
    1.25,
    'demonicEnergy',
    trait('black', 80, '뱀파이어 로드에게 충성 맹세', ['vampireOath', 'lifestealEvolution']),
    [
      skill('bloodSlash', '피의 베기', 2.8, 10, 3.5, 'single', 46, { hpCost: 0.05, lifesteal: 0.25 }),
      stance('bloodArmor', '혈액 갑옷', 18, 10, 8, { overhealShieldCap: 0.25 }, { guard: true }),
    ],
    stance(
      'crimsonFeast',
      '진홍의 만찬',
      42,
      30,
      12,
      { atk: 0.4, lifesteal: 0.3, bleedAuraCoef: 0.45 },
      { radius: 72 },
    ),
    { stats: { lifesteal: 0.15 } },
  ),

  blood: job(
    14,
    '블러드 워든',
    1.8,
    1.8,
    1.4,
    'demonicEnergy',
    trait('hell', 150, '흡혈을 이어가며 만렙 달성', ['lifestealEvolution', 'missingHealthAttack'], {
      automatic: true,
    }),
    [
      skill('bloodLance', '혈왕의 창', 4.1, 22, 4.5, 'line', 100, {
        targetMaxHpRate: 0.025,
        lifesteal: 0.35,
      }),
      passive('bloodAwakening', '핏빛 각성', { missingHpAtk: 0.45 }),
    ],
    stance(
      'crimsonLord',
      '블러드 진화: 심홍의 군주',
      50,
      32,
      15,
      {
        hp: 0.4,
        atk: 0.6,
        freeHpCost: true,
        drainAuraCoef: 0.55,
      },
      { radius: 80 },
    ),
    { stats: { lifesteal: 0.25 } },
  ),

  shadow: job(
    15,
    '섀도우 나이트',
    1.25,
    1.6,
    1.2,
    'demonicEnergy',
    trait('black', 80, '마기 흡수 목표 달성 후 레벨업', ['absorbThenLevel', 'backAttack']),
    [
      skill('backstab', '그림자 습격', 2.7, 20, 4.5, 'single', 100, {
        teleportBehind: true,
        bonusCritRate: 0.25,
      }),
      skill('soulErosion', '영혼 잠식', 0, 0, 6, 'single', 82, {
        duration: 6,
        debuff: { atk: -0.2, def: -0.15 },
        onHitResource: 15,
        absorption: true,
      }),
    ],
    skill('shadowDance', '암영 분신난무', 1.4, 42, 24, 'single', 70, {
      element: 'dark',
      hits: 5,
      duration: 1.2,
      buff: { invulnerable: true },
    }),
    { stats: { critRate: 0.2 } },
  ),

  phantom: job(
    16,
    '팬텀 나이트',
    1.35,
    1.95,
    1.25,
    'demonicEnergy',
    trait(
      'shadow',
      150,
      '일반 또는 필드 보스 리치 50마리 처치 후 만렙',
      ['lichPromotionTicket', 'ghostEvasion'],
      { automatic: true },
    ),
    [
      skill('phantomSlash', '망령의 일섬', 4.5, 25, 4, 'single', 66, {
        element: 'dark',
        armorPen: 0.35,
      }),
      stance('ghostForm', '유령화', 20, 10, 3, { physicalEvasion: true, nextCrit: true }),
    ],
    stance('legion', '사령 군단의 밤', 46, 30, 15, {
      atk: 0.55,
      atkSpeed: 0.4,
      phantomStrikeRate: 0.5,
    }),
    { stats: { critRate: 0.3, evasion: 0.25 } },
  ),

  death: job(
    17,
    '데스나이트',
    1.65,
    1.85,
    1.55,
    'demonicEnergy',
    trait('*', 0, '아크리치 제안 수락 후 시련 완료', ['soulTheft', 'acceleratingDecay', 'summon'], {
      levelLocked: true,
    }),
    [
      skill('decayCurse', '부패의 저주', 0, 18, 7, 'area', 85, {
        duration: 6,
        element: 'dark',
        debuff: { atk: -0.25, def: -0.25, dotCoef: 0.5 },
      }),
      skill('summon', '망자 소환', 0, 25, 14, 'self', 0, {
        duration: 12,
        summon: { kind: 'skeleton', coef: 0.8, interval: 1.2 },
      }),
      skill('frostRune', '혹한의 룬검', 3.6, 22, 5, 'single', 67, {
        element: 'frostDark',
        duration: 4,
        debuff: { freeze: 1.5, slow: 0.45 },
      }),
    ],
    skill('soulHarvest', '사신의 영혼 수확', 5.5, 50, 28, 'area', 105, {
      element: 'dark',
      gainSouls: 15,
      duration: 10,
      buff: { soulDecayReduction: 0.5 },
    }),
  ),

  dullahan: job(
    18,
    '듀라한',
    1.6,
    1.75,
    1.65,
    'demonicEnergy',
    trait(
      '*',
      0,
      '아크리치 제안 거부 후 방어력 20% 이하',
      ['twoRevivals', 'rearHead', 'cooldownWindow'],
      {
        levelLocked: true,
        cooldownMultiplier: 0.6,
        phaseWindowSeconds: 60,
        phaseCostMultiplier: 0.2,
      },
    ),
    [
      skill('demonicSlash', '마기 참격', 3.4, 15, 3, 'single', 50, { element: 'dark' }),
      skill('guillotine', '단두대의 춤', 4.8, 24, 5, 'cone', 68, { hits: 4, totalCoef: true }),
    ],
    stance(
      'headlessScream',
      '목 없는 기사의 절규',
      30,
      26,
      8,
      { armorPen: 0.5 },
      {
        debuff: { fear: 3 },
        radius: 95,
        fillResource: true,
      },
    ),
  ),
};

export const knightJobsById = Object.fromEntries(
  Object.values(knightJobsData).map((entry) => [entry.id, entry]),
);

// Cadets have the same input layout with profession skills locked until the academy quest.
export function getLoadout(rank, dragonRoute = '') {
  const job = knightJobsData[rank];
  const skills = job?.skills || [];
  const pact = ['pact', 'contract', '용의 축복', '진·용의 축복', '계약'].includes(dragonRoute);
  const ultimate = job?.ultimates ? job.ultimates[pact ? 'pact' : 'slay'] : job?.ultimate;
  let extra = skills[2] || null;
  if (rank === 'dragonLord' && !pact) extra = dragonBreath;
  // Retain the mark on the final inquisitor so its stack-scaling attack is playable.
  if (rank === 'highInquisitor') extra = knightJobsData.inquisitor.skills[0];
  const utility = rank === 'blood' ? knightJobsData.hell.skills[0] : null;
  return [
    basic,
    skills[0] || null,
    skills[1] || null,
    extra,
    utility,
    ultimate || null,
    job?.resourceSystem.type === 'sacredPower' ? prayer : focus,
    recall,
    hpPotion,
    resourcePotion,
  ];
}
