import type { BodyDeck, BodyFig, BodyStep, MechFig } from './bodyDecks'

/** 인체의 축과 지레 (2026-12-28). 숫자는 교재 예제이거나 화면에 「예시 숫자」라고 적는다 */
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })
type L = Extract<MechFig, { kind: 'lever' }>
const lever = (of: L['of'], on?: L['on']): BodyFig => ({ kind: 'lever', of, ...(on && { on }) })
const OSU = '오리건주립대 A&P 11.2'
const PHY = 'OpenStax 물리'

export const LEVER_DECK: BodyDeck = {
  id: 'levers',
  field: '운동역학',
  name: '인체의 축과 지레',
  summary: '움직임의 면과 축 · 지레 세 가지 · 돌림힘',
  cover: lever('arm'),
  standards: ['[12스과02-01]', '[12스과02-02]'],
  links: [
    { label: '3D로 보기: 팔꿈치 굴곡', url: 'https://huhonduk-glitch.github.io/body3d/?move=curl' },
    { label: '3D로 보기: 무릎 신전', url: 'https://huhonduk-glitch.github.io/body3d/?move=kick' },
  ],
  scenes: [
    {
      title: '움직임의 면과 축',
      steps: [step('시상면', '좌우 축을 중심으로', { kind: 'plane', on: 'sagittal' }), step('이마면', '앞뒤 축을 중심으로', { kind: 'plane', on: 'frontal' }), step('수평면', '위아래 축을 중심으로', { kind: 'plane', on: 'transverse' })],
      notes: [
        '몸의 움직임은 "어느 면에서, 어느 축을 중심으로 도는가"로 말할 수 있어요. 축은 언제나 면과 직각이에요.',
        '시상면은 몸을 왼쪽과 오른쪽으로 나누는 면이에요. 좌우로 뻗은 축을 중심으로 돌아요. 앞구르기, 무릎 굴곡(굽히기)과 신전(펴기)이 여기에 들어가요.',
        '이마면은 몸을 앞과 뒤로 나누는 면이에요. 앞뒤로 뻗은 축을 중심으로 돌아요. 옆돌기, 팔을 옆으로 들기가 여기에 들어가요.',
        '수평면은 몸을 위와 아래로 나누는 면이에요. 위아래로 선 축을 중심으로 돌아요. 제자리 돌기, 고개 젓기가 여기에 들어가요.',
        '책마다 이름이 달라요. 시상면 = 전후면, 이마면 = 관상면 · 좌우면, 수평면 = 횡단면이에요.',
        '학생 활동: 연필을 배꼽 앞에서 좌우 · 앞뒤 · 위아래로 들고, 그 연필을 축으로 도는 동작을 하나씩 말해 보세요.',
        '실제 동작은 여러 면이 섞일 때가 많아요. 그림의 사람은 방향만 보이게 단순하게 그렸어요.',
      ],
      ref: 'OpenStax A&P 1.6 · Human Kinetics',
    },
    {
      title: '몸은 지레다',
      flow: true,
      steps: [
        step('뼈는 지렛대', '단단한 막대', lever('arm', [])),
        step('관절은 받침점', '도는 중심', lever('arm', ['F'])),
        step('힘점', '근육이 당기는 곳', lever('arm', ['F', 'E'])),
        step('작용점', '무게가 걸리는 곳', lever('arm', ['F', 'E', 'L'])),
      ],
      notes: [
        '지레는 단단한 막대가 한 점을 중심으로 도는 도구예요. 몸에서는 뼈가 막대, 관절이 받침점이에요.',
        '힘점은 근육(힘줄)이 뼈에 붙어 당기는 자리예요. 위팔두갈래근은 팔꿈치 바로 앞 아래팔뼈에 붙어 있어요.',
        '작용점은 무게(저항)가 걸리는 자리예요. 저항점이라고도 해요. 여기서는 손에 든 아령의 무게예요.',
        '이 자료의 모든 그림에서 받침점은 노란 삼각형, 힘점은 빨간 동그라미, 작용점은 파란 네모예요.',
        '아래팔 자체의 무게도 있어요. 그것은 손이 아니라 아래팔 가운데쯤에 걸려요. 뒤의 계산에서 함께 넣어 볼게요.',
      ],
      ref: `${OSU} · ${PHY} 9.6`,
    },
    {
      title: '지레는 세 가지',
      steps: [step('1종 지레', '가운데가 받침점', { kind: 'classes', on: [1] }), step('2종 지레', '가운데가 작용점', { kind: 'classes', on: [2] }), step('3종 지레', '가운데가 힘점', { kind: 'classes', on: [3] }), step('가운데를 보자', '받 · 작 · 힘', { kind: 'classes', on: [1, 2, 3] })],
      notes: [
        '지레의 종류는 세 점 가운데 "무엇이 가운데 있는가"로만 정해요.',
        '1종은 받침점, 2종은 작용점, 3종은 힘점이 가운데예요. 1 · 2 · 3 순서로 "받 · 작 · 힘"이라고 외우면 쉬워요.',
        '힘이 센지, 큰지로 나누는 것이 아니에요.',
      ],
      ref: OSU,
    },
    {
      title: '도구에서 찾기',
      steps: [step('시소', '1종', lever('seesaw')), step('외바퀴 손수레', '2종', lever('barrow')), step('핀셋', '3종', lever('tweezers'))],
      notes: [
        '시소: 가운데 받침대가 받침점이에요. 한쪽을 누르면 반대쪽이 올라가요. 가위도 1종이에요.',
        '외바퀴 손수레: 바퀴가 받침점, 짐이 가운데, 손잡이가 힘점이에요. 짐보다 먼 곳을 들기 때문에 적은 힘으로 들 수 있어요.',
        '핀셋: 붙어 있는 끝이 받침점, 손가락으로 누르는 곳이 가운데예요. 힘은 더 들지만 끝을 섬세하고 넓게 움직여요. 그림은 위쪽 다리에 걸리는 힘만 나타냈어요.',
        '학생 활동: 교실에서 지레를 찾아 세 점을 붙임쪽지로 표시해 보세요. (가위, 병따개, 빗자루, 집게)',
      ],
      ref: `${OSU} · ${PHY} 9.5`,
    },
    {
      title: '몸속의 지레',
      steps: [step('목 신전', '고개 들기 · 목뒤 근육', lever('head')), step('발목 저측굴곡', '까치발 · 종아리 근육', lever('heel')), step('팔꿈치 굴곡', '아령 들기 · 위팔두갈래근', lever('arm')), step('무릎 신전', '무릎을 편다 · 허벅지 앞', lever('knee'))],
      notes: [
        '굴곡은 관절을 굽히는 것, 신전은 관절을 펴는 것이에요. 저측굴곡은 발바닥 쪽으로 발목을 굽히는 것, 곧 까치발이에요.',
        '목 신전(고개 들기, 1종): 머리뼈와 목뼈가 만나는 관절이 받침점이에요. 머리의 무게는 앞쪽에 걸리고, 목뒤 근육이 뒤에서 당겨 균형을 잡아요. 고개를 숙이고 휴대폰을 오래 보면 목뒤 근육이 계속 일해야 해요.',
        '발목 저측굴곡(발뒤꿈치 들기, 2종): 앞꿈치를 받침점으로 보면 몸무게는 발목에 걸리고, 종아리 근육이 뒤꿈치를 끌어올려요. 교과서는 보통 이렇게 앞꿈치를 받침점으로 본 2종으로 설명해요. 참고한 교재는 의자에 앉아 뒤꿈치를 드는 예를, 다른 자료는 서서 드는 예를 들어요.',
        '심화: 같은 동작도 발목을 받침점으로 보면 1종으로 해석할 수 있어요. 그래서 "무엇을 받침점으로 보았는가"를 먼저 말해야 해요.',
        '팔꿈치 굴곡(아령 들기, 3종): 힘점이 팔꿈치와 손 사이에 있어요.',
        '무릎 신전(앉아서 무릎을 펴는 동작, 3종): 무릎이 받침점, 무릎뼈를 지난 힘줄이 정강뼈 위쪽을 당겨요. 작용점은 정강이와 발의 무게예요.',
        '우리 몸에는 3종 지레가 가장 많아요.',
      ],
      ref: `${OSU} · OpenStax A&P 11.6 · CrossFit 지레 해부학 3편(발목을 받침점으로 보는 견해)`,
    },
    {
      title: '돌리는 힘',
      flow: true,
      steps: [step('힘팔과 저항팔', '축에서 힘까지의 거리', { kind: 'torque', on: 'arms' }), step('돌림힘', '힘 × 수직 거리', { kind: 'torque', on: 'calc' }), step('각도가 바뀌면', '수직 거리도 바뀐다', { kind: 'torque', on: 'bent' })],
      notes: [
        '돌림힘(토크)은 물체를 돌리는 효과예요. 돌림힘 = 힘 × 축에서 힘의 작용선까지의 수직 거리. 문을 열 때 경첩에서 먼 손잡이를 미는 것과 같아요.',
        '받침점에서 힘점의 힘까지의 거리를 힘팔, 작용점의 무게까지의 거리를 저항팔이라고 해요.',
        '계산(교재 예제): 책 4 kg을 38 cm 앞의 손에, 아래팔 2.5 kg의 무게중심은 16 cm 앞, 근육은 4 cm 앞에 붙어 있다고 해요.',
        '(16 cm × 24.5 N + 38 cm × 39.2 N) ÷ 4 cm = 약 470 N. 팔과 책의 무게를 더한 64 N의 약 7배예요. 가만히 들고만 있어도 근육은 이렇게 큰 힘을 내요.',
        '팔을 굽혀 올리면 무게의 작용선이 팔꿈치 쪽으로 가까워져요. 60° 올리면 저항팔은 38 cm에서 19 cm로 줄어요. 아래팔이 수평일 때 가장 무겁게 느껴지는 까닭이에요. 이때 힘팔도 함께 바뀌지만 그림에는 저항팔만 나타냈어요.',
        '계산이 어려운 반은 가운데 장을 건너뛰어도 이어져요.',
      ],
      ref: `${PHY} 9.2 · 9.6 예제 9.4`,
    },
    {
      title: '손해와 이득',
      steps: [step('힘은 손해', '무게보다 큰 힘이 든다', { kind: 'gain', on: 'force' }), step('속도는 이득', '손발이 멀리 · 빠르게', { kind: 'gain', on: 'speed' })],
      notes: [
        '3종 지레는 힘팔이 저항팔보다 짧아요. 그래서 근육은 무게보다 훨씬 큰 힘을 내야 해요. 힘으로는 손해예요.',
        '대신 근육이 붙은 곳이 조금만 움직여도 손발은 크게 움직여요. 앞의 예(4 cm와 38 cm)라면 9.5배예요. 같은 시간에 더 멀리 가니 더 빨라요.',
        '던지기, 차기, 치기에 유리한 몸이에요. 지레는 힘과 거리를 맞바꿀 뿐, 일의 양을 늘려 주지는 않아요.',
        '질문: "우리 몸이 모두 2종 지레였다면 무엇이 좋고 무엇이 불편했을까?"',
      ],
      ref: `${OSU} · ${PHY} 9.5 · 9.6`,
    },
    {
      title: '아령은 왜 멀면 무거울까',
      steps: [step('몸 가까이', '저항팔이 짧다', { kind: 'reach', on: 'near' }), step('몸에서 멀리', '저항팔이 3배', { kind: 'reach', on: 'far' })],
      notes: [
        '같은 아령인데 팔을 뻗으면 훨씬 무거워요. 아령의 무게는 그대로지만 어깨에서 아령까지의 거리가 길어졌기 때문이에요.',
        '예시 숫자로 계산해 보면, 20 N 아령을 어깨에서 20 cm에 두면 돌림힘은 4 N·m, 60 cm에 두면 12 N·m로 3배예요. 팔의 무게는 뺀 계산이에요.',
        '그래서 무거운 물건은 몸에 붙여 드는 것이 좋아요. 허리에 걸리는 돌림힘도 같은 까닭으로 줄어요.',
        '맨몸 운동도 같아요. 윗몸일으키기에서 손을 가슴에 얹을 때보다 머리 뒤에 둘 때 더 힘들어요.',
      ],
      ref: `${PHY} 9.2 · 9.6 (숫자는 계산을 위한 예시)`,
    },
    {
      title: '배트를 짧게 잡으면',
      steps: [step('길게 잡기', '무거운 쪽이 멀다', { kind: 'bat', on: 'long' }), step('짧게 잡기', '무거운 쪽이 가깝다', { kind: 'bat', on: 'short' })],
      notes: [
        '이 장은 지레가 아니라 회전 관성 이야기예요. 비슷해 보이지만 다른 개념이라 나눠서 설명해요.',
        '회전 관성은 "돌리기 어려운 정도"예요. 무게가 도는 축에서 멀수록 커지는데, 거리가 2배면 4배로 커져요(거리의 제곱).',
        '배트를 짧게 잡으면 무거운 쪽이 축에 가까워져 회전 관성이 작아져요. 같은 힘으로 더 쉽게, 더 빨리 돌리기 시작할 수 있어요.',
        '대신 배트 끝까지의 거리가 짧아져, 똑같은 빠르기로 돈다면 끝의 속도는 느려져요. 그래서 상황에 따라 골라요.',
        '학생 활동: 라켓이나 배트를 길게, 짧게 잡고 가볍게 돌려 느낌을 비교해 보세요. 주위에 사람이 없는지 먼저 확인해요.',
      ],
      ref: `${PHY} 10.3`,
    },
  ],
  asks: [
    { q: '물음표 자리는?', fig: { kind: 'lever', of: 'arm', ask: 'E' }, options: ['받침점', '힘점', '작용점'], answer: 1, why: '근육이 붙어 당기는 곳', ref: OSU },
    { q: '물음표 자리는?', fig: { kind: 'lever', of: 'heel', ask: 'F' }, options: ['받침점', '힘점', '작용점'], answer: 0, why: '앞꿈치를 중심으로 발이 돈다', ref: OSU },
    { q: '가운데에 작용점이 있는 지레는?', options: ['1종', '2종', '3종'], answer: 1, why: '1 · 2 · 3종 = 받 · 작 · 힘', ref: OSU },
    { q: '우리 몸에 가장 많은 지레는?', options: ['1종', '2종', '3종'], answer: 2, why: '힘은 손해지만 손발이 멀리 · 빠르게 움직인다', ref: OSU },
    { q: '팔을 뻗어 든 아령이 더 무겁게 느껴지는 까닭은?', options: ['아령이 무거워져서', '어깨에서 거리가 멀어져서', '근육이 짧아져서'], answer: 1, why: '돌림힘 = 힘 × 수직 거리', ref: `${PHY} 9.2` },
  ],
  sources: [
    { label: 'Oregon State University, Anatomy & Physiology 2e — 11.2 The Organization of Muscle Fascicles (지레의 종류와 몸의 예)', edition: '2판', url: 'https://open.oregonstate.education/anatomy2e/chapter/organization-muscle-fascicles/' },
    { label: 'OpenStax, College Physics 2e — 9.2 The Second Condition for Equilibrium', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/9-2-the-second-condition-for-equilibrium' },
    { label: 'OpenStax, College Physics 2e — 9.5 Simple Machines', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/9-5-simple-machines' },
    { label: 'OpenStax, College Physics 2e — 9.6 Forces and Torques in Muscles and Joints', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/9-6-forces-and-torques-in-muscles-and-joints' },
    { label: 'OpenStax, College Physics 2e — 10.3 Rotational Inertia', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/10-3-dynamics-of-rotational-motion-rotational-inertia' },
    { label: 'OpenStax, Anatomy and Physiology 2e — 1.6 Anatomical Terminology', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology' },
    { label: 'Human Kinetics, Anatomical planes and axes of movement', edition: '발췌', url: 'https://us.humankinetics.com/blogs/excerpt/anatomical-planes-and-axes-of-movement' },
    { label: 'CrossFit, Anatomy of Levers Part 3 (발목 저측굴곡의 다른 해석)', edition: '온라인', url: 'https://www.crossfit.com/essentials/anatomy-of-levers-part-3' },
  ],
}
