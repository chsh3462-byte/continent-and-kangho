// Initial balance values live here; the promotion graph follows the supplied design.
const spell = (id, name, coef, cost, cd, shape = 'single', extra = {}) => ({
  id,
  name,
  coef,
  cost,
  cd,
  shape,
  range: 110,
  ...extra,
});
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
export const SPIRITS = {
  fire: { name: '불', color: '#ffad6b', atk: 0.12, def: 0, regen: 0 },
  water: { name: '물', color: '#78ceff', atk: 0, def: 0.04, regen: 0.006 },
  wind: { name: '바람', color: '#adf0c7', atk: 0.04, def: 0, regen: 0, speed: 0.05 },
  earth: { name: '대지', color: '#ddbc86', atk: 0, def: 0.16, regen: 0 },
};
export const SPIRIT_GRADES = ['하급', '중급', '상급', '최상급', '정령왕'];
export const mageJobsData = Object.fromEntries(
  rows.map(([id, name, parents, level, color, attack, ultimate]) => {
    const tier = level >= 150 ? 4 : level >= 80 ? 3 : level >= 30 ? 2 : 1;
    const summoner = ['spirit', 'necromancer', 'lich', 'archlich', 'demonContractor'].includes(id);
    const skills = [
      spell(id + 'Bolt', attack, 1.8 + tier * 0.15, 12, 3),
      spell(id + 'Storm', ultimate + ' · 파동', 1.3 + tier * 0.2, 20, 7, 'area', { radius: 40 }),
      spell(id + 'Barrier', '마력 장벽', 0, 18, 14, 'self', {
        duration: 5,
        shieldHp: 0.18,
        buff: { damageReduction: 0.2 },
      }),
      summoner
        ? spell(
            'summon',
            id === 'spirit'
              ? '계약 정령 소환'
              : id === 'demonContractor'
                ? '계약 악마 소환'
                : '망자 소환',
            0,
            25,
            20,
            'self',
            { duration: 24 },
          )
        : spell(id + 'Rune', '마력 각인', 1, 15, 9, 'area', {
            radius: 40,
            duration: 5,
            debuff: { def: -0.2, slow: 0.25 },
          }),
      spell(id + 'Ultimate', ultimate, 3.6 + tier * 0.35, 45, 30, 'area', { radius: 58 }),
    ];
    return [
      id,
      {
        id,
        name,
        parents,
        level,
        tier,
        color,
        hidden: id === 'archlich',
        hpMultiplier: 0.74 + tier * 0.04,
        atkMultiplier: 1.2 + tier * 0.12,
        defMultiplier: 0.65,
        critRate: 0.06,
        armorPen: tier * 0.025,
        lifesteal: ['lich', 'archlich'].includes(id) ? 0.08 : 0,
        evasion: 0.02,
        resourceSystem: { type: 'mana', label: '마나', max: 150, maxMp: 150 },
        specialTraits: { parent: parents[0], minLevel: level },
        skills,
      },
    ];
  }),
);
export function mageLoadout(rank) {
  const job = mageJobsData[rank] || mageJobsData.apprentice;
  return [
    spell('basic', '마력탄', 1, 0, 0.8),
    ...job.skills.map((s, i) => (rank === 'apprentice' && i > 0 ? null : s)),
    spell('focus', '명상', 0, 0, 10, 'self', { restoreResource: 32 }),
    spell('recall', '거점 귀환', 0, 0, 18, 'self'),
    spell('hpPotion', '체력 물약', 0, 0, 4, 'self'),
    spell('resourcePotion', '마나 물약', 0, 0, 4, 'self'),
  ];
}
