import type { BodyDeck, BodyFig, BodyStep, BreathFig } from './bodyDecks'

/**
 * 호흡계 묶음 (2026-12-31). OpenStax Anatomy and Physiology 2e 22.1 · 22.3~22.6, 유럽호흡기학회 안내문(Breathe 2016)과 대조. 문장 · 그림은 새로 만듦.
 * 숫자를 고치거나 더할 때는 tests/breathNerveDeck.test.ts의 표부터.
 */
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })
const path = (on: 1 | 2 | 3): BodyFig => ({ kind: 'airPath', on })
const pump = (on: 'in' | 'out'): BodyFig => ({ kind: 'airPump', on })
const swap = (at: 'lung' | 'muscle', on: 'o2' | 'co2'): BodyFig => ({ kind: 'gasSwap', at, on })
const rows = (r: readonly (readonly [string, string])[], on: number): BodyFig => ({ kind: 'rows', rows: r, on })

const LEAFLET = 'Breathe 2016 안내문 (유럽호흡기학회)'
/** 압력 mmHg [산소, 이산화탄소] (OpenStax 22.4). 근육의 산소는 활발한 근육(22.5), 이산화탄소 값은 원문에 없어 비움 */
export const GAS: Record<Extract<BreathFig, { kind: 'gasSwap' }>['at'], { out: [number, number | null]; blood: [number, number | null] }> = {
  lung: { out: [104, 40], blood: [40, 45] },
  muscle: { out: [20, null], blood: [100, null] },
}
const HEME = [['바다 높이', 98], ['약 5,800m', 67]] as const
const heme = (n: number): BodyFig => ({ kind: 'energyBars', bars: HEME, on: n, names: ['산소와 결합', '빈 자리'], text: '피 속 헤모글로빈' })
const CONTROL = [
  ['이산화탄소가 는다', '피가 산성 쪽으로 간다'],
  ['뇌줄기가 알아챈다', '호흡 중추가 있는 곳'],
  ['더 깊고 빠르게', '이산화탄소를 내보낸다'],
] as const
const START = [
  ['시작하자마자', '숨이 곧바로 늘어난다'],
  ['신경이 먼저', '움직이려는 마음과 관절 신호'],
  ['끝나면 뚝', '신호가 멈추면 바로 준다'],
] as const
const TRAIN = [
  ['근육이 효율적으로', '같은 운동에 산소를 덜 쓴다'],
  ['이산화탄소도 덜', '내보낼 것이 줄어든다'],
  ['숨이 덜 찬다', '같은 빠르기가 편해진다'],
] as const
const TRY = [
  ['앉아서 잰다', '30초 세고 두 배'],
  ['1분 달린다', '끝나자마자 다시 잰다'],
  ['2분 뒤 또', '얼마나 돌아왔나'],
] as const

