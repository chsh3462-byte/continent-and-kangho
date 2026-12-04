export const JOBS = {
  knight: {
    name: '기사',
    role: '검과 방패로 버티는 근접 전사',
    hp: 150,
    mp: 66,
    range: 31,
    power: 16,
    color: '#f4da8f',
    skills: ['방패 강타', '회전 베기', '철벽 수호', '돌진', '성광 참격'],
  },
  rogue: {
    name: '암살자',
    role: '은신과 치명타로 빈틈을 노리는 단검술사',
    hp: 105,
    mp: 86,
    range: 31,
    power: 17,
    color: '#dd9eda',
    skills: ['급소 찌르기', '칼날 폭풍', '그림자 은신', '그림자 걸음', '맹독 단검'],
  },
  mage: {
    name: '마법사',
    role: '원소 마법으로 넓은 범위를 공격하는 술사',
    hp: 92,
    mp: 144,
    range: 100,
    power: 15,
    color: '#f6a46c',
    skills: ['화염구', '유성 낙하', '마나 장벽', '점멸', '얼음 화살'],
  },
  priest: {
    name: '사제',
    role: '신성 마법으로 생명력을 회복하는 치유사',
    hp: 115,
    mp: 118,
    range: 85,
    power: 13,
    color: '#fff3ab',
    skills: ['빛의 낙인', '신성 파동', '치유의 빛', '순례자의 걸음', '심판의 빛'],
  },
  swordsman: {
    name: '검객',
    role: '검기와 발도로 적진을 가르는 검사',
    hp: 137,
    mp: 81,
    range: 41,
    power: 17,
    color: '#bcead6',
    skills: ['발도 참격', '검기 폭풍', '호신강기', '비연보', '월광 검기'],
  },
  shadow: {
    name: '자객',
    role: '경공과 독공을 다루는 암습의 대가',
    hp: 104,
    mp: 92,
    range: 35,
    power: 16,
    color: '#c1da74',
    skills: ['독침', '비도 난무', '은신술', '경공', '맹독 비수'],
  },
  taoist: {
    name: '도사',
    role: '부적과 뇌전으로 요물을 제압하는 술사',
    hp: 99,
    mp: 132,
    range: 96,
    power: 15,
    color: '#a8cfff',
    skills: ['파마 부적', '뇌전 폭우', '금강부', '축지', '낙뢰부'],
  },
  healer: {
    name: '의선',
    role: '기혈을 회복하고 기공으로 싸우는 의원',
    hp: 118,
    mp: 115,
    range: 82,
    power: 13,
    color: '#a1e3ac',
    skills: ['기공탄', '연화 파동', '기혈 회복', '유운보', '점혈'],
  },
};
export const EAST = ['swordsman', 'shadow', 'taoist', 'healer'];
export const WEST = ['knight', 'rogue', 'mage', 'priest'];
export const MONSTERS = {
  slime: { name: '초원 슬라임', east: '청옥 슬라임', hp: 48, damage: 5, xp: 18 },
  wolf: { name: '회색 늑대', east: '산늑대', hp: 74, damage: 8, xp: 28 },
  boar: { name: '숲 멧돼지', east: '산멧돼지', hp: 91, damage: 9, xp: 32 },
};
export const COST = [0, 7, 14, 12, 6, 10, 0, 0, 0, 0],
  CD = [0.65, 2.4, 4.6, 8, 3.5, 4, 15, 18, 4, 4];
export function slotNames(job) {
  return [
    '기본 공격',
    ...JOBS[job].skills,
    '집중',
    '거점 귀환',
    '체력 물약',
    EAST.includes(job) ? '내공 물약' : '마나 물약',
  ];
}
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function facing(dx, dy) {
  return (Math.round(Math.atan2(-dx, dy) / (Math.PI / 4)) + 8) % 8;
}
export function safeJob(id) {
  return Object.hasOwn(JOBS, id) ? id : 'knight';
}
