import type { BodyDeck, BodyFig, BodyStep } from './bodyDecks'
import { PRINCIPLES as P } from './principles'

/** 제자리멀리뛰기 속 과학 원리 (2026-12-28). 동작 순서대로 원리 카드를 이어 붙인다 */
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })
const ASHBY = 'Ashby · Heegaard 2002, J Biomech 35:1631–1637'
const WAKAI = 'Wakai · Linthorne 2005, Hum Mov Sci 24:81–96'
const ARM_WHY = [
  ['에너지를 보탠다', '어깨 근육의 일이 몸으로 전해진다'],
  ['다리가 더 버틴다', '팔이 올라가며 몸을 누른다'],
  ['균형을 잡는다', '공중에서 앞으로 도는 것을 막는다'],
] as const
const TRY = [
  ['팔을 쓸 때 / 안 쓸 때', '세 번씩 뛰고 평균을 비교'],
  ['멈췄다 / 바로', '앉아서 2초 멈춘 것과 비교'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const STANDING_LONG_JUMP: BodyDeck = {
  id: 'standing-long-jump',
  field: '운동역학',
  sport: 'athletics',
  name: '제자리멀리뛰기',
  summary: 'SSC · 지면 반력 · 투사체',
  cover: { kind: 'jump', on: 'all', text: '이륙 + 비행 + 착지' },
  lab: true,
  standards: ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]'],
  links: [{ label: '자세 분석으로 내 점프 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '기록은 세 부분의 합',
      steps: [
        step('이륙 거리', '몸이 앞으로 나간 만큼', { kind: 'jump', on: 'takeoff', text: '발이 떨어지는 순간' }),
        step('비행 거리', '공중에서 간 만큼', { kind: 'jump', on: 'flight', text: '날아가는 동안' }),
        step('착지 거리', '발을 앞으로 뻗은 만큼', { kind: 'jump', on: 'landing', text: '발이 닿는 순간' }),
        step('세 부분의 합', '모두 더하면 기록', { kind: 'jump', on: 'all', text: '이륙 + 비행 + 착지' }),
      ],
      notes: [
        '제자리멀리뛰기 기록은 세 부분으로 나눠 볼 수 있어요. 이륙 거리는 발이 떨어질 때 무게중심이 발끝보다 앞으로 나간 거리, 비행 거리는 공중에서 무게중심이 간 거리, 착지 거리는 닿을 때 발이 무게중심보다 앞에 있는 거리예요.',
        '질문: 세 부분 가운데 연습으로 가장 쉽게 바꿀 수 있는 것은 무엇일까요?',
        '이 자료는 준비 → 밀기 → 팔 → 이륙 → 공중 → 착지 순서로 하나씩 살펴봐요. 노란 점이 무게중심이고, 파란 막대는 무게중심에서 발까지의 방향이에요.',
        '그림 속 세 거리의 비율은 보기 쉽게 정한 것이에요.',
      ],
      ref: WAKAI,
    },
    ...P.ssc.scenes,
    ...P.force.scenes,
    P.impulse.scenes[0],
    ...P.chain.scenes,
    {
      title: '팔을 흔들면 더 멀리',
      steps: [
        step('팔로 +21%', '세 사람의 평균', { kind: 'bars', title: '뛴 거리', unit: 'm', bars: [['팔을 못 쓸 때', 1.72], ['팔을 흔들 때', 2.09]], note: 'Ashby · Heegaard 2002 · 성인 남자 3명' }),
        ...ARM_WHY.map((_, i) => step(['에너지 전달', '다리를 돕는다', '균형을 잡는다'][i], ['가장 큰 까닭', '더 큰 힘을 낸다', '착지가 좋아진다'][i], { kind: 'rows', rows: ARM_WHY, on: i + 1 })),
      ],
      notes: [
        'Ashby · Heegaard(2002)는 성인 남자 3명에게 팔을 자유롭게 쓸 때와 못 쓰게 할 때로 나눠 뛰게 했어요. 팔을 쓰면 1.72 m에서 2.09 m로 평균 21.2% 더 멀리 갔어요. 이륙 속도는 12.7% 빨랐고, 늘어난 거리의 71%가 이 속도 때문이었어요.',
        '세 사람의 결과라서 우리 반이 똑같이 21% 늘지는 않아요. 직접 재서 비교해 보는 것이 좋아요.',
        '까닭은 세 가지로 설명해요. 팔을 흔드는 어깨 근육의 일이 몸으로 전해지고, 팔이 위로 빨라질 때 몸을 아래로 눌러 다리 근육이 더 큰 힘을 내며, 공중에서 몸이 앞으로 도는 것을 막아 줘요. Zhou 등(2020)의 정리에서는 첫째, 에너지 전달을 주된 까닭으로 봤어요.',
        '쓰는 법: 앉을 때 팔을 뒤로, 밀 때 팔을 앞 · 위로 크게 흔들어요. 흔한 실수는 팔이 다리보다 늦게 나오는 것이에요.',
      ],
      ref: `${ASHBY} · Zhou 외 2020, PMC7762633`,
    },
    ...P.projectile.scenes,
    {
      title: '왜 45°로 뛰지 않을까',
      steps: [
        step('각도와 속도', '높이 뛰면 느려진다', { kind: 'calc', rows: [['각도를 높이면', '이륙 속도가 준다'], ['이륙 · 착지 거리도', '조금씩 준다']], ans: '45°보다 낮은 쪽이 유리', study: 'Wakai · Linthorne 2005 · 남자 5명' }),
        step('계산과 실제', '차이는 작았다', { kind: 'calc', rows: [['계산한 각도', '19~27°'], ['스스로 고른 각도', '31~39°']], ans: '거리 차이는 작았다', study: 'Wakai · Linthorne 2005 · 남자 5명' }),
      ],
      notes: [
        'Wakai · Linthorne(2005)는 운동을 하는 남자 5명에게 여러 각도로 뛰게 했어요. 각도가 커질수록 이륙 속도가 줄었고, 그래서 계산으로 구한 가장 좋은 각도는 19~27°로 45°보다 훨씬 작았어요.',
        '그런데 사람들이 스스로 고른 각도는 31~39°였고, 그 때문에 잃은 거리는 작았어요. 그러니 각도를 억지로 맞추기보다 속도를 키우는 쪽이 낫다고 볼 수 있어요.',
        '성인 5명의 결과예요. 학생에게 "몇 도로 뛰어라"라고 정해 주는 근거로 쓰지는 않아요.',
      ],
      ref: WAKAI,
    },
    ...P.com.scenes,
    {
      title: '착지: 뻗되 주저앉지 않기',
      steps: [
        step('발을 앞으로', '무게중심이 넘어간다', { kind: 'jump', on: 'reach', text: '알맞게 뻗은 착지' }),
        step('너무 뻗으면', '뒤로 주저앉는다', { kind: 'jump', on: 'sit', text: '욕심낸 착지' }),
      ],
      notes: [
        '발을 앞으로 뻗을수록 착지 거리가 늘지만, 몸이 앞으로 가던 속도로 발 위를 넘어갈 수 있어야 해요. 너무 뻗으면 무게중심이 발을 넘지 못하고 뒤로 주저앉아요.',
        '육상 멀리뛰기 규칙처럼 보통 출발선에서 가장 가까운 자국까지 재요. 엉덩이나 손이 뒤에 닿으면 그만큼 짧아져요.',
        '쓰는 법: 발뒤꿈치가 닿는 순간 무릎을 굽히고 팔을 앞으로 보내 몸이 발 위로 넘어가게 해요.',
        '흔한 실수: 무릎을 편 채 뻗기, 닿은 뒤에 상체를 뒤로 젖히기.',
      ],
      ref: `${WAKAI} · ${ASHBY}`,
    },
    ...P.impulse.scenes.slice(1),
    {
      title: '직접 해 보기',
      steps: TRY.map((_, i) => step(['팔 비교', '멈춤 비교', '까닭 쓰기'][i], ['평균으로 비교', 'SSC를 확인', '원리와 잇기'][i], { kind: 'rows', rows: TRY, on: i + 1 })),
      notes: [
        '활동지: ① 팔을 허리에 붙이고 3번, 팔을 흔들며 3번 뛰어 평균을 구해요. ② 앉아서 2초 멈췄다 3번, 바로 3번 뛰어 평균을 구해요. ③ 차이가 난 까닭을 오늘 배운 원리로 한 문장씩 써요.',
        '순서 때문에 결과가 달라지지 않게, 반의 절반은 순서를 바꿔서 해요. 번호로 기록하고, 다른 학생의 기록과 견주어 순위를 매기지 않아요.',
        '앱의 [수업 도구 → 자세 분석]에서 옆에서 찍은 영상으로 이륙 · 착지 순간과 각도를 볼 수 있어요. 영상은 기기 안에서만 다뤄요.',
        '안전: 준비운동을 하고, 미끄럽지 않은 바닥이나 매트에서 한 사람씩 뛰어요. 무릎이나 발목이 아픈 학생은 측정 대신 기록을 맡겨요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    ...P.ssc.asks,
    ...P.force.asks,
    ...P.chain.asks,
    ...P.projectile.asks,
    { q: '연구에서 가장 멀리 뛰려면 무엇이 더 중요했나요?', options: ['정확히 45°로 뛰기', '빠르게 이륙하기', '공중에서 팔 젓기'], answer: 1, why: '각도 차이로 잃는 거리는 작았다', ref: WAKAI },
    ...P.com.asks,
    ...P.impulse.asks,
  ],
  sources: [
    { label: 'Ashby BM, Heegaard JH. Role of arm motion in the standing long jump. J Biomech 35:1631–1637 (초록)', edition: '2002', url: 'https://doi.org/10.1016/S0021-9290(02)00239-7' },
    { label: 'Wakai M, Linthorne NP. Optimum take-off angle in the standing long jump. Hum Mov Sci 24:81–96 (초록)', edition: '2005', url: 'https://doi.org/10.1016/j.humov.2004.12.001' },
    { label: 'Zhou H 외. 제자리멀리뛰기 생체역학 리뷰', edition: '2020', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7762633/' },
    { label: 'Bobbert MF 외. Why is countermovement jump height greater than squat jump height? (초록)', edition: '1996', url: 'https://doi.org/10.1097/00005768-199611000-00009' },
    { label: 'Van Hooren B, Zolotarjova J. 반동 점프와 스쿼트 점프의 차이 리뷰 (초록)', edition: '2017', url: 'https://doi.org/10.1519/JSC.0000000000001913' },
    { label: 'Fukutani A 외. 신장-단축 주기의 근육 기전 리뷰', edition: '2020', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7820781/' },
    { label: 'McHugh MP 외. Effect of countermovement depth (초록)', edition: '2024', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11208864/' },
    { label: 'Pommerell F 외. Influence of countermovement depth (초록)', edition: '2024', url: 'https://doi.org/10.1016/j.jelekin.2024.102945' },
    { label: 'Bobbert MF, van Ingen Schenau GJ. Coordination in vertical jumping (초록)', edition: '1988', url: 'https://doi.org/10.1016/0021-9290(88)90175-3' },
    { label: 'Chiu LZ 외. Proximal-to-distal sequencing in vertical jumping (초록)', edition: '2014', url: 'https://doi.org/10.1519/JSC.0000000000000388' },
    { label: 'OpenStax, College Physics 2e — 3.4 · 4.3 · 4.4 · 5.1 · 7.2 · 8.1 · 8.2', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/3-4-projectile-motion' },
    { label: 'OpenStax, University Physics 1 — 9.6 Center of Mass', edition: '1권', url: 'https://openstax.org/books/university-physics-volume-1/pages/9-6-center-of-mass' },
  ],
}