export const BREATH: BodyDeck = {
  id: 'breath',
  name: '호흡계',
  summary: '숨 쉬는 원리와 산소의 길',
  cover: path(3),
  standards: ['[12스의01-01]', '[12스의02-01]', '[12스과02-02]'],
  scenes: [
    {
      title: '공기가 가는 길',
      flow: true,
      steps: [step('기관', '코와 입에서 내려온다', path(1)), step('기관지', '양쪽 폐로 갈라진다', path(2)), step('폐포', '여기서 기체를 바꾼다', path(3))],
      notes: [
        '공기는 코나 입으로 들어와 기관을 지나요. 코를 지나는 동안 먼지가 걸러지고 따뜻하고 촉촉해져요.',
        '기관은 두 기관지로 갈라지고, 폐 안에서 점점 가는 세기관지로 나뉘어요.',
        '맨 끝에 작은 공기 주머니인 폐포(허파꽈리)가 있어요. 지름이 약 0.2mm예요.',
        '산소가 피로 들어가는 곳은 폐포예요. 기관과 기관지는 공기가 지나가는 길이에요.',
        '폐포가 아주 많아서 공기와 피가 만나는 넓이가 커져요.',
      ],
      ref: 'OpenStax 22.1',
    },
    {
      title: '숨은 어떻게 들어올까',
      steps: [step('들숨', '가로막이 내려간다', pump('in')), step('날숨', '가로막이 풀린다', pump('out'))],
      notes: [
        '먼저 물어보세요. "폐에는 근육이 있어서 스스로 부풀까요?" 폐는 스스로 부풀지 못해요. 가슴 공간이 넓어지면 따라 넓어져요.',
        '숨을 들이마실 때 가로막(횡격막)이 수축해 내려가고, 갈비뼈 사이 근육이 가슴을 넓혀요.',
        '공간이 넓어지면 폐 안의 압력이 바깥보다 낮아져요. 공기는 압력이 높은 쪽에서 낮은 쪽으로 가므로 안으로 들어와요.',
        '편안한 날숨은 근육이 풀리고 폐가 제 크기로 돌아가며 저절로 일어나요.',
        '운동할 때 세게 내쉬는 숨에는 배 근육도 힘을 보태요.',
        '그림은 병 속 풍선 모형이에요. 풍선이 폐, 아래 막이 가로막이에요. 실제 몸의 모양은 아니에요.',
      ],
      ref: 'OpenStax 22.3',
    },
    {
      title: '폐포에서 바꾼다',
      steps: [step('산소', '폐포에서 피로', swap('lung', 'o2')), step('이산화탄소', '피에서 폐포로', swap('lung', 'co2'))],
      notes: [
        '기체는 그 기체의 압력이 높은 쪽에서 낮은 쪽으로 스며들어요. 이것을 확산이라고 해요.',
        '산소의 압력은 폐포 약 104, 폐로 온 피 약 40mmHg예요. 그래서 산소가 피로 들어가요.',
        '이산화탄소는 피가 약 45, 폐포가 약 40mmHg예요. 그래서 폐포로 나와요.',
        '차이가 5뿐이어도 괜찮아요. 이산화탄소는 피에 훨씬 잘 녹아서 충분히 오가요.',
        '폐포와 모세혈관 사이의 막은 두께가 약 0.0005mm예요. 아주 얇아서 빨리 지나가요.',
      ],
      ref: 'OpenStax 22.1 · 22.4',
    },
    {
      title: '근육에서 내려놓는다',
      steps: [step('산소', '피에서 근육으로', swap('muscle', 'o2')), step('이산화탄소', '근육에서 피로', swap('muscle', 'co2'))],
      notes: [
        '근육에서는 방향이 반대예요. 산소는 피에서 근육으로, 이산화탄소는 근육에서 피로 가요.',
        '산소는 거의 모두 적혈구의 헤모글로빈에 붙어서 와요.',
        '활발히 움직이는 근육은 산소를 빨리 써서 산소 압력이 약 20mmHg까지 내려가요. 피는 약 100이라 차이가 커서 산소가 많이 넘어가요.',
        '근육이 따뜻해지고 산성으로 기울면 헤모글로빈이 산소를 더 잘 내려놓아요. 일하는 근육에 산소가 더 가는 셈이에요.',
        '연결: 넘어간 산소는 에너지 대사 자료의 "셋째 길: 산소로"에서 쓰여요.',
      ],
      ref: 'OpenStax 22.4 · 22.5',
    },
    {
      title: '1분에 마시는 공기',
      steps: [
        step('쉴 때', '1분에 12L쯤', { kind: 'calc', rows: [['1분에', '약 15번'], ['한 번에', '약 0.8 L']], ans: '1분에 약 12 L', study: '유럽호흡기학회 안내문의 어림값' }),
        step('운동할 때', '100L까지 늘어난다', { kind: 'calc', rows: [['1분에', '약 40~60번'], ['한 번에', '약 1.7~2.5 L']], ans: '1분에 약 100 L', study: '유럽호흡기학회 안내문의 어림값' }),
      ],
      notes: [
        '1분에 드나드는 공기의 양은 한 번에 마시는 양에 1분 동안의 횟수를 곱한 값이에요. 분당 환기량이라고 해요.',
        '안내문에는 쉴 때 15번에 12L, 운동할 때 40~60번에 100L로 나와요. 한 번에 마시는 양은 그 값을 횟수로 나눈 것이에요.',
        '운동하면 횟수만 느는 것이 아니라 한 번에 마시는 양도 함께 늘어요.',
        '몸집, 나이, 운동 세기에 따라 크게 달라요. 쉴 때 한 번에 약 0.5L로 적은 교재도 있어요. 우리 학생을 잰 값이 아니에요.',
      ],
      ref: `${LEAFLET} · OpenStax 22.3`,
    },
    {
      title: '숨을 쉬라고 시키는 것',
      flow: true,
      steps: [step('이산화탄소', '늘면 숨이 급해진다', rows(CONTROL, 1)), step('뇌줄기', '변화를 알아챈다', rows(CONTROL, 2)), step('더 깊고 빠르게', '이산화탄소를 내보낸다', rows(CONTROL, 3))],
      notes: [
        '먼저 물어보세요. "숨을 참으면 왜 못 견딜까요? 산소가 모자라서일까요?" 평소 숨을 조절하는 가장 큰 신호는 산소가 아니라 이산화탄소예요.',
        '이산화탄소가 늘면 피와 뇌 주위가 산성 쪽으로 기울어요. 뇌줄기(뇌간)의 숨뇌와 다리뇌가 이를 알아채고 호흡 근육에 신호를 보내요.',
        '산소는 피 속 압력이 꽤 많이(약 60mmHg까지) 떨어졌을 때 강한 신호가 돼요.',
        '주의: 숨 오래 참기 시합은 하지 마세요. 물속에서는 특히 위험해요.',
      ],
      ref: 'OpenStax 22.3',
    },
    {
      title: '달리면 바로 숨이 찬다',
      steps: [step('시작하자마자', '숨이 곧바로 는다', rows(START, 1)), step('신경이 먼저', '산소가 줄기 전에', rows(START, 2)), step('끝나면 뚝', '신호가 멈춘다', rows(START, 3))],
      notes: [
        '운동을 시작하면 근육의 산소가 줄기도 전에 숨이 먼저 늘어요.',
        '운동하려는 마음, 근육에 보내는 신호, 근육과 관절에서 오는 움직임 신호가 호흡 중추도 함께 깨우는 것으로 봐요.',
        '운동을 멈추면 숨이 곧바로 한 번 뚝 줄어요. 신경이 관여한다는 생각을 뒷받침해요.',
        '정확한 까닭은 아직 다 밝혀지지 않았어요. 단정하지 말고 "이렇게 설명해요"로 다뤄 주세요.',
        '그 뒤 천천히 돌아오는 숨은 쓴 에너지를 채우는 일과 이어져요. 에너지 대사 자료의 "쉬는 동안 채운다"를 보세요.',
      ],
      ref: 'OpenStax 22.6',
    },
    {
      title: '높은 산에서는',
      steps: [step('바다 높이', '98%가 산소와 결합', heme(1)), step('약 5,800m', '67%로 줄어든다', heme(2))],
      notes: [
        '높은 산에서도 공기 속 산소의 비율은 약 21%로 같아요. 공기의 압력이 낮아서 산소의 압력도 낮아지는 것이에요.',
        '바다 높이에서는 헤모글로빈의 약 98%가 산소와 결합하지만, 19,000피트(약 5,800m)에서는 약 67%예요.',
        '높은 곳에 오래 머물면 적혈구를 더 만들어 적응해요. 선수들이 고지대에서 훈련하는 까닭의 하나예요.',
        '약 2,400m부터 고산병이 생길 수 있어요. 두통, 메스꺼움, 어지러움이 있으면 더 오르지 말고 내려와야 해요.',
      ],
      ref: 'OpenStax 22.6',
    },
    {
      title: '꾸준히 운동하면',
      steps: TRAIN.map((_, i) => step(['근육', '이산화탄소', '숨'][i], ['산소를 덜 쓴다', '덜 나온다', '덜 찬다'][i], rows(TRAIN, i + 1))),
      notes: [
        '꾸준히 운동하면 근육이 산소를 더 효율적으로 써요. 같은 운동을 할 때 산소가 덜 들고 이산화탄소도 덜 나와요.',
        '그래서 같은 빠르기로 달려도 마셔야 하는 공기가 줄고 숨이 덜 차요.',
        '피를 돌리는 힘도 좋아져요. 순환계 자료와 이어 설명해 보세요.',
        '"폐가 커져서 숨이 덜 찬다"고 말하기 쉬운데, 이 안내문이 드는 까닭은 근육과 순환의 변화예요.',
        '운동 중 숨이 차는 것은 자연스러워요. 말하기 어려울 만큼 차면 속도를 늦추게 하세요. 천식이 있는 학생은 미리 확인하고 약을 챙기게 하세요.',
      ],
      ref: LEAFLET,
    },
    {
      title: '직접 재 보기',
      flow: true,
      steps: TRY.map(([k, line], i) => step(k, line, rows(TRY, i + 1))),
      notes: [
        '둘씩 짝지어 한 사람이 30초 동안 숨쉬는 횟수를 세고 두 배를 해요. 재는 줄 알면 숨이 달라지니 다른 일을 하는 척 세면 좋아요.',
        '청소년과 어른의 쉴 때 호흡은 1분에 12~18번 정도예요. 조금 벗어나도 이상이라고 말하지 마세요.',
        '1분 동안 제자리 달리기를 한 뒤 바로 재고, 2분 뒤에 또 재요. 세 값을 꺾은선으로 그려 봐요.',
        '시간과 운동은 수업을 위한 예시예요. 몸이 불편한 학생은 재는 역할을 맡게 하세요.',
      ],
      ref: 'OpenStax 22.3 · 수업 활동 예시',
    },
  ],
  asks: [
    { q: '숨을 들이마실 때 가로막은?', options: ['수축해서 내려간다', '풀려서 올라간다', '움직이지 않는다'], answer: 0, why: '가슴 공간이 넓어져 공기가 들어온다', ref: 'OpenStax 22.3' },
    { q: '평소 숨을 조절하는 가장 큰 신호는?', options: ['산소', '질소', '이산화탄소'], answer: 2, why: '이산화탄소가 늘면 숨이 급해진다', ref: 'OpenStax 22.3' },
    { q: '산소가 피로 들어가는 곳은?', options: ['기관', '폐포', '기관지'], answer: 1, why: '얇은 막을 지나 모세혈관으로 간다', ref: 'OpenStax 22.4' },
    { q: '높은 산에서 숨이 찬 까닭은?', options: ['산소의 비율이 줄어서', '산소의 압력이 낮아서', '이산화탄소가 많아서'], answer: 1, why: '비율은 약 21%로 같다', ref: 'OpenStax 22.6' },
    { q: '산소가 지나가는 차례는?', options: ['기관 → 폐포 → 피 → 근육', '폐포 → 기관 → 근육 → 피', '기관 → 피 → 폐포 → 근육'], answer: 0, why: '폐포에서 피로, 피에서 근육으로', ref: 'OpenStax 22.1 · 22.4' },
  ],
  sources: [
    ...([
      ['22.1 Organs and Structures of the Respiratory System', '22-1-organs-and-structures-of-the-respiratory-system'],
      ['22.3 The Process of Breathing', '22-3-the-process-of-breathing'],
      ['22.4 Gas Exchange', '22-4-gas-exchange'],
      ['22.5 Transport of Gases', '22-5-transport-of-gases'],
      ['22.6 Modifications in Respiratory Functions', '22-6-modifications-in-respiratory-functions'],
    ] as const).map(([t, u]) => ({ label: `OpenStax, Anatomy and Physiology 2e — ${t}`, edition: '2판', url: `https://openstax.org/books/anatomy-and-physiology-2e/pages/${u}` })),
    { label: 'European Respiratory Society. Your lungs and exercise. Breathe 12(1)', edition: '2016', url: 'https://doi.org/10.1183/20734735.ELF121' },
  ],
}
