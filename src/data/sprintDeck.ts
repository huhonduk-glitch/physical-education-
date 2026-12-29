import { G } from '../lib/projectile'
import type { BodyDeck } from './bodyDecks'
import { PRINCIPLES as P, rowSteps, step } from './principles'

/** 달리기 속 과학 원리 (2026-12-29): 출발 → 가속 → 최고 속도 → 곡선 → 바통 */
const WEYAND = 'Weyand 외 2000, J Appl Physiol'
const MORIN = 'Morin 외 2011, Med Sci Sports Exerc'
const BEZODIS = 'Bezodis 외 2019, PMC6684547'
const MONTE = 'Monte 외 2017, J Sports Sci'
const ARMS = 'Arellano · Kram 2011 · Pontzer 외 2009'
/** 곡선 예시: 속도 m/s, 반지름 m */
const BEND = { v: 8, r: 37 }
const pull = BEND.v ** 2 / BEND.r
const tilt = ((Math.atan(pull / G) * 180) / Math.PI).toFixed(0)

const THREE = [
  ['출발과 가속', '힘을 앞쪽으로 향하게 한다'],
  ['최고 속도', '짧은 순간에 땅을 세게 민다'],
  ['곡선과 바통', '안쪽으로 기울고 빠를 때 넘긴다'],
] as const
const START = [
  ['뒷다리로도 밀기', '두 발이 함께 블록을 민다'],
  ['고관절 신전을 크게', '엉덩이부터 힘차게 편다'],
  ['첫 발은 낮게', '높이 뜨지 않고 빨리 딛는다'],
] as const
const ARM = [
  ['몸통을 가만히 두려고', '다리가 만드는 비틀림을 줄인다'],
  ['힘을 아끼려고', '팔을 묶으면 더 힘들다'],
  ['앞뒤로 편하게', '몸 앞을 많이 가로지르지 않는다'],
] as const
const TRY = [
  ['보폭 바꿔 달리기', '평소대로 / 일부러 크게 / 일부러 잦게'],
  ['팔 바꿔 달리기', '편하게 흔들기 / 가슴에 모으기'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const SPRINT_RUN: BodyDeck = {
  id: 'sprint-run',
  field: '운동역학',
  sport: 'athletics',
  name: '달리기',
  summary: '힘의 방향 · 보폭 · 곡선',
  cover: { kind: 'lean', deg: 60, n: 1000, text: '기울이면 앞으로 미는 몫이 크다' },
  standards: ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]'],
  links: [{ label: '폰으로 달리기 기록 재기', url: '#/tools/record' }],
  scenes: [
    {
      title: '달리기의 세 구간',
      steps: rowSteps(THREE, ['출발 · 가속', '최고 속도', '곡선 · 바통'], ['앞으로 민다', '세게 민다', '기울인다']),
      notes: [
        '질문: 빨리 달리는 친구는 다리를 더 빨리 돌리는 걸까요, 땅을 더 세게 미는 걸까요?',
        '먼저 학생의 생각을 손을 들어 모아 두고, 최고 속도 장면에서 답을 확인해요.',
        '출발 → 가속 → 최고 속도 → 곡선 → 바통 순서로 봐요.',
      ],
      ref: 'PE LOG 차례',
    },
    P.force.scenes[0],
    {
      title: '힘은 어디로 향할까',
      steps: [
        step('곧게 서면', '거의 위로만', { kind: 'lean', deg: 80, n: 1000, text: '앞으로 가는 몫이 작다' }),
        step('기울이면', '앞으로도 민다', { kind: 'lean', deg: 60, n: 1000, text: '힘의 크기는 똑같다' }),
        step('계산해 보기', '힘 × 코사인', { kind: 'calc', rows: [['80°', `1000 × 0.17 = 174 N`], ['60°', `1000 × 0.50 = 500 N`]], ans: '앞으로 미는 힘이 약 3배' }),
      ],
      notes: [
        '땅이 미는 힘은 위로 버티는 몫과 앞으로 보내는 몫으로 나눌 수 있어요. 속도를 올리는 것은 앞으로 향한 몫이에요.',
        'Morin 등(2011)은 남자 12명을 힘을 재는 러닝머신과 100 m 달리기로 쟀어요. 100 m가 빠른 사람은 힘의 전체 크기보다, 가속하는 동안 힘을 앞쪽으로 향하게 하는 능력이 좋았어요.',
        '계산: 각도는 바닥에서 잰 것이에요. 같은 1000 N이라도 80°면 앞으로 174 N, 60°면 500 N이에요. 계산을 위한 예시 숫자예요.',
        '속도가 붙으면 몸은 저절로 서요. 계속 억지로 숙이고 있으면 다리를 앞으로 가져올 자리가 없어져요.',
        '흔한 실수: 허리만 굽혀 숙이기. 발목부터 머리까지 한 줄로 기울여요.',
      ],
      ref: MORIN,
    },
    {
      title: '출발에서 할 일',
      steps: rowSteps(START, ['뒷다리', '고관절 신전', '첫 발'], ['함께 민다', '엉덩이부터', '낮게 나간다']),
      notes: [
        'Bezodis 등(2019)이 출발 연구를 모아 정리한 글에서는 블록을 미는 동안의 평균 힘, 특히 뒷다리와 고관절(엉덩관절)의 힘이 중요해 보인다고 했어요. 잘 뛰는 선수는 첫 발까지 떠 있는 시간이 짧고, 첫 발을 땅에 더 오래 대고 밀었어요.',
        '반대로 "차렷" 자세의 모양은 선수마다 많이 달랐고, 그 모양만으로 잘하고 못하고가 갈리지는 않았어요. 정답 자세 하나를 외우기보다 내게 편하게 밀리는 자세를 찾아요.',
        '흔한 실수: 소리가 나면 몸부터 세우기, 앞발로만 밀기.',
      ],
      ref: BEZODIS,
    },
    {
      title: '속도 = 보폭 × 보빈도',
      steps: [
        step('계산해 보기', '한 걸음 × 걸음 수', { kind: 'calc', rows: [['보폭을 크게', '2.0 m × 3.6번 = 7.2 m/s'], ['발을 잦게', '1.8 m × 4.0번 = 7.2 m/s'], ['둘 다', '2.0 m × 4.0번 = 8.0 m/s']], ans: '한쪽만 늘리면 제자리' }),
        step('억지로 바꾸면', '오히려 느려진다', { kind: 'calc', rows: [['30% 잦게', '12% 느려짐'], ['30% 드물게', '12% 느려짐']], ans: '스스로 고른 박자가 빨랐다', study: 'Monte 외 2017 · 남녀 선수 40명' }),
      ],
      notes: [
        '보폭은 한 걸음의 길이, 보빈도는 1초에 딛는 걸음 수예요. 속도는 둘을 곱한 값이에요.',
        '계산: 2.0 × 3.6 = 7.2, 1.8 × 4.0 = 7.2 m/s로 같아요. 계산을 위한 예시 숫자예요.',
        'Monte 등(2017)은 남녀 선수 40명에게 일부러 더 잦게 또는 드물게 전력으로 달리게 했어요. 보빈도를 30% 바꾸면 속도가 12% 줄었고, 스스로 고른 박자에서 가장 빨랐어요.',
        '흔한 실수: 보폭을 늘리려고 발을 몸보다 훨씬 앞에 딛기. 땅이 뒤로 미는 힘이 생겨 브레이크가 걸려요.',
      ],
      ref: MONTE,
    },
    {
      title: '빠르면 무엇이 다를까',
      steps: [
        step('다리 돌리기', '거의 같았다', { kind: 'calc', rows: [['가장 느린 사람', '6.2 m/s'], ['가장 빠른 사람', '11.1 m/s']], ans: '다리를 가져오는 시간은 비슷', study: 'Weyand 외 2000 · 33명의 최고 속도' }),
        step('땅에 주는 힘', '1.26배', { kind: 'calc', rows: [['6.2 m/s인 사람', '1배'], ['11.1 m/s인 사람', '1.26배']], ans: '빠를수록 땅을 세게 민다', study: 'Weyand 외 2000 · 몸무게로 나눈 힘' }),
      ],
      notes: [
        '맨 처음 질문의 답이에요. Weyand 등(2000)은 달리기 실력이 다른 33명의 최고 속도를 러닝머신에서 쟀어요. 공중에서 다리를 앞으로 가져오는 시간은 빠른 사람과 느린 사람이 비슷했어요.',
        '달랐던 것은 발이 땅에 닿아 있는 짧은 시간에 땅에 주는 힘이에요. 몸무게로 나눈 힘이 11.1 m/s인 사람은 6.2 m/s인 사람의 1.26배였어요.',
        '가속할 때는 힘의 방향이, 최고 속도에서는 짧은 순간에 버티고 미는 힘이 중요하다고 정리해요.',
        '쓰는 법: 다리 힘 기르기와 가볍게 튀는 줄넘기 · 스킵 연습을 함께 해요. "발을 빨리"보다 "땅을 짧고 세게"라고 말해 줘요.',
      ],
      ref: WEYAND,
    },
    P.force.scenes[2],
    {
      title: '팔은 왜 흔들까',
      steps: [
        ...rowSteps(ARM, ['비틀림', '힘 아끼기', '앞뒤로'], ['몸통을 잡아 준다', '덜 힘들다', '편하게']),
        step('묶고 달리면', '8% 더 든다', { kind: 'calc', rows: [['팔을 흔들면', '100'], ['팔을 묶으면', '108']], ans: '같은 속도에 힘이 더 든다', study: 'Arellano · Kram 2011 · 10명, 초속 3 m' }),
      ],
      notes: [
        '다리가 앞뒤로 엇갈리면 골반이 비틀려요. 팔이 반대로 움직이며 윗몸이 따라 도는 것을 줄여 줘요.',
        'Arellano · Kram(2011)은 10명에게 초속 3 m로 달리게 했어요. 팔을 흔들지 않으면 쓰는 에너지가 8% 늘었어요. Pontzer 등(2009)은 같은 수인 10명에게서 팔이 어깨 근육보다는 몸통에 딸려 저절로 흔들리는 쪽에 가깝다고 보았고, 에너지 차이는 찾지 못했어요. 연구마다 결과가 달라요.',
        '두 연구 모두 전력 질주가 아니라 천천히 달릴 때예요. 전력 질주에서 팔의 몫은 여기서 말하지 않아요.',
        '흔한 실수: 주먹을 꽉 쥐고 어깨를 올리기, 팔을 옆으로 흔들기.',
      ],
      ref: ARMS,
    },
    {
      title: '곡선에서는 안쪽으로',
      steps: [
        step('안쪽으로 당겨야', '돌 수 있다', { kind: 'calc', rows: [['8 m/s로 돌면', `8 × 8 ÷ ${BEND.r} = ${pull.toFixed(1)} m/s²`], ['10 m/s로 돌면', `10 × 10 ÷ ${BEND.r} = ${(100 / BEND.r).toFixed(1)} m/s²`]], ans: '빠를수록 더 당겨야 한다' }),
        step('기울이는 까닭', '땅이 안으로 민다', { kind: 'base', half: 0.12, com: [-0.16, 0.9], turn: true, text: `8 m/s면 약 ${tilt}° 기운다` }),
      ],
      notes: [
        '방향을 바꾸는 것도 가속이에요. 곡선을 돌려면 안쪽으로 미는 힘이 계속 필요하고, 그 힘은 땅과 발 사이의 마찰에서 나와요. 크기는 속도 × 속도 ÷ 반지름이에요.',
        `계산: 반지름 ${BEND.r} m인 곡선을 ${BEND.v} m/s로 돌면 ${pull.toFixed(1)} m/s²이고, 이때 몸은 안쪽으로 약 ${tilt}° 기울어야 넘어지지 않아요. 계산을 위한 예시 숫자예요.`,
        '왜 기울까: 서 있을 때는 무게중심이 발 위에 있어야 하지만, 곡선에서는 땅이 안쪽으로도 밀기 때문에 그 힘이 무게중심을 지나도록 몸을 기울여야 해요. 멈춰 있으면 그대로 넘어질 자세예요.',
        '흔한 실수: 곡선에서 몸을 세운 채 달리다 바깥쪽으로 밀려나기. 젖은 바닥은 마찰이 작아 속도를 줄여야 해요.',
      ],
      ref: 'OpenStax 물리 6.3',
    },
    {
      title: '바통은 빠를 때 넘긴다',
      steps: [
        step('계산해 보기', '30 m를 지나는 시간', { kind: 'calc', rows: [['6 m/s로 지나면', `30 ÷ 6 = ${(30 / 6).toFixed(2)}초`], ['8 m/s로 지나면', `30 ÷ 8 = ${(30 / 8).toFixed(2)}초`]], ans: `한 번에 ${(30 / 6 - 30 / 8).toFixed(2)}초 차이` }),
      ],
      notes: [
        '바통을 넘기는 구역은 30 m예요. 사람이 아니라 바통이 이 구역을 얼마나 빨리 지나는지가 기록을 정해요.',
        '계산: 30 m를 6 m/s로 지나면 5.00초, 8 m/s로 지나면 3.75초예요. 계산을 위한 예시 숫자예요. 네 명이 달리면 넘기기가 세 번이니 차이가 세 번 쌓여요.',
        '쓰는 법: 받는 사람이 미리 달리기 시작해 두 사람의 속도가 비슷해졌을 때 넘겨요. 출발할 자리를 바닥에 표시하고 앞뒤로 옮겨 가며 맞춰요.',
        '흔한 실수: 받는 사람이 멈춰 서서 기다리기, 뒤를 돌아보며 느려지기.',
      ],
      ref: 'World Athletics 기술 규칙 24.3 (30 m)',
    },
    {
      title: '직접 해 보기',
      steps: rowSteps(TRY, ['보폭 비교', '팔 비교', '까닭 쓰기'], ['30 m씩', '가볍게 달리기', '원리와 잇기']),
      notes: [
        '활동지: ① 30 m를 평소대로 · 일부러 크게 · 일부러 잦게 달리고 시간과 걸음 수를 적어요. 30을 걸음 수로 나누면 보폭, 걸음 수를 시간으로 나누면 보빈도예요. ② 팔을 편하게 흔들 때와 가슴에 모을 때를 가볍게 달려 비교해요. ③ 차이가 난 까닭을 한 문장씩 써요.',
        '사이에 2분 넘게 쉬고, 반의 절반은 순서를 바꿔요. 폰 기록 측정을 쓰면 혼자서도 시간을 잴 수 있어요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 충분히 몸을 풀고, 결승선 뒤에 멈출 자리를 10 m 넘게 비워요. 팔을 모으고 전력으로 달리지 않아요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    { q: '최고 속도가 빠른 사람이 더 컸던 것은?', options: ['다리를 돌리는 빠르기', '땅에 주는 힘', '팔의 길이'], answer: 1, why: '다리를 가져오는 시간은 비슷했다', ref: WEYAND },
    { q: '같은 힘으로 앞으로 더 가속하려면?', options: ['힘을 더 앞쪽으로 향하게', '힘을 더 위쪽으로 향하게', '방향은 상관없다'], answer: 0, why: '앞으로 향한 몫만 속도를 올린다', ref: MORIN },
    { q: '보폭 2 m, 1초에 4걸음이면 속도는?', options: ['6 m/s', '8 m/s', '2 m/s'], answer: 1, why: '속도 = 보폭 × 보빈도', ref: '2 × 4 = 8' },
    { q: '곡선을 더 빨리 돌려면 몸은?', options: ['곧게 세운다', '바깥쪽으로 기울인다', '안쪽으로 더 기울인다'], answer: 2, why: '안쪽으로 미는 힘이 더 필요하다', ref: 'OpenStax 물리 6.3' },
    ...P.force.asks,
  ],
  sources: [
    { label: 'Weyand PG 외. Faster top running speeds are achieved with greater ground forces (초록)', edition: '2000', url: 'https://doi.org/10.1152/jappl.2000.89.5.1991' },
    { label: 'Morin JB 외. Technical ability of force application in sprint performance (초록)', edition: '2011', url: 'https://doi.org/10.1249/MSS.0b013e318216ea37' },
    { label: 'Bezodis NE 외. The biomechanics of the track and field sprint start (초록)', edition: '2019', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6684547/' },
    { label: 'Monte A 외. How changes in step frequency affect running mechanics (초록)', edition: '2017', url: 'https://doi.org/10.1080/02640414.2016.1164336' },
    { label: 'Arellano CJ, Kram R. Step width and arm swing during running (초록)', edition: '2011', url: 'https://doi.org/10.1016/j.jbiomech.2011.01.002' },
    { label: 'Pontzer H 외. Control and function of arm swing (초록)', edition: '2009', url: 'https://doi.org/10.1242/jeb.024927' },
    { label: 'World Athletics Technical Rules — 24.3', edition: '2026', url: 'https://worldathletics.org/about-iaaf/documents/book-of-rules' },
    { label: 'OpenStax, College Physics 2e — 4.3 · 6.3', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/6-3-centripetal-force' },
  ],
}
