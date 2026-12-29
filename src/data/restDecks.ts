import { airTime } from '../lib/projectile'
import type { BodyDeck } from './bodyDecks'
import { PRINCIPLES as P, rowSteps, step } from './principles'

/** 줄넘기 · 플라잉디스크 속 과학 원리 (2026-12-29) */
const MIYA = 'Miyaguchi 외 2015, J Strength Cond Res'
const KAEW = 'Kaewjaratwilai 외 2025, PMC12656257'
const GARCIA = 'García-Pinillos 외 2020, Int J Sports Physiol Perform'
const SMITH = '스미스소니언 · How Things Fly'
const STANDARDS = ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]']
const cm = (h: number) => `${airTime(h / 100).toFixed(2)}초`

const R_THREE = [
  ['낮게 뛰기', '떠 있는 시간이 짧아야 빨리 뛴다'],
  ['발목으로 튀기', '힘줄의 탄성을 쓴다'],
  ['손목으로 돌리기', '작게 돌려야 빨리 돈다'],
] as const
const WRIST = [
  ['팔꿈치를 옆구리에', '팔 전체가 돌지 않게 한다'],
  ['손목만 작게', '작은 것은 돌리기 쉽다'],
  ['줄 길이 맞추기', '길면 느리고 짧으면 걸린다'],
] as const
const R_TRY = [
  ['낮게와 높게', '30초 동안 뛴 수 세기'],
  ['팔로와 손목으로', '30초 뒤 힘든 정도 적기'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const JUMP_ROPE: BodyDeck = {
  id: 'jump-rope',
  field: '운동역학',
  sport: 'jumprope',
  name: '줄넘기',
  summary: '떠 있는 시간 · 탄성 · 착지',
  cover: { kind: 'ssc', on: 'turn' },
  standards: STANDARDS,
  links: [{ label: '타이머로 30초 재기', url: '#/timer' }],
  scenes: [
    {
      title: '잘 넘는 세 가지',
      steps: rowSteps(R_THREE, ['낮게', '발목으로', '손목으로'], ['짧게 뜬다', '튀어 오른다', '작게 돌린다']),
      notes: [
        '질문: 30초 동안 많이 넘는 친구는 높이 뛸까요, 낮게 뛸까요?',
        '낮게 뛰기 → 발목으로 튀기 → 손목으로 돌리기 → 착지 순서로 봐요.',
        '줄넘기는 좁은 자리에서 혼자 할 수 있고, 뛰기와 착지의 원리가 모두 들어 있어요.',
      ],
      ref: 'PE LOG 차례',
    },
    {
      title: '낮게 뛰면 빨라진다',
      steps: [
        step('계산해 보기', '떠 있는 시간', { kind: 'calc', rows: [['3 cm 뛰면', cm(3)], ['12 cm 뛰면', cm(12)], ['27 cm 뛰면', cm(27)]], ans: '4배 높으면 2배 오래 뜬다' }),
        step('실제로 재 보면', '1초에 2.2번', { kind: 'calc', rows: [['땅에 닿은 시간', '약 0.28초'], ['떠 있는 시간', '여 0.21 · 남 0.25초']], ans: '닿은 시간이 더 길다', study: 'Kaewjaratwilai 외 2025 · 무에타이 선수 20명' }),
      ],
      notes: [
        `계산: 떠 있는 시간은 2 × √(2 × 높이 ÷ 9.8)이에요. 3 cm면 ${cm(3)}, 12 cm면 ${cm(12)}, 27 cm면 ${cm(27)}예요. 뛰는 높이는 계산을 위한 예시 숫자예요.`,
        '줄은 발밑을 지나가기만 하면 돼요. 높이 뛰면 떠 있는 시간이 길어져 1초에 뛸 수 있는 수가 줄고, 떨어질 때 충격도 커져요. 이중 뛰기는 줄이 두 번 지나가야 하니 조금 더 높이 뛰거나 줄을 더 빨리 돌려야 해요.',
        'Kaewjaratwilai 등(2025)은 줄넘기를 훈련에 쓰는 무에타이 선수 20명이 1초에 2.2번 뛰는 것을 쟀어요. 땅에 닿은 시간은 약 0.28초, 떠 있는 시간은 여자 약 0.21초, 남자 약 0.25초였어요.',
        '흔한 실수: 무릎을 뒤로 접으며 뛰기, 매번 힘껏 높이 뛰기.',
      ],
      ref: `OpenStax 물리 2.7의 식으로 계산 · ${KAEW}`,
    },
    {
      title: '신장-단축 주기',
      flow: true,
      steps: [step('늘어남', '닿으며 버틴다', { kind: 'ssc', on: 'stretch' }), step('짧은 전환', '눌러앉지 않는다', { kind: 'ssc', on: 'turn' }), step('짧아짐', '튀어 오른다', { kind: 'ssc', on: 'shorten' })],
      notes: [
        '근육과 힘줄이 버티면서 늘어났다가(신장) 곧바로 짧아지는(단축) 움직임을 신장-단축 주기, 영어 머리글자로 SSC라고 해요.',
        '줄넘기에서는 발이 닿을 때 종아리 근육과 아킬레스힘줄이 버티며 늘어나고, 이어서 바로 발목 저측굴곡(발끝으로 땅을 미는 움직임)으로 튀어 올라요.',
        '그림은 원리를 보이려고 무릎을 많이 굽힌 자세로 그렸어요. 줄넘기에서는 무릎을 살짝만 굽히고 발목을 주로 써요. 그림의 빨간 부분이 근육, 용수철이 힘줄이에요.',
      ],
      ref: 'Fukutani 외 2020, PMC7820781',
    },
    P.ssc.scenes[2],
    {
      title: '이중 뛰기와 달리기',
      steps: [
        step('남학생', '20 m 달리기', { kind: 'calc', rows: [['이중 뛰기 많이', '3.75초'], ['이중 뛰기 적게', '4.17초']], ans: '많이 한 쪽이 더 빨랐다', study: 'Miyaguchi 외 2015 · 초등 5·6학년 143명' }),
        step('여학생', '20 m 달리기', { kind: 'calc', rows: [['이중 뛰기 많이', '4.02초'], ['이중 뛰기 적게', '4.23초']], ans: '차이는 남학생보다 작았다', study: 'Miyaguchi 외 2015 · 초등 5·6학년 143명' }),
      ],
      notes: [
        'Miyaguchi 등(2015)은 초등학교 5 · 6학년 143명의 이중 뛰기 수, 짧게 딛고 튀는 능력, 20 m 달리기를 쟀어요. 이중 뛰기를 많이 한 쪽이 달리기도 빠르고 튀는 능력도 좋았어요.',
        '주의: 함께 나타난 결과예요. 이중 뛰기를 하면 달리기가 빨라진다고 바로 말할 수는 없어요. 원래 튀는 힘이 좋은 학생이 둘 다 잘한 것일 수도 있어요.',
        '연습 효과를 본 연구도 있어요. García-Pinillos 등(2020)은 달리기 동호인 96명 가운데 51명에게 10주 동안 준비운동에 줄넘기를 넣게 했어요. 하던 대로 한 쪽보다 튀는 능력과 3 km 기록이 더 좋아졌어요.',
        '수업에서: "함께 나타난 것"과 "원인"을 나눠 말해 보는 좋은 예예요.',
      ],
      ref: `${MIYA} · ${GARCIA}`,
    },
    {
      title: '줄은 손목으로',
      steps: rowSteps(WRIST, ['팔꿈치 붙이기', '손목만', '줄 길이'], ['팔은 가만히', '작게 돌린다', '몸에 맞게']),
      notes: [
        '왜: 무게가 회전축에서 멀수록 돌리기 어려워요. 팔을 크게 돌리면 팔 무게까지 함께 돌려야 하지만, 손목만 쓰면 가벼운 손만 돌리면 돼요.',
        '쓰는 법: 줄 가운데를 한 발로 밟고 손잡이를 당겨 겨드랑이에서 가슴 사이에 오게 맞춰요. 익숙해지면 조금씩 줄여요.',
        '흔한 실수: 팔이 점점 옆으로 벌어지기. 팔이 벌어지면 줄이 짧아져 발에 걸려요.',
      ],
      ref: 'OpenStax 물리 10.3',
    },
    P.impulse.scenes[1],
    {
      title: '직접 해 보기',
      steps: rowSteps(R_TRY, ['높이 비교', '팔 비교', '까닭 쓰기'], ['30초씩', '30초씩', '원리와 잇기']),
      notes: [
        '활동지: ① 30초 동안 낮게 뛸 때와 일부러 높게 뛸 때의 수를 적어요. ② 팔 전체로 돌릴 때와 손목으로 돌릴 때 30초 뒤 얼마나 힘든지 1~10으로 적어요. ③ 차이가 난 까닭을 한 문장씩 써요.',
        '사이에 1분 넘게 쉬고, 반의 절반은 순서를 바꿔요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 줄이 닿지 않게 앞뒤 좌우로 두 걸음씩 떨어져요. 무릎이나 발목이 아픈 학생은 줄 없이 손목 돌리기나 기록을 맡아요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    { q: '30초 동안 많이 넘으려면?', options: ['되도록 높이 뛴다', '낮게 짧게 뛴다', '팔을 크게 돌린다'], answer: 1, why: '떠 있는 시간이 짧아야 더 많이 뛴다', ref: '떠 있는 시간 계산' },
    P.ssc.asks[1],
    { q: '줄을 손목으로 돌리면 좋은 까닭은?', options: ['줄이 길어져서', '돌려야 할 무게가 작아서', '더 높이 떠서'], answer: 1, why: '팔 전체보다 손이 돌리기 쉽다', ref: 'OpenStax 물리 10.3' },
    ...P.impulse.asks,
  ],
  sources: [
    { label: 'Miyaguchi K 외. Jump rope double unders and sprint performance in schoolchildren (초록)', edition: '2015', url: 'https://doi.org/10.1519/JSC.0000000000000543' },
    { label: 'Kaewjaratwilai T 외. Lower-limb biomechanics during rope jumping (초록)', edition: '2025', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12656257/' },
    { label: 'García-Pinillos F 외. Jump-rope training in endurance runners (초록)', edition: '2020', url: 'https://doi.org/10.1123/ijspp.2019-0529' },
    { label: 'Fukutani A 외. 신장-단축 주기의 근육 기전 리뷰', edition: '2020', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7820781/' },
    { label: 'OpenStax, College Physics 2e — 2.7 · 8.2 · 10.3', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/2-7-falling-objects' },
  ],
}

const D_THREE = [
  ['모양', '공기를 아래로 꺾어 떠오른다'],
  ['회전', '돌아야 기울지 않고 난다'],
  ['몸', '몸통에서 손목까지 이어 던진다'],
] as const
const THROW = [
  ['몸통 돌림', '뒤로 감았다가 먼저 돈다'],
  ['팔꿈치 신전', '원반을 몸 가까이 당겨 편다'],
  ['손목 풀기', '마지막에 원반을 돌린다'],
] as const
const D_USE = [
  ['수평으로 놓기', '놓을 때의 기울기대로 날아간다'],
  ['손목으로 많이 돌리기', '느리게 돌면 흔들린다'],
  ['바람 살피기', '맞바람에서는 더 뜨고 흔들린다'],
] as const
const D_TRY = [
  ['회전을 많이와 적게', '같은 거리에서 다섯 번씩'],
  ['수평 · 왼쪽 · 오른쪽 기울기', '휘는 쪽을 화살표로 적기'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const FLYING_DISC: BodyDeck = {
  id: 'flying-disc',
  field: '운동역학',
  sport: 'discgolf',
  also: ['ultimate'],
  name: '플라잉디스크',
  summary: '뜨는 힘 · 회전 · 던지기',
  cover: { kind: 'disc', on: 'spin', text: '도는 원반은 곧게 난다' },
  standards: STANDARDS,
  links: [{ label: '자세 분석으로 내 던지기 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '원반이 나는 까닭',
      steps: rowSteps(D_THREE, ['모양', '회전', '몸'], ['떠오른다', '안 기운다', '이어 던진다']),
      notes: [
        '질문: 원반을 돌리지 않고 밀어 던지면 어떻게 될까요? 먼저 한 번씩 던져 보고 시작해요.',
        '모양 → 회전 → 던지는 몸 순서로 봐요.',
        '디스크 골프와 얼티미트에 모두 쓰이는 원리예요.',
      ],
      ref: 'PE LOG 차례',
    },
    {
      title: '무엇이 원반을 띄울까',
      steps: [
        step('공기를 꺾는다', '공기는 아래로', { kind: 'disc', on: 'lift', text: '공기를 민 만큼 원반이 밀린다' }),
        step('계산해 보기', '무게만큼 밀면', { kind: 'calc', rows: [['원반의 질량', '0.175 kg'], ['무게', '0.175 × 9.8']], ans: '약 1.7 N이면 떠 있는다' }),
      ],
      notes: [
        '왜: 앞쪽이 살짝 들린 원반은 지나가는 공기를 아래로 꺾어요. 원반이 공기를 아래로 밀었으니 공기는 원반을 위로 밀어요. 비행기 날개와 같아요.',
        '계산: 원반이 0.175 kg이면 무게는 약 1.7 N이에요. 위로 미는 힘이 이만큼이면 떨어지지 않고, 느려져 힘이 줄면 내려와요. 원반의 질량은 계산을 위한 예시 숫자예요.',
        '흔한 실수: 앞을 너무 들어 던지기. 위로 솟았다가 느려져 뒤로 떨어져요.',
        '"윗면의 공기가 아랫면의 공기와 동시에 만나야 해서 빨라진다"는 설명은 사실이 아니에요.',
      ],
      ref: 'NASA 글렌 연구소 · 양력과 공기 꺾기',
    },
    {
      title: '왜 돌려야 할까',
      steps: [
        step('돌지 않으면', '뒤집힌다', { kind: 'disc', on: 'flip', text: '앞쪽이 더 밀려 들린다' }),
        step('돌면', '그대로 난다', { kind: 'disc', on: 'spin', text: '도는 축의 방향을 지킨다' }),
      ],
      notes: [
        '위로 미는 힘은 원반의 한가운데보다 앞쪽에 걸리기 쉬워요. 돌지 않는 원반은 앞이 들려 뒤집혀요.',
        '왜: 도는 물체는 회전축의 방향을 지키려고 해요. 팽이가 돌 때 쓰러지지 않는 것과 같아요. 많이 돌수록 기울이기 어려워요. 이것을 자이로 효과라고 해요.',
        '원반이 느려지는 끝에는 회전도 약해져 한쪽으로 기울며 내려오는 것을 볼 수 있어요. 어느 쪽으로 기우는지 던지는 손과 함께 적어 보게 해요.',
        '그림의 회전 화살표는 원반을 위에서 비스듬히 본 것처럼 그렸어요.',
      ],
      ref: `${SMITH} · OpenStax 물리 10.7`,
    },
    {
      title: '몸통에서 손목까지',
      flow: true,
      steps: [
        ...rowSteps(THROW, ['몸통 돌림', '팔꿈치 신전', '손목 풀기'], ['먼저 돈다', '이어서 편다', '원반을 돌린다']),
        step('계산해 보기', '손목이 회전을 만든다', { kind: 'calc', rows: [['원반의 둘레', '3.14 × 0.21 = 0.66 m'], ['1초 5바퀴', '가장자리 3.3 m/s'], ['1초 10바퀴', '가장자리 6.6 m/s']], ans: '손목을 빨리 풀수록 많이 돈다' }),
      ],
      notes: [
        '백핸드 던지기도 운동 사슬이에요. 몸통이 먼저 돌고, 팔꿈치 신전(팔 펴기)이 이어지고, 마지막에 손목이 풀리며 원반을 돌려요.',
        '계산: 지름 0.21 m인 원반의 둘레는 0.66 m예요. 1초에 5바퀴면 가장자리가 3.3 m/s, 10바퀴면 6.6 m/s로 움직여요. 계산을 위한 예시 숫자예요.',
        '흔한 실수: 팔을 크게 휘둘러 원반이 큰 원을 그리기. 원반을 가슴 가까이 곧게 당겨야 방향이 맞아요.',
      ],
      ref: 'OpenStax 물리 6.1',
    },
    {
      title: '곧게 멀리 던지려면',
      steps: rowSteps(D_USE, ['수평으로', '많이 돌리기', '바람'], ['놓을 때 기울기', '손목으로', '먼저 살핀다']),
      notes: [
        '쓰는 법: 처음에는 세게보다 수평과 회전을 먼저 연습해요. 가까운 거리에서 곧게 가면 조금씩 멀리해요.',
        '맞바람에서는 공기에 대한 속도가 커져 위로 미는 힘이 커지고, 뒷바람에서는 작아져 빨리 떨어져요.',
        '흔한 실수: 놓는 순간 바깥쪽 가장자리가 들리거나 처지기. 그쪽으로 휘어요.',
      ],
      ref: `${SMITH} · OpenStax 물리 5.2`,
    },
    {
      title: '빠를수록 더 막힌다',
      steps: [P.drag.scenes[0].steps[0]],
      notes: [
        '왜: 움직이는 원반은 앞의 공기를 밀어내야 해요. 빠를수록 1초에 만나는 공기가 많고 더 세게 밀어야 해서, 저항은 속도의 제곱에 비례해 커져요.',
        '원반을 눕혀 던지면 앞에서 본 넓이가 얇아서 저항이 작아요. 세워 던지거나 앞을 많이 들면 넓은 면이 공기를 막아 금세 느려져요.',
        '흔한 실수: 멀리 보내려고 힘만 더 주기. 두 배 빠르게 던져도 저항이 네 배라 거리가 그만큼 늘지 않아요. 수평과 회전이 먼저예요.',
      ],
      ref: 'OpenStax 물리 5.2',
    },
    {
      title: '직접 해 보기',
      steps: rowSteps(D_TRY, ['회전 비교', '기울기 비교', '까닭 쓰기'], ['다섯 번씩', '휘는 쪽 적기', '원리와 잇기']),
      notes: [
        '활동지: ① 손목을 많이 쓸 때와 거의 쓰지 않을 때를 다섯 번씩 던져 흔들린 수를 적어요. ② 놓을 때 원반을 수평 · 왼쪽 · 오른쪽으로 기울여 던지고 휘는 쪽을 화살표로 그려요. ③ 까닭을 한 문장씩 써요.',
        '던지는 손이 오른손인지 왼손인지 함께 적어요. 회전 방향이 반대라 결과가 달라질 수 있어요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 모두 같은 방향으로 던지고 줍는 동안 멈춰요. 던지기 전에 "던진다"고 말해요. 부드러운 원반을 써요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    { q: '원반을 돌려 던지는 까닭은?', options: ['더 가벼워지려고', '기울지 않고 날게 하려고', '소리를 내려고'], answer: 1, why: '도는 물체는 축의 방향을 지킨다', ref: 'OpenStax 물리 10.7' },
    { q: '원반이 떠 있는 까닭은?', options: ['공기를 아래로 밀어서', '원반이 가벼워져서', '중력이 없어져서'], answer: 0, why: '민 만큼 공기가 위로 민다', ref: 'NASA 글렌 연구소 · 양력과 공기 꺾기' },
    { q: '던질 때 이어지는 순서는?', options: ['손목 풀기', '몸통 돌림', '팔꿈치 신전'], answer: [1, 2, 0], why: '큰 부분에서 작은 부분으로 이어진다', ref: '운동 사슬' },
    ...P.drag.asks,
  ],
  sources: [
    { label: 'Smithsonian, How Things Fly. How does a Frisbee fly?', edition: '웹', url: 'https://howthingsfly.si.edu/ask-an-explainer/how-does-frisbee-fly' },
    { label: 'NASA Glenn Research Center. Bernoulli and Newton', edition: '웹', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/bernoulli-and-newton/' },
    { label: 'OpenStax, College Physics 2e — 5.2 · 6.1 · 10.7', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/10-7-gyroscopic-effects-vector-aspects-of-angular-momentum' },
  ],
}
