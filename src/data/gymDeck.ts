import type { BodyDeck } from './bodyDecks'
import { PRINCIPLES as P, rowSteps, step } from './principles'

/** 체조 속 과학 원리 (2026-12-29): 구르기 → 물구나무 → 뜀틀 → 착지 */
const BLEN = 'Blenkinsop 외 2017, PMC5541526'
const WYATT = 'Wyatt 외 2021, PMC7801474'
const BRTVA = 'Brtva 외 2025, PMC12660871'
const deg = (half: number, h: number) => `${((Math.atan(half / h) * 180) / Math.PI).toFixed(0)}°`

const THREE = [
  ['구르기', '둥글게 모아 끝까지 구른다'],
  ['물구나무서기', '손바닥 위에 무게중심을 둔다'],
  ['뜀틀과 착지', '밀고 넘어 부드럽게 받는다'],
] as const
const ROLL = [
  ['뒤통수부터 등으로', '턱을 당겨 둥글게 닿는다'],
  ['무릎을 가슴 쪽으로', '모아야 일어설 만큼 빨리 돈다'],
  ['발을 엉덩이 가까이', '무게중심을 발 위로 옮긴다'],
] as const
const HAND = [
  ['손가락 넓게 펴기', '손가락 끝까지가 기저면이다'],
  ['손끝으로 누르기', '넘어갈 것 같으면 손끝을 누른다'],
  ['몸을 한 줄로', '허리가 꺾이면 버티기 어렵다'],
] as const
const VAULT = [
  ['발구름', '두 발로 짧고 세게 땅을 민다'],
  ['손 짚기', '짚고 바로 밀어낸다'],
  ['착지', '무릎 · 고관절을 굽혀 받는다'],
] as const
const TRY = [
  ['모아 구르기와 풀어 구르기', '일어서기까지의 차이 보기'],
  ['벽 물구나무서기', '손가락을 모을 때와 벌릴 때'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const GYMNASTICS_TURN: BodyDeck = {
  id: 'gymnastics-turn',
  field: '운동역학',
  sport: 'gymnastics',
  name: '체조',
  summary: '회전 · 균형 · 착지',
  cover: { kind: 'tuck', on: 'tuck', text: '모으면 빨라진다' },
  standards: ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]'],
  links: [{ label: '자세 분석으로 내 동작 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '세 동작, 세 원리',
      steps: rowSteps(THREE, ['구르기', '물구나무', '뜀틀'], ['회전', '균형', '밀기와 받기']),
      notes: [
        '질문: 앞구르기를 하다 중간에 멈춰 버리는 까닭은 무엇일까요? 물구나무를 설 때 손가락은 왜 벌릴까요?',
        '구르기 → 물구나무서기 → 뜀틀 → 착지 순서로 봐요.',
        '이 자료는 원리를 배우는 자료예요. 실기는 매트와 보조자를 갖추고 쉬운 동작부터 해요.',
      ],
      ref: 'PE LOG 차례',
    },
    ...P.rotation.scenes,
    {
      title: '앞구르기에 넣어 보면',
      steps: rowSteps(ROLL, ['둥글게', '모으기', '발 당기기'], ['뒤통수에서 등', '빨리 돈다', '발 위로']),
      notes: [
        '등을 둥글게 하면 바퀴처럼 매끄럽게 굴러요. 등이 펴지면 바닥에 한꺼번에 닿아 아프고 회전도 멈춰요.',
        '무릎을 가슴 쪽으로 모으면 도는 빠르기가 커져 일어설 힘이 생겨요. 마지막에 발을 엉덩이 가까이 디뎌야 무게중심이 발 위로 와서 설 수 있어요.',
        '흔한 실수: 정수리를 대고 구르기(목을 다칠 수 있어요), 중간에 다리를 펴서 멈추기, 손으로 바닥을 짚고 일어나기.',
        '안전: 턱을 가슴에 붙이는 것을 가장 먼저 확인해요. 목이 아픈 학생은 하지 않아요.',
      ],
      ref: 'OpenStax 물리 10.5 · 9.3',
    },
    P.balance.scenes[0],
    {
      title: '물구나무: 손이 기저면',
      steps: [
        step('손바닥 위에', '좁은 기저면', { kind: 'base', half: 0.09, com: [0.02, 1.02], text: '무게중심이 손바닥 위에 있다' }),
        step('계산해 보기', '서기보다 어렵다', { kind: 'calc', rows: [['두 발로 서기', `12 cm ÷ 95 cm → ${deg(0.12, 0.95)}`], ['손으로 서기', `9 cm ÷ 105 cm → ${deg(0.09, 1.05)}`]], ans: '조금만 기울어도 넘어간다' }),
        ...rowSteps(HAND, ['손가락', '손끝', '한 줄로'], ['넓게 편다', '눌러 되돌린다', '몸을 곧게']),
      ],
      notes: [
        '물구나무를 서면 기저면은 손바닥과 손가락 끝까지로 좁아지고, 무게중심은 더 높아져요. 그래서 조금만 기울어도 넘어가요.',
        `계산: 앞뒤로 여유가 12 cm이고 무게중심 높이가 95 cm면 약 ${deg(0.12, 0.95)}, 여유 9 cm에 높이 105 cm면 약 ${deg(0.09, 1.05)}예요. 계산을 위한 예시 숫자예요.`,
        'Blenkinsop 등(2017)은 물구나무에서 균형을 잡는 시간의 75% 넘게 손목으로 조절하는 것을 보았어요. 서 있을 때 발목으로 조절하는 것과 같아요.',
        'Wyatt 등(2021)은 평균 10세쯤인 체조 선수 10명을 오래 서는 쪽과 짧게 서는 쪽으로 나눠 봤어요. 오래 서는 선수는 양손을 더 넓게 짚어 옆으로 버티는 데 도움을 받았어요.',
        '흔한 실수: 손가락을 모으고 손바닥 뿌리로만 버티기, 고개를 너무 들어 허리가 꺾이기. 넘어갈 때는 턱을 당겨 앞구르기로 빠져나와요.',
      ],
      ref: `${BLEN} · ${WYATT}`,
    },
    {
      title: '뜀틀: 두 번 민다',
      steps: rowSteps(VAULT, ['발로 밀기', '손으로 밀기', '받기'], ['구름판에서', '짚고 바로', '무릎을 굽혀']),
      notes: [
        '뜀틀은 두 번 밀어요. 발로 구름판을 밀어 올라가고, 손으로 뜀틀을 밀어 몸을 다시 띄워요. 내가 아래로 밀면 뜀틀이 나를 위로 밀어요.',
        '도움닫기의 앞으로 가던 움직임을 구름판에서 위로 바꿔요. 발을 몸보다 조금 앞에 두 발로 짧게 디뎌야 위로 떠요.',
        '흔한 실수: 손을 뜀틀 앞쪽에 짚어 엉덩이가 걸리기, 손을 오래 대고 있어 상체가 숙여지기, 구름판 앞에서 느려지기.',
        '안전: 낮은 단에서 되면 한 단씩만 올려요. 보조자가 옆에 서고, 착지 매트의 틈을 확인해요.',
      ],
      ref: 'OpenStax 물리 4.4',
    },
    P.impulse.scenes[1],
    {
      title: '매트가 하는 일',
      steps: [
        step('단단한 바닥', '짧고 크다', { kind: 'calc', rows: [['카펫', '힘 가장 큼'], ['공인 매트', '힘 가장 작음']], ans: '매트는 멈추는 시간을 늘린다', study: 'Brtva 외 2025 · 여자 22명' }),
      ],
      notes: [
        'Brtva 등(2025)은 체조 선수 11명과 운동을 배우지 않은 11명, 모두 여자 22명에게 정해진 높이에서 여러 바닥에 뛰어내리게 했어요. 공인 매트에서 가장 큰 힘이 제일 작고, 그 힘에 이르는 시간이 제일 길었어요. 카펫은 반대였어요.',
        '왜: 푹신한 매트가 눌리는 동안 멈추는 시간이 늘어나 힘이 작아져요. 무릎과 고관절(엉덩관절)을 굽히는 것과 같은 원리예요.',
        '쓰는 법: 매트가 있어도 무릎을 굽혀요. 너무 푹신한 매트에서는 발목이 돌아갈 수 있어 두 발을 나란히 딛고 멈춰요.',
      ],
      ref: BRTVA,
    },
    {
      title: '직접 해 보기',
      steps: rowSteps(TRY, ['구르기 비교', '손가락 비교', '까닭 쓰기'], ['세 번씩', '보조자와 함께', '원리와 잇기']),
      notes: [
        '활동지: ① 무릎을 모은 앞구르기와 살짝 푼 앞구르기를 세 번씩 하고 손을 짚지 않고 일어섰는지 적어요. ② 벽에 기대 물구나무를 서고 손가락을 모을 때와 벌릴 때 어느 쪽이 편한지 적어요. ③ 까닭을 한 문장씩 써요.',
        '회전의자가 있으면 팔을 벌렸다 모으며 도는 빠르기가 바뀌는 것을 먼저 느껴 봐요. 천천히 돌리고 옆에서 의자를 잡아요.',
        '안전: 매트 위에서 보조자와 함께 해요. 목 · 손목 · 어깨가 아픈 학생은 관찰과 기록을 맡아요. 번호로만 적고 순위를 매기지 않아요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    ...P.rotation.asks,
    { q: '물구나무를 설 때 손가락을 벌리는 까닭은?', options: ['기저면을 넓히려고', '무게를 줄이려고', '팔을 길게 하려고'], answer: 0, why: '버틸 수 있는 넓이가 커진다', ref: 'OpenStax 물리 9.3' },
    { q: '물구나무에서 균형은 주로 어디로 잡을까요?', options: ['무릎', '손목', '목'], answer: 1, why: '서 있을 때의 발목과 같은 일을 한다', ref: BLEN },
    ...P.balance.asks,
    ...P.impulse.asks,
  ],
  sources: [
    { label: 'Blenkinsop GM 외. Balance control strategies in standing and handstand (초록)', edition: '2017', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5541526/' },
    { label: 'Wyatt HE 외. Bidirectional causal control in the dynamics of handstand balance', edition: '2021', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7801474/' },
    { label: 'Brtva P 외. Modifying landing mat properties in gymnasts and non-gymnasts (초록)', edition: '2025', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12660871/' },
    { label: 'OpenStax, College Physics 2e — 4.4 · 8.2 · 9.3 · 10.5', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/10-5-angular-momentum-and-its-conservation' },
  ],
}
