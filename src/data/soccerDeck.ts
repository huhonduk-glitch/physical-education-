import type { BodyDeck } from './bodyDecks'
import { PRINCIPLES as P, rowSteps, step } from './principles'

/** 축구 킥 속 과학 원리 (2026-12-29): 디딤발 → 다리 → 공의 어디 → 공기 */
const NUNOME = 'Iitake · Nunome 2025, Sports Biomech'
const ZHANG = 'Zhang 외 2025, PMC12649761'
const ALCOCK = 'Alcock 외 2012, J Appl Biomech'
const ISHII = 'Ishii 외 2014, PMC5377420'
/** 예시: 무릎 아래 길이 0.4 m, 1초에 도는 각도(라디안) */
const FOOT = { r: 0.4, slow: 25, fast: 40 }
const miss = (deg: number) => (20 * Math.tan((deg * Math.PI) / 180)).toFixed(1)

const THREE = [
  ['디딤발', '공 옆에서 몸을 버틴다'],
  ['차는 다리', '넓적다리에서 종아리로 잇는다'],
  ['공의 어디를', '돌지, 똑바로 갈지를 정한다'],
] as const
const STAND = [
  ['공 옆에 딛기', '너무 멀면 몸이 기운다'],
  ['무릎 굴곡 → 신전', '살짝 굽혔다 펴며 힘을 보탠다'],
  ['가려는 쪽을 보기', '골반이 그쪽으로 돌기 쉽다'],
] as const
const TRY = [
  ['디딤발 자리 바꾸기', '공 옆 / 뒤로 한 발 / 옆으로 한 발'],
  ['차는 자리 바꾸기', '한가운데 / 오른쪽 / 왼쪽'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const SOCCER_KICK: BodyDeck = {
  id: 'soccer-kick',
  field: '운동역학',
  sport: 'football',
  name: '축구 킥',
  summary: '디딤발 · 운동 사슬 · 회전',
  cover: { kind: 'strike', at: 'right', text: '공의 오른쪽을 차면' },
  standards: ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]'],
  links: [{ label: '자세 분석으로 내 킥 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '킥에서 정하는 세 가지',
      steps: rowSteps(THREE, ['디딤발', '차는 다리', '공의 어디'], ['버틴다', '휘두른다', '맞힌다']),
      notes: [
        '질문: 프리킥으로 찬 공은 어떻게 수비벽을 돌아 골대로 들어갈까요? 힘이 센 사람이 꼭 더 빠르게 찰까요?',
        '디딤발 → 차는 다리 → 공에 맞는 자리 → 공기 순서로 하나씩 봐요.',
        '설명은 발등으로 차는 인스텝 킥과 감아차기를 기준으로 했어요.',
      ],
      ref: 'PE LOG 차례',
    },
    ...P.balance.scenes,
    {
      title: '디딤발의 두 가지 일',
      steps: rowSteps(STAND, ['공 옆에', '무릎 신전', '방향 잡기'], ['몸을 버틴다', '힘을 보탠다', '골반을 돌린다']),
      notes: [
        '디딤발은 한 발로 몸 전체를 버텨요. 기저면이 발 하나만큼 좁아지니, 공에서 너무 멀리 디디면 몸이 기울어 차는 자리가 흔들려요.',
        'Iitake · Nunome(2025)는 여자 20명과 남자 20명의 인스텝 킥을 쟀어요. 디딤발의 무릎 신전이 차는 다리의 종아리를 더 빨리 돌게 돕는 것을 보았어요. 버티기만 하는 발이 아니에요.',
        'Inoue · Nunome(2025)는 남자 선수 9명에게 서로 다른 방향으로 차게 했어요. 옆으로 많이 꺾어 찰수록 디딤발 쪽 고관절(엉덩관절)에서 골반이 더 많이 돌았어요.',
        '흔한 실수: 공보다 앞이나 뒤에 디디기, 디딤발 무릎을 편 채 뻣뻣하게 버티기.',
      ],
      ref: `${NUNOME} · Inoue · Nunome 2025, J Appl Biomech`,
    },
    {
      title: '넓적다리에서 종아리로',
      flow: true,
      steps: [
        step('뒤로 보내기', '무릎 굴곡', { kind: 'kick', on: 'back', text: '고관절 신전, 무릎 굴곡' }),
        step('넓적다리', '고관절 굴곡', { kind: 'kick', on: 'thigh', text: '종아리는 아직 뒤에 있다' }),
        step('종아리', '무릎 신전', { kind: 'kick', on: 'hit', text: '채찍처럼 뒤늦게 빨라진다' }),
        step('계산해 보기', '반지름 × 도는 빠르기', { kind: 'calc', rows: [['천천히', `${FOOT.r} × ${FOOT.slow} = ${FOOT.r * FOOT.slow} m/s`], ['빠르게', `${FOOT.r} × ${FOOT.fast} = ${FOOT.r * FOOT.fast} m/s`]], ans: '종아리가 빨리 돌수록 빠르다' }),
      ],
      notes: [
        '차는 다리도 운동 사슬이에요. 뒤로 보낼 때는 고관절 신전과 무릎 굴곡, 앞으로 올 때는 고관절 굴곡이 먼저, 무릎 신전이 뒤따라요.',
        '왜: 넓적다리가 먼저 돌고 느려지는 동안 종아리가 이어받아 빨라져요. 무릎을 처음부터 펴고 차면 다리 전체를 한꺼번에 돌려야 해서 빨라지기 어려워요.',
        `계산: 무릎에서 발까지 ${FOOT.r} m이고 종아리가 1초에 ${FOOT.slow}라디안(약 4바퀴) 돌면 무릎이 멈춰 있다고 볼 때 발의 속도는 ${FOOT.r * FOOT.slow} m/s, ${FOOT.fast}라디안이면 ${FOOT.r * FOOT.fast} m/s예요. 계산을 위한 예시 숫자예요.`,
        'Zhang 등(2025)은 축구를 전공한 대학생 14명과 초보 32명을 비교했어요. 공을 더 빠르게 찬 선수는 뒤로 보낼 때 무릎 굴곡이, 앞으로 올 때 무릎 신전이 움직임을 이끌었어요.',
        '흔한 실수: 무릎을 편 채 다리 전체로 밀기, 발목에 힘이 빠져 맞는 순간 흔들리기.',
      ],
      ref: `${ZHANG} · OpenStax 물리 6.1`,
    },
    {
      title: '공의 어디를 찰까',
      steps: [
        step('한가운데', '돌지 않는다', { kind: 'strike', at: 'mid', text: '힘이 공의 중심을 지난다' }),
        step('오른쪽', '왼쪽으로 휜다', { kind: 'strike', at: 'right', text: '힘이 중심을 비껴간다' }),
        step('왼쪽', '오른쪽으로 휜다', { kind: 'strike', at: 'left', text: '반대쪽을 비껴 차면' }),
        step('계산해 보기', '힘 × 비낀 거리', { kind: 'calc', rows: [['2 cm 비끼면', `1000 N × 0.02 m = ${1000 * 0.02} N·m`], ['5 cm 비끼면', `1000 N × 0.05 m = ${1000 * 0.05} N·m`]], ans: '많이 비끼면 더 돈다' }),
      ],
      notes: [
        '힘이 공의 중심을 지나면 공은 돌지 않고 밀려 나가요. 중심을 비껴 지나면 밀리면서 돌아요. 지레에서 배운 돌림힘이에요.',
        '계산: 1000 N의 힘이 중심에서 2 cm 비끼면 돌림힘은 20 N·m, 5 cm면 50 N·m예요. 계산을 위한 예시 숫자예요. 너무 많이 비끼면 발이 미끄러져 공이 느려지니 무조건 많이 비끼는 것이 좋지는 않아요.',
        'Ishii 등(2014)은 남자 대학 선수 5명의 감아차기를 바탕으로 컴퓨터 계산을 했어요. 맞기 직전 발이 빠를수록 공도 더 빠르고 더 많이 돌았어요.',
        '오른발 안쪽으로 공의 오른쪽을 감아 차면 왼쪽으로 휘어요. 왼발은 반대예요.',
      ],
      ref: `${ISHII} · OpenStax 물리 9.2`,
    },
    ...P.air.scenes,
    {
      title: '20 m에서 3°의 차이',
      steps: [
        step('작은 각도', '큰 차이', { kind: 'calc', rows: [['1° 틀리면', `${miss(1)} m 빗나간다`], ['3° 틀리면', `${miss(3)} m 빗나간다`]], ans: '정확하게 맞히는 것이 먼저', study: 'Alcock 외 2012 · 여자 대표 선수 15명' }),
      ],
      notes: [
        'Alcock 등(2012)은 나라를 대표하는 여자 선수 15명이 20 m 거리에서 1 m² 과녁을 차게 했어요. 과녁을 맞히려면 처음 나가는 각도가 3° 안에서 맞아야 했어요.',
        `계산: 20 m × 탄젠트(3°) = 약 ${miss(3)} m예요. 1°만 틀려도 약 ${miss(1)} m 빗나가요. 공이 곧게 간다고 본 계산이에요.`,
        '감아차기는 똑바로 차는 킥보다 처음에 더 옆으로, 더 높이 나갔어요. 휘어 돌아올 만큼 미리 바깥쪽을 겨눈다는 뜻이에요.',
      ],
      ref: ALCOCK,
    },
    {
      title: '직접 해 보기',
      steps: rowSteps(TRY, ['디딤발 비교', '차는 자리', '까닭 쓰기'], ['다섯 번씩', '휘는 쪽 표시', '원리와 잇기']),
      notes: [
        '활동지: ① 디딤발을 공 옆 · 한 발 뒤 · 한 발 옆에 두고 다섯 번씩 차서 과녁에 맞은 수를 적어요. ② 공의 한가운데 · 오른쪽 · 왼쪽을 다섯 번씩 차고 휘는 쪽을 화살표로 그려요. ③ 차이가 난 까닭을 한 문장씩 써요.',
        '휘는 정도가 작으면 바닥에 콘을 한 줄로 놓고 그 줄에서 얼마나 벗어나는지 봐요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 차는 방향을 모두 같게 하고, 공을 주울 때는 함께 멈춰요. 세게 차기 전에 고관절과 허벅지를 충분히 풀어요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    ...P.balance.asks,
    { q: '차는 다리가 빨라지는 순서는?', options: ['무릎 신전', '고관절 굴곡', '뒤로 보내기'], answer: [2, 1, 0], why: '넓적다리가 먼저, 종아리가 뒤따른다', ref: ZHANG },
    { q: '공의 한가운데를 지나게 차면?', options: ['많이 돈다', '거의 돌지 않는다', '항상 왼쪽으로 휜다'], answer: 1, why: '중심을 지나는 힘은 돌림힘이 없다', ref: 'OpenStax 물리 9.2' },
    { q: '공의 오른쪽을 비껴 차면 어느 쪽으로 휠까요?', options: ['왼쪽', '오른쪽', '휘지 않는다'], answer: 0, why: '공이 돌며 공기를 오른쪽으로 꺾는다', ref: 'NASA 글렌 연구소 · 공의 양력' },
    ...P.air.asks,
  ],
  sources: [
    { label: 'Iitake T, Nunome H. Contribution of the support leg in soccer instep kicking (초록)', edition: '2025', url: 'https://doi.org/10.1080/14763141.2024.2427686' },
    { label: 'Inoue K, Nunome H. Pelvic rotation mechanism in soccer instep kicking (초록)', edition: '2025', url: 'https://doi.org/10.1123/jab.2024-0189' },
    { label: 'Zhang L 외. Inter-segmental coordination during soccer instep kicking (초록)', edition: '2025', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12649761/' },
    { label: 'Ishii H 외. Effect of soccer shoe upper on ball behaviour in curve kicks (초록)', edition: '2014', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5377420/' },
    { label: "Alcock A 외. Curve and instep kicks in elite women's football (초록)", edition: '2012', url: 'https://doi.org/10.1123/jab.28.1.70' },
    { label: 'Reiser M 외. An approach to quantify the float effect of float serves', edition: '2020', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7739636/' },
    { label: 'NASA Glenn Research Center. Lift of a Soccer Ball', edition: '웹', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-of-a-soccer-ball/' },
    { label: 'OpenStax, College Physics 2e — 6.1 · 9.2 · 9.3', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/9-3-stability' },
  ],
}
