// Frames are sampled at 20 fps. Combat timers run independently of visual hit-stop.
export const AnimState = Object.freeze({
  idle: 'idle',
  walk: 'walk',
  run: 'run',
  attack: 'attack',
  skill: 'skill',
  hurt: 'hurt',
  guard: 'guard',
  pray: 'pray',
  channel: 'channel',
  summon: 'summon',
  stealth: 'stealth',
  revive: 'revive',
  phaseShift: 'phaseShift',
  ultimate: 'ultimate',
});

function motion(state, pose, duration, ...effects) {
  return {
    state,
    pose,
    duration,
    effects,
    anticipation: 0.27,
    active: 0.54,
    hitStop: ['attack', 'ultimate'].includes(state) ? 48 : 0,
  };
}
const strike = (pose, ...fx) => motion('attack', pose, 720, ...fx);
const brace = (...fx) => motion('guard', 'brace', 930, ...fx);
const cast = (pose, ...fx) => motion('channel', pose, 950, ...fx);
const ultimate = (pose, ...fx) => motion('ultimate', pose, 1560, ...fx);
function visual(name, description, silhouette, colors, motionSet, phaseVisuals = {}) {
  const [helmet, weapon, shield, cloak, build] = silhouette.split(' ');
  const [dark, steel, light, cloth, trim, glow] = colors.split(' ').map((value) => '#' + value);
  return {
    name,
    appearance: {
      description,
      helmet,
      weapon,
      shield,
      cloak,
      build,
      palette: { dark, steel, light, cloth, trim, glow },
    },
    motionSet,
    vfxSet: Object.fromEntries(Object.entries(motionSet).map(([key, m]) => [key, m.effects])),
    phaseVisuals,
  };
}
export const knightVisualSpecs = {
  knight: visual(
    '기사',
    '철제 반투구와 판금 흉갑, 짧은 청색 망토와 원형 방패',
    'open sword round short regular',
    '354451 748792 b8c7c2 385f82 c9ae6f d7f6ff',
    {
      강타: strike('overhead', 'arc'),
      '방패 올리기': brace('guardRing'),
      '기사단의 결의': ultimate('salute', 'rune', 'ascend'),
    },
  ),
  paladin: visual(
    '성기사',
    '금장 백은 갑옷, 십자 문양 방패와 백금 망토',
    'crested longsword cross mantle regular',
    '635e55 b3b4a9 f2ead3 b9a880 e8bf6e fff4b6',
    {
      기도: motion('pray', 'kneel', 1400, 'rune', 'ascend'),
      '성광 베기': strike('sweep', 'arc', 'cross'),
      '성역 선포': ultimate('plant', 'rune', 'dome'),
    },
  ),
  templar: visual(
    '템플러',
    '두꺼운 성전 판금과 성휘 견갑, 백색 서코트와 타워 실드',
    'great sword tower surcoat broad',
    '525b67 a2afae dedecb c6c6ac d5b661 ffed9a',
    {
      '신성 방벽': brace('dome'),
      '빛의 연격': strike('combo', 'multiArc', 'ripple'),
      '성전의 깃발': ultimate('plant', 'banner', 'rune'),
    },
  ),
  crusader: visual(
    '성전 기사단장',
    '날개 왕관 투구와 금장 풀플레이트, 성검과 긴 성휘 망토',
    'wingcrown holyblade tower royal broad',
    '72613c c8aa68 ffeab9 d4cbb3 f3cf65 fff5c7',
    {
      '절대 수호진': motion('guard', 'spread', 1050, 'rune', 'dome'),
      '천상의 일격': strike('overhead', 'lightning', 'ripple'),
      '불멸의 성전사': ultimate('salute', 'pillar', 'skySeal', 'ascend'),
    },
  ),
  inquisitor: visual(
    '단죄관',
    '날개 칼라의 청회색 중갑과 뾰족한 십자가형 심판검',
    'visor greatsword none collar regular',
    '3b4457 768398 acb7bf 435675 bba773 f9cc9d',
    {
      '이단 낙인': cast('point', 'brand'),
      '단죄의 검': strike('leap', 'judgment', 'ripple'),
      '심판의 낙뢰': ultimate('point', 'brand', 'lightning'),
    },
  ),
  highInquisitor: visual(
    '대심문관',
    '붉은 금장 스톨, 후광과 날개 장식, 거대한 심판검',
    'mitre judgeblade none halo broad',
    '51414a 95878a d7c6af 9f4542 e2b573 ffb79b',
    {
      '죄악 청산': strike('combo', 'brand', 'multiArc'),
      '신벌의 사슬': cast('spread', 'chains'),
      '최후의 대심판': ultimate('plant', 'judgment', 'brand', 'detonate'),
    },
  ),
  warlord: visual(
    '전쟁군주',
    '긁힌 붉은 철갑, 붉은 깃털과 도끼날 전투검',
    'plume cleaver buckler torn broad',
    '503d3d 947269 c3977d 9b483b c48a53 ff9f6a',
    {
      '전장의 함성': cast('roar', 'roar', 'sparks'),
      '돌파 강타': strike('dash', 'speed', 'dust'),
      '무한 전선의 패기': ultimate('roar', 'banner', 'roar'),
    },
  ),
  dragon: visual(
    '드래곤 나이트',
    '용린 건틀릿과 뿔 투구, 붉은 용문장 망토와 드래곤 랜스',
    'horns lance scale scaled regular',
    '523f39 98634e d2986a 923c36 c4a356 ffab62',
    {
      '용창 돌격': strike('thrust', 'speed', 'lance'),
      '화염 비늘 갑주': brace('flame', 'scales'),
      용인화: ultimate('roar', 'flame', 'ripple'),
      '용의 축복': ultimate('salute', 'blessing', 'pillar'),
    },
    {
      용인화: { form: 'drake', aura: 'flame' },
      '용의 축복': { form: 'blessed', aura: 'blessing' },
    },
  ),
  dragonLord: visual(
    '용기사단장',
    '용왕의 뿔 투구와 용익 장식, 대형 용살창',
    'dragoncrown dragonspear scale wings broad',
    '554337 b58a59 e8be80 a7533e e4bd61 ffbb7b',
    {
      '비룡 강하': strike('leap', 'ripple', 'dust'),
      '용왕의 포효': cast('roar', 'roar', 'flame'),
      '진·용인화': ultimate('roar', 'dragon', 'flame', 'storm'),
      '진·용의 축복': ultimate('salute', 'dragon', 'blessing', 'storm'),
    },
    {
      용인화: { form: 'drake', aura: 'flame' },
      '용의 축복': { form: 'blessed', aura: 'blessing' },
    },
  ),
  juggernaut: visual(
    '저거너트',
    '초중갑과 겹겹이 쌓인 거대 견갑, 전투 망치와 중방패',
    'slit hammer slab short heavy',
    '424d51 717d7b acb0a1 535e58 a5a078 f4ce8d',
    {
      '분쇄 돌진': strike('dash', 'dust', 'ripple'),
      '강철 피부': brace('scales', 'sparks'),
      '불굴의 거인': ultimate('brace', 'pillar', 'ripple'),
    },
  ),
  bastion: visual(
    '바스티온',
    '성벽 여장을 닮은 요새 중갑, 성채 방패에 새긴 왕실 문장',
    'battlement maul fort fortress heavy',
    '414b4d 737e76 a9b49d 54645d b4a374 ddd39c',
    {
      '대지 고정': brace('fracture', 'ripple'),
      '요새 파쇄타': strike('slam', 'fracture', 'dust'),
      '난공불락의 성벽': ultimate('brace', 'walls', 'rune'),
    },
  ),
  black: visual(
    '흑기사',
    '자주빛 트림의 흑철 갑옷, 흑검과 어두운 망토',
    'barbed darkblade kite torn regular',
    '272831 4b475b 80718a 45364e 977698 be86e0',
    {
      '마기 흡수': cast('reach', 'drain'),
      '어둠의 일격': strike('low', 'arc', 'smoke'),
      '칠흑의 장막': ultimate('spread', 'smoke', 'rune'),
    },
  ),
  hell: visual(
    '혈기사',
    '가시 돋은 흑색·핏빛 갑옷, 찢어진 박쥐 망토와 혈검',
    'fang bloodblade spikes bat regular',
    '302831 6c4350 a46973 762e41 ba686d ff8192',
    {
      '피의 베기': strike('sweep', 'arc', 'drain'),
      '혈액 갑옷': brace('bloodMist', 'dome'),
      '진홍의 만찬': ultimate('spread', 'bloodMist', 'bloodflower', 'drain'),
    },
  ),
  blood: visual(
    '블러드 워든',
    '혈왕관과 핏빛 결정 대검, 길게 늘어지는 진홍 망토',
    'bloodcrown crystalblade none royal broad',
    '382a38 7a4653 bd7078 8c3547 db7f83 ff8c9c',
    {
      '혈왕의 창': strike('thrust', 'lance', 'drain'),
      '핏빛 각성': cast('roar', 'bloodMist', 'ascend'),
      '블러드 진화: 심홍의 군주': ultimate('spread', 'bloodflower', 'flame', 'ripple'),
    },
  ),
  shadow: visual(
    '섀도우 나이트',
    '눈매를 가리는 두건, 경량 흑갑과 그림자 천, 날렵한 검',
    'hood rapier none scarf light',
    '282b38 48465b 74718b 393747 8973a3 b49bdc',
    {
      '그림자 습격': motion('stealth', 'dash', 820, 'ghosts', 'arc'),
      '영혼 잠식': cast('reach', 'tendrils', 'drain'),
      '암영 분신난무': ultimate('combo', 'ghosts', 'multiArc'),
    },
  ),
  phantom: visual(
    '팬텀 나이트',
    '부유하는 반투명 망령 갑주와 푸른 영혼 불꽃의 검',
    'wraith spiritblade none ghost light',
    '303949 526876 8ca6a8 50576d 9b98c0 9ae4f5',
    {
      '망령의 일섬': strike('dash', 'speed', 'arc'),
      유령화: motion('stealth', 'float', 970, 'ghosts', 'smoke'),
      '사령 군단의 밤': ultimate('spread', 'legion', 'multiArc'),
    },
  ),
  death: visual(
    '데스나이트',
    '골격 모티프의 칠흑 장갑, 빛나는 냉기 룬 대검과 사신 망토',
    'skull runeblade none reaper broad',
    '262e3b 465565 83919b 383847 9aa9a8 80cfe9',
    {
      '부패의 저주': cast('spread', 'rune', 'tendrils'),
      '망자 소환': motion('summon', 'plant', 1100, 'summonCircle', 'ascend'),
      '혹한의 룬검': strike('overhead', 'ice', 'arc'),
      '영혼 강탈': cast('reach', 'drain', 'souls'),
      '사신의 영혼 수확': ultimate('sweep', 'souls', 'skySeal', 'drain'),
    },
    { stack: { aura: 'souls', rate: 'tempStatLevel' } },
  ),
  dullahan: visual(
    '듀라한',
    '목에서 마기가 피어나는 목 없는 기사, 무거운 저주갑과 마검·방패',
    'headless curseblade kite torn broad',
    '2f303b 51495c 8c798b 4e3644 a07881 dc8caa',
    {
      '마기 참격': strike('sweep', 'arc', 'smoke'),
      '단두대의 춤': strike('combo', 'multiArc', 'speed'),
      '목 없는 기사의 절규': ultimate('roar', 'roar', 'tendrils', 'storm'),
    },
    {
      1: { form: 'headless', aura: 'mist' },
      2: { form: 'frenzy', aura: 'flame' },
      3: { form: 'severed', aura: 'storm' },
    },
  ),
};
