import { overNet } from '../lib/projectile'
import type { BodyDeck, BodyFig, BodyStep } from './bodyDecks'
import { PRINCIPLES as P } from './principles'

/** 배구 기술 속 과학 원리 (2026-12-29): 스파이크 점프 → 스윙 → 서브의 공기 → 리시브와 착지 */
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })
const rows = (r: readonly (readonly [string, string])[], ks: string[], lines: string[]) => r.map((_, i) => step(ks[i], lines[i], { kind: 'rows', rows: r, on: i + 1 }))
const GILLEN = 'Gillen 외 2022, J Strength Cond Res'
const FORT = 'Forthomme 외 2005, Am J Sports Med'
const NET = 2.24 // FIVB 2.1.1 여자
/** 리시브 예시: 공 0.27 kg이 10 m/s로 와서 멈춤 */
const RCV = { kg: 0.27, v: 10, short: 0.02, long: 0.06 }
const force = (t: number) => Math.round((RCV.kg * RCV.v) / t)

const THREE = [
  ['스파이크', '반동으로 뛰고 몸통부터 휘두른다'],
  ['서브', '공기가 공을 떨어뜨리고 흔든다'],
  ['리시브', '받는 시간을 늘려 힘을 줄인다'],
] as const
const ARM = [
  ['몸통 돌림', '가장 큰 부분이 먼저 돈다'],
  ['어깨 내회전', '위팔이 안쪽으로 돌며 이어받는다'],
  ['팔꿈치 신전 · 손목 굴곡', '가벼운 손이 가장 빨라진다'],
] as const
const RECEIVE = [
  ['몸으로 먼저 가기', '공 뒤에 서서 기다린다'],
  ['무릎으로 받기', '무릎과 고관절을 함께 쓴다'],
  ['팔은 휘두르지 않기', '세게 온 공은 면만 만들어 준다'],
] as const
const TRY = [
  ['세 가지 점프', '멈췄다 / 반동 / 반동 + 팔'],
  ['세 가지 서브', '톱스핀 / 백스핀 / 무회전'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const VOLLEYBALL_SKILLS: BodyDeck = {
  id: 'volleyball-skills',
  field: '운동역학',
  sport: 'volleyball',
  name: '배구 기술',
  summary: '점프 · 회전 · 충격량',
  cover: { kind: 'net', net: NET, hits: [{ h: 2.6, tone: 0 }, { h: 3, tone: 1 }], text: '높이 칠수록 가까이 떨어진다' },
  standards: ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]'],
  links: [{ label: '자세 분석으로 내 점프 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '세 기술, 세 원리',
      steps: rows(THREE, ['스파이크', '서브', '리시브'], ['높이, 빠르게', '공기를 쓴다', '부드럽게']),
      notes: [
        '질문: 스파이크는 세게 치는데 리시브는 왜 힘을 빼라고 할까요? 서브는 왜 어떤 것은 뚝 떨어지고 어떤 것은 흔들릴까요?',
        '오늘은 스파이크 → 서브 → 리시브 순서로, 기술마다 숨은 원리를 하나씩 봐요.',
        '수업에서는 세 부분을 따로 떼어 써도 돼요.',
      ],
      ref: 'PE LOG 차례',
    },
    P.ssc.scenes[1],
    {
      title: '반동과 팔로 더 높이',
      steps: [
        step('반동과 팔', '하나씩 더해 보면', { kind: 'calc', rows: [['멈췄다 뛰기', '가장 낮다'], ['반동을 주면', '더 높다'], ['팔까지 흔들면', '가장 높다']], ans: '반동 + 팔이 가장 높이 뛴다', study: 'Gillen 외 2022 · 12세쯤 남녀 42명' }),
      ],
      notes: [
        'Gillen 등(2022)은 평균 12세쯤인 운동하는 남녀 학생 42명에게 세 가지로 위로 뛰게 했어요. 멈췄다 뛰기 < 반동 주기 < 반동에 팔까지 흔들기 순서로 높았어요.',
        '어린 학생에게서도 나온 결과라 우리 반에서 해 보기 좋아요. 다만 반동을 얼마나 잘 쓰는지는 몸이 자라며 달라져요.',
        '쓰는 법: 마지막 발을 디디며 팔을 뒤로 보냈다가, 무릎 · 고관절(엉덩관절) 신전과 함께 앞 · 위로 크게 흔들어요.',
        '흔한 실수: 앉은 채 공을 기다리다 뛰기, 두 팔을 아래에 둔 채 뛰기.',
      ],
      ref: GILLEN,
    },
    {
      title: '몸통에서 손끝까지',
      flow: true,
      steps: rows(ARM, ['몸통 돌림', '어깨 내회전', '마지막은 손'], ['큰 것부터', '이어받는다', '팔꿈치 · 손목']),
      notes: [
        '운동 사슬은 팔에서도 똑같아요. 몸통이 먼저 돌고, 어깨 내회전(위팔이 안쪽으로 도는 움직임), 팔꿈치 신전(팔 펴기), 손목 굴곡(손바닥 쪽으로 굽히기)이 이어져요.',
        '왜: 무거운 몸통이 만든 속도를 가벼운 팔과 손이 이어받으면 더 빨라져요. 팔만 휘두르면 이어받을 속도가 없어요.',
        'Forthomme 등(2005)은 벨기에 1 · 2부 남자 선수 19명을 쟀어요. 어깨를 안쪽으로 돌리는 힘과 팔꿈치 힘이 센 선수, 점프가 좋은 선수일수록 스파이크가 빨랐어요. 힘이 원인이라고 바로 말할 수는 없고, 함께 나타난다는 뜻이에요.',
        '흔한 실수: 몸이 정면을 본 채 팔로만 치기, 공 아래를 쳐서 뜨게 하기. 어깨가 아프면 바로 쉬어요.',
      ],
      ref: FORT,
    },
    {
      title: '높이 칠수록 넓게 쓴다',
      steps: [
        step('낮게 치면', '멀리만 보낸다', { kind: 'net', net: NET, hits: [{ h: 2.6, tone: 0 }], text: '네트 1 m 앞, 네트 위를 스칠 때' }),
        step('높이 치면', '가까이도 꽂힌다', { kind: 'net', net: NET, hits: [{ h: 2.6, tone: 0 }, { h: 3, tone: 1 }], text: '높이 칠수록 가까이 떨어진다' }),
        step('계산해 보기', '닮은 삼각형', { kind: 'calc', rows: [['2.6 m에서', `1 × 2.24 ÷ 0.36 = ${overNet(1, 2.6, NET).toFixed(1)} m`], ['3.0 m에서', `1 × 2.24 ÷ 0.76 = ${overNet(1, 3, NET).toFixed(1)} m`]], ans: '노릴 곳이 넓어진다' }),
      ],
      notes: [
        '질문: 40 cm 더 높은 데서 치면 무엇이 달라질까요?',
        `계산: 네트 1 m 앞에서 여자 네트(${NET} m) 위를 스치게 곧게 치면, 2.6 m에서는 네트 뒤 ${overNet(1, 2.6, NET).toFixed(1)} m에, 3.0 m에서는 ${overNet(1, 3, NET).toFixed(1)} m에 떨어져요. 거리 × 네트 높이 ÷ (치는 높이 − 네트 높이)예요.`,
        '치는 높이는 예시 숫자예요. 공의 크기와 중력은 뺐어요. 실제로는 중력과 톱스핀 때문에 더 가까이 떨어져요.',
        '코트 한쪽은 9 m라서, 낮게 치면 뒤쪽만 노릴 수 있어요. 그래서 점프와 팔 뻗기가 중요해요.',
      ],
      ref: 'FIVB 규칙 1.1 · 2.1.1의 치수로 계산',
    },
    ...P.air.scenes,
    {
      title: '리시브: 시간을 늘린다',
      steps: [
        step('팔을 휘두르면', '짧고 큰 힘', { kind: 'area', x: '닿는 시간', areas: [{ name: '큰 힘', pts: [[0, 0], [0.12, 0.98], [0.24, 0]], at: [340, 180, 'start'], tone: 0 }], text: '공이 세게 튕겨 나간다' }),
        step('부드럽게', '길고 작은 힘', { kind: 'area', x: '닿는 시간', areas: [{ name: '', pts: [[0, 0], [0.12, 0.98], [0.24, 0]], at: [340, 180], tone: 0 }, { name: '작은 힘', pts: [[0, 0], [0.36, 0.327], [0.72, 0]], at: [560, 380, 'start'], tone: 1 }], text: '넓이는 같고 높이가 낮다' }),
        step('계산해 보기', '3배 오래 = 1/3 힘', { kind: 'calc', rows: [[`${RCV.short}초에 멈추면`, `평균 ${force(RCV.short)} N`], [`${RCV.long}초에 멈추면`, `평균 ${force(RCV.long)} N`]], ans: `힘이 ${force(RCV.short) / force(RCV.long)}분의 1` }),
      ],
      notes: [
        '세게 온 공을 멈추려면 정해진 만큼의 충격량(힘 × 시간)이 필요해요. 시간을 늘리면 힘이 줄어 공이 멀리 튕기지 않아요.',
        `계산: ${RCV.kg} kg인 공이 ${RCV.v} m/s로 와서 멈추면 충격량은 ${(RCV.kg * RCV.v).toFixed(1)} N·s예요. ${RCV.short}초면 평균 ${force(RCV.short)} N, ${RCV.long}초면 ${force(RCV.long)} N이에요. 속도와 시간은 계산을 위한 예시 숫자예요.`,
        '실제 리시브는 공을 멈추기만 하지 않고 위로 다시 보내요. 여기서는 받는 부분만 떼어 계산했어요.',
      ],
      ref: 'OpenStax 물리 8.2 · FIVB 규칙 3.1 (공 무게 260~280 g)',
    },
    {
      title: '리시브 쓰는 법',
      steps: rows(RECEIVE, ['먼저 가기', '무릎으로', '팔은 그대로'], ['공 뒤에 선다', '온몸으로 받는다', '면을 만든다']),
      notes: [
        '쓰는 법: 세게 온 공은 팔을 휘두르지 않고, 무릎과 고관절을 살짝 굽히며 팔 면으로 받아요. 약하게 온 공은 반대로 무릎 신전으로 밀어 올려요.',
        '흔한 실수: 팔꿈치를 굽혀 공을 치기, 공을 보고 늦게 움직이기, 두 팔 사이가 벌어지기.',
      ],
      ref: 'OpenStax 물리 8.2',
    },
    P.impulse.scenes[1],
    {
      title: '직접 해 보기',
      steps: rows(TRY, ['점프 비교', '서브 비교', '까닭 쓰기'], ['세 번씩 평균', '떨어진 곳 표시', '원리와 잇기']),
      notes: [
        '활동지: ① 벽에 닿은 높이로 멈췄다 뛰기 · 반동 · 반동 + 팔을 세 번씩 재서 평균을 적어요. ② 같은 자리에서 톱스핀 · 백스핀 · 무회전 서브를 다섯 번씩 넣고 떨어진 곳을 표시해요. ③ 차이가 난 까닭을 한 문장씩 써요.',
        '반의 절반은 순서를 바꿔서 해요. 지친 뒤에 한 것이 낮게 나올 수 있어서예요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 벽에서 한 걸음 떨어져 뛰고 두 발로 착지해요. 서브는 모두 같은 방향으로 넣고, 줍는 동안에는 멈춰요. 어깨나 무릎이 아픈 학생은 기록을 맡아요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    P.ssc.asks[1],
    { q: '같은 자리에서 더 높이 치면 좋은 점은?', options: ['공이 더 무거워진다', '네트 가까이에도 떨어뜨릴 수 있다', '네트가 낮아진다'], answer: 1, why: '네트를 넘기는 길이 더 가팔라진다', ref: 'FIVB 규칙 2.1.1의 치수로 계산' },
    ...P.air.asks,
    { q: '세게 온 공을 부드럽게 받으려면?', options: ['팔을 세게 휘두른다', '받는 시간을 늘린다', '팔꿈치를 굽혀 친다'], answer: 1, why: '시간이 길면 힘이 작아진다', ref: 'OpenStax 물리 8.2' },
    ...P.impulse.asks,
  ],
  sources: [
    { label: 'Gillen ZM 외. Stretch-shortening cycle and arm swing in children and adolescents (초록)', edition: '2022', url: 'https://doi.org/10.1519/JSC.0000000000003647' },
    { label: 'Fukutani A 외. 신장-단축 주기의 근육 기전 리뷰', edition: '2020', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7820781/' },
    { label: 'Forthomme B 외. Factors correlated with volleyball spike velocity (초록)', edition: '2005', url: 'https://doi.org/10.1177/0363546505274935' },
    { label: 'Reiser M 외. An approach to quantify the float effect of float serves', edition: '2020', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7739636/' },
    { label: 'NASA Glenn Research Center. Lift of a Soccer Ball · Lift of a Baseball', edition: '웹', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-of-a-soccer-ball/' },
    { label: 'FIVB Official Volleyball Rules 2025-2028 — 1.1 · 2.1.1 · 3.1', edition: '2025-2028', url: 'https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf' },
    { label: 'OpenStax, College Physics 2e — 8.1 · 8.2', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/8-2-impulse' },
  ],
}
