import { overNet, range } from '../lib/projectile'
import type { BodyDeck } from './bodyDecks'
import { PRINCIPLES as P, rowSteps, step } from './principles'

/** 야구 타격 · 핸드볼 슛 · 테니스 서브 속 과학 원리 (2026-12-29) */
const ORI = 'Orishimo 외 2024, Sports Biomech'
const WELCH = 'Welch 외 1995, J Orthop Sports Phys Ther'
const BATS = 'Penn State · Physics of Baseball Bats'
const WAGNER = 'Wagner 외 2012, J Sports Sci'
const WAGNER3 = 'Wagner 외 2014, Scand J Med Sci Sports'
const COLOMAR = 'Colomar 외 2022, Int J Sports Physiol Perform'
const STANDARDS = ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]']
const WAGNER3_SOURCE = { label: 'Wagner H 외. Handball throw, tennis serve and volleyball spike (초록)', edition: '2014', url: 'https://doi.org/10.1111/j.1600-0838.2012.01503.x' }
const PHYSICS = (parts: string, page: string) => ({ label: `OpenStax, College Physics 2e — ${parts}`, edition: '2판', url: `https://openstax.org/books/college-physics-2e/pages/${page}` })

/** 타격 예시: 공 0.145 kg이 30 m/s로 와서 40 m/s로 나감, 0.0007초 */
const HIT = { kg: 0.145, inn: 30, out: 40, t: 0.0007 }
const hitJ = HIT.kg * (HIT.inn + HIT.out)
/** 타구 예시: 1 m 높이에서 맞아 나감, 공기 저항 없음 */
const FLY = { v: 40, deg: 30, h: 1 }
const flyMax = [range(FLY.v, 45, FLY.h), 42] as const
const fly = (name: string, v: number, deg: number) => ({ name, v, deg, h: FLY.h })
const far = (v: number, deg: number) => `${range(v, deg, FLY.h).toFixed(0)} m`
const B_THREE = [
  ['앞발', '땅을 세게 딛고 버틴다'],
  ['몸통과 팔', '골반 → 어깨 → 배트로 잇는다'],
  ['맞는 순간', '아주 짧은 시간에 큰 힘이 오간다'],
] as const
const B_ORDER = [
  ['골반 돌림', '앞발을 딛고 먼저 돈다'],
  ['어깨 돌림', '골반을 뒤따라 더 빨리 돈다'],
  ['배트', '끝이 가장 빨라진다'],
] as const
const B_USE = [
  ['배트를 몸 가까이', '돌기 시작할 때 팔을 모은다'],
  ['맞힐 때 뻗기', '끝이 도는 길을 길게 한다'],
  ['끝까지 돌리기', '맞히고 멈추려 하지 않는다'],
] as const
const B_TRY = [
  ['팔로만 치기와 몸으로 치기', '티 위의 공으로 다섯 번씩'],
  ['길게 쥐기와 짧게 쥐기', '맞은 수와 거리를 함께 적기'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const BASEBALL_BATTING: BodyDeck = {
  id: 'baseball-batting',
  field: '운동역학',
  sport: 'baseball',
  also: ['softball', 'teeball'],
  name: '야구 타격',
  summary: '운동 사슬 · 회전 · 충격량',
  cover: { kind: 'spin', dir: 'back', on: 'air', text: '백스핀 걸린 타구는 덜 떨어진다' },
  standards: STANDARDS,
  links: [{ label: '자세 분석으로 내 스윙 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '타격의 세 순간',
      steps: rowSteps(B_THREE, ['앞발', '몸통과 팔', '맞는 순간'], ['버틴다', '이어 돌린다', '0.001초']),
      notes: [
        '질문: 팔 힘이 센 사람이 꼭 멀리 칠까요? 앞발은 왜 딛고 칠까요?',
        '앞발 → 몸통과 팔 → 맞는 순간 순서로 봐요. 야구뿐 아니라 소프트볼과 티볼의 타격에도 같은 원리예요.',
        '연구는 대부분 선수를 잰 것이에요. 우리 반에서는 숫자보다 순서를 봐요.',
      ],
      ref: 'PE LOG 차례',
    },
    {
      title: '앞발이 벽이 된다',
      steps: [
        step('앞발의 힘', '세게 버틴다', { kind: 'calc', rows: [['앞발이 누른 힘', '몸무게의 1.6배'], ['배트 속도', '평균 30 m/s']], ans: '세게 버틸수록 빨랐다', study: 'Orishimo 외 2024 · 대학 야구 선수 20명' }),
      ],
      notes: [
        'Orishimo 등(2024)은 대학 야구 선수 20명이 티 위의 공을 칠 때를 쟀어요. 앞발로 땅을 세게 누르고 뒤로 버틴 선수일수록 배트가 빨랐어요.',
        '왜: 앞으로 가던 몸이 앞발에서 멈추면, 그 움직임이 골반과 몸통의 돌림으로 바뀌어요. 문을 밀 때 경첩이 버텨야 문이 도는 것과 비슷해요.',
        '쓰는 법: 가볍게 앞으로 딛고, 맞는 순간에는 앞쪽 무릎 신전으로 버텨요.',
        '흔한 실수: 앞무릎이 굽은 채 몸이 앞으로 쏠리기, 뒷발에 무게를 남긴 채 팔로만 치기.',
      ],
      ref: ORI,
    },
    {
      title: '골반에서 배트로',
      flow: true,
      steps: rowSteps(B_ORDER, ['골반 돌림', '어깨 돌림', '배트'], ['먼저 돈다', '뒤따라 돈다', '끝이 빠르다']),
      notes: [
        '타격도 운동 사슬이에요. 골반이 먼저 돌고, 어깨가 뒤따르고, 배트 끝이 가장 빨라져요.',
        'Welch 등(1995)의 측정에서 골반은 1초에 714°, 어깨는 937° 도는 빠르기까지 올랐고, 배트는 31 m/s였어요. 몇 사람을 쟀는지는 초록에 나오지 않아요.',
        '흔한 실수: 골반과 어깨를 한꺼번에 돌리기. 그러면 이어받을 속도가 없어요.',
      ],
      ref: WELCH,
    },
    {
      ...P.rotation.scenes[0],
      notes: [
        ...P.rotation.scenes[0].notes.slice(0, 3),
        '타격은 발이 땅에 붙어 있어 돌리는 힘을 계속 줄 수 있어요. 그래서 위의 계산과 똑같이 3배가 되지는 않아요. 손과 배트를 몸 가까이 둘 때 돌리기 쉽다는 점은 같아요.',
        '그림의 붉은 점은 무게를 나눠 표시한 것이에요. 크기와 자리는 단순하게 그렸어요.',
      ],
    },
    {
      title: '모았다가 뻗는다',
      steps: [
        ...rowSteps(B_USE, ['몸 가까이', '뻗기', '끝까지'], ['돌기 쉽다', '끝이 빨라진다', '멈추지 않는다']),
        step('계산해 보기', '반지름 × 도는 빠르기', { kind: 'calc', rows: [['짧게 쥐면', '0.9 × 30 = 27 m/s'], ['길게 쥐면', '1.0 × 30 = 30 m/s']], ans: '길면 빠르지만 돌리기 어렵다' }),
      ],
      notes: [
        '돌기 시작할 때 손과 배트를 몸 가까이 두면 돌리기 쉬워 빨리 돌아요. 맞힐 때 팔을 뻗으면 배트가 도는 길이 길어져 끝이 빨라져요.',
        '계산: 도는 중심에서 맞는 곳까지 0.9 m와 1.0 m이고 1초에 30라디안(약 5바퀴) 돈다면 27 m/s와 30 m/s예요. 계산을 위한 예시 숫자예요.',
        '하지만 길고 무거운 배트는 도는 빠르기 자체가 줄어요. 내가 빨리 돌릴 수 있는 배트를 고르는 것이 먼저예요. 힘이 약하면 짧게 쥐어요.',
      ],
      ref: 'OpenStax 물리 6.1 · 10.5',
    },
    {
      title: '맞는 시간은 0.001초',
      steps: [
        step('계산해 보기', '충격량 ÷ 시간', { kind: 'calc', rows: [['속도의 변화', `${HIT.inn} + ${HIT.out} = ${HIT.inn + HIT.out} m/s`], ['충격량', `${HIT.kg} × ${HIT.inn + HIT.out} = ${hitJ.toFixed(1)} N·s`], ['평균 힘', `${hitJ.toFixed(1)} ÷ ${HIT.t}초`]], ans: `약 ${(Math.round(hitJ / HIT.t / 100) * 100).toLocaleString('en-US')} N` }),
      ],
      notes: [
        '야구공과 배트가 닿아 있는 시간은 약 0.0007초예요(Penn State 자료). 눈을 한 번 깜박이는 시간보다 훨씬 짧아요.',
        `계산: ${HIT.kg} kg인 공이 ${HIT.inn} m/s로 와서 ${HIT.out} m/s로 나가면 충격량은 약 ${hitJ.toFixed(1)} N·s, 평균 힘은 약 ${(Math.round(hitJ / HIT.t / 100) * 100).toLocaleString('en-US')} N이에요. 1,500 kg쯤 되는 물건의 무게와 비슷해요. 공의 속도는 계산을 위한 예시 숫자예요.`,
        '이렇게 짧은 동안에는 손으로 더 밀 틈이 없어요. 맞기 전에 배트를 얼마나 빠르게 만들었는지, 어디에 맞혔는지로 정해져요.',
        '흔한 실수: 맞는 순간에 힘을 주려고 어깨가 굳기. 끝까지 부드럽게 돌려요.',
      ],
      ref: `${BATS} · OpenStax 물리 8.2`,
    },
    {
      title: '타구의 속도와 각도',
      steps: [
        step('속도', '빠를수록 멀리', { kind: 'paths', max: flyMax, paths: [fly('30 m/s', 30, FLY.deg), fly('35 m/s', 35, FLY.deg), fly('40 m/s', 40, FLY.deg)], text: '공기를 뺀 계산 · 실제는 훨씬 짧다' }),
        step('각도', '너무 낮으면 짧다', { kind: 'paths', max: flyMax, paths: [fly('15°', FLY.v, 15), fly('30°', FLY.v, 30), fly('45°', FLY.v, 45)], text: '공기를 뺀 계산 · 실제는 훨씬 짧다' }),
      ],
      notes: [
        `계산: 1 m 높이에서 30°로 맞은 공이 공기가 없는 곳을 날면 30 m/s일 때 ${far(30, 30)}, 40 m/s일 때 ${far(40, 30)}를 가요. 속도가 거리를 가장 크게 바꿔요. 모두 계산을 위한 예시 숫자예요.`,
        `같은 40 m/s에서 각도가 15°면 ${far(40, 15)}, 30°면 ${far(40, 30)}, 45°면 ${far(40, 45)}예요.`,
        '실제 타구는 공기 저항 때문에 이보다 훨씬 짧게 가요. 저항은 속도의 제곱에 비례해서 빠른 타구일수록 많이 줄어요. 백스핀이 걸리면 조금 더 오래 떠 있어요. 그래서 45°가 가장 멀리 간다고 말할 수 없어요.',
        '티볼에서는 공이 느리고 수비가 있으니, 높이 띄우는 것보다 빠르고 낮은 타구가 유리할 때가 많아요.',
      ],
      ref: 'OpenStax 물리 3.4의 식으로 계산 (숫자는 예시) · 5.2',
    },
    P.air.scenes[0],
    {
      title: '직접 해 보기',
      steps: rowSteps(B_TRY, ['몸통 비교', '쥐는 곳 비교', '까닭 쓰기'], ['다섯 번씩', '거리와 맞은 수', '원리와 잇기']),
      notes: [
        '활동지: ① 티 위의 공을 발을 붙이고 팔로만, 앞발을 딛고 몸으로 다섯 번씩 쳐서 거리를 적어요. ② 배트를 길게 쥘 때와 짧게 쥘 때 맞은 수와 거리를 함께 적어요. ③ 차이가 난 까닭을 한 문장씩 써요.',
        '폰 자세 분석으로 옆에서 찍으면 골반이 어깨보다 먼저 도는지 볼 수 있어요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 치는 사람 둘레 5 m 안에는 아무도 서지 않아요. 치고 나서 배트를 던지지 않고 내려놓아요. 부드러운 티볼용 공을 써요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    { q: '타격에서 먼저 도는 순서는?', options: ['배트', '골반', '어깨'], answer: [1, 2, 0], why: '큰 부분에서 작은 부분으로 이어진다', ref: WELCH },
    { q: '배트가 빨랐던 선수의 앞발은?', options: ['땅에서 떨어져 있었다', '땅을 더 세게 누르며 버텼다', '앞으로 미끄러졌다'], answer: 1, why: '버텨야 몸통의 돌림으로 바뀐다', ref: ORI },
    ...P.rotation.asks,
    { q: '공의 속도를 정하는 것은 주로?', options: ['맞은 뒤 손으로 미는 힘', '맞기 전 배트의 속도와 맞은 자리', '배트의 색'], answer: 1, why: '닿는 시간이 0.001초도 안 된다', ref: BATS },
    ...P.air.asks,
  ],
  sources: [
    { label: 'Orishimo KF 외. Lower extremity factors associated with bat speed (초록)', edition: '2024', url: 'https://doi.org/10.1080/14763141.2023.2269418' },
    { label: 'Welch CM 외. Hitting a baseball: a biomechanical description (초록)', edition: '1995', url: 'https://doi.org/10.2519/jospt.1995.22.5.193' },
    { label: 'Penn State, D. Russell. Physics and Acoustics of Baseball & Softball Bats', edition: '웹', url: 'https://www.acs.psu.edu/drussell/bats/impulse.html' },
    { label: 'NASA Glenn Research Center. Lift of a Baseball', edition: '웹', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-of-a-baseball/' },
    PHYSICS('3.4 · 5.2 · 6.1 · 8.2 · 10.5', '8-2-impulse'),
  ],
}

const H_THREE = [
  ['딛고 돌기', '몸통부터 돌려 팔로 잇는다'],
  ['오래 밀기', '공을 뒤에서부터 길게 민다'],
  ['공중에서 고르기', '떠 있는 동안 던질 때를 고른다'],
] as const
const H_ORDER = [
  ['몸통 돌림', '딛는 발 위에서 먼저 돈다'],
  ['팔꿈치 굴곡', '굽혀서 팔을 짧게 만든다'],
  ['어깨 내회전', '마지막에 공이 빨라진다'],
] as const
const H_USE = [
  ['팔꿈치를 어깨 높이로', '팔이 처지면 사슬이 끊긴다'],
  ['공을 뒤로 충분히', '미는 거리가 길어진다'],
  ['상체 숙이기는 늦게', '팔보다 먼저 숙이지 않는다'],
] as const
const H_TRY = [
  ['제자리와 세 걸음', '같은 자리에서 다섯 번씩'],
  ['짧은 뒤로 빼기와 긴 뒤로 빼기', '공이 닿은 곳까지의 시간'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const
const react = (d: number, v: number) => `${d} ÷ ${v} = ${(d / v).toFixed(2)}초`

export const HANDBALL_SHOT: BodyDeck = {
  id: 'handball-shot',
  field: '운동역학',
  sport: 'handball',
  name: '핸드볼 슛',
  summary: '운동 사슬 · 충격량 · 공중',
  cover: { kind: 'rows', rows: H_ORDER, on: 3 },
  standards: STANDARDS,
  links: [{ label: '자세 분석으로 내 슛 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '슛에서 볼 세 가지',
      steps: rowSteps(H_THREE, ['딛고 돌기', '오래 밀기', '공중에서'], ['운동 사슬', '충격량', '무게중심']),
      notes: [
        '질문: 핸드볼 골키퍼는 왜 공을 보고 움직이면 늦을까요? 점프슛은 왜 뛰어서 던질까요?',
        '딛고 돌기 → 오래 밀기 → 공중에서 고르기 순서로 봐요.',
        '핸드볼 공은 한 손에 들어올 만큼 작고 가벼워 던지기의 원리를 배우기 좋아요.',
      ],
      ref: 'PE LOG 차례',
    },
    {
      title: '몸통에서 손까지',
      flow: true,
      steps: [
        ...rowSteps(H_ORDER, ['몸통 돌림', '팔꿈치 굴곡', '어깨 내회전'], ['먼저 돈다', '팔을 접는다', '공이 빨라진다']),
        step('경험이 많으면', '숙이기가 늦다', { kind: 'calc', rows: [['경험이 적은 선수', '상체를 일찍 숙인다'], ['경험이 많은 선수', '상체를 늦게 숙인다']], ans: '공 속도도 더 빨랐다', study: 'Wagner 외 2012 · 남자 선수 24명' }),
      ],
      notes: [
        '던지기도 운동 사슬이에요. 몸통이 돌고, 팔꿈치 굴곡(굽히기)이 나온 뒤, 어깨 내회전(위팔이 안쪽으로 도는 움직임)으로 공이 빨라져요.',
        'Wagner 등(2012)은 경험이 적은 · 많은 · 뛰어난 남자 선수 8명씩 모두 24명의 달려와 던지기를 쟀어요. 순서는 세 무리가 같았지만, 경험이 많을수록 상체를 숙이는 때가 늦고 공이 빨랐어요.',
        '같은 연구진의 2014년 연구에서는 핸드볼 슛, 테니스 서브, 배구 스파이크의 순서가 서로 같았어요. 하나를 잘 배우면 다른 종목에도 도움이 되는 까닭이에요.',
        '흔한 실수: 팔꿈치를 어깨 아래로 내리고 밀어 던지기, 상체부터 숙여 팔이 뒤처지기.',
      ],
      ref: `${WAGNER} · ${WAGNER3}`,
    },
    {
      title: '심화 · 충격량과 운동량',
      steps: [
        ...P.impulse.scenes[0].steps.slice(0, 2),
        step('계산해 보기', '공이 얼마나 빨라질까', { kind: 'calc', rows: [['짧게 밀면', '40 N × 0.1초 = 4'], ['길게 밀면', '40 N × 0.2초 = 8'], ['공의 질량', '0.4 kg']], ans: '10 m/s와 20 m/s' }),
      ],
      notes: [
        '질문: 귀 옆에서 바로 던질 때와 공을 뒤로 뺐다가 던질 때, 같은 힘이라면 어느 쪽이 빠를까요?',
        '충격량은 힘과 시간을 곱한 값, 운동량은 질량과 속도를 곱한 값이에요. 충격량만큼 운동량이 바뀌어요. 교육과정에 그대로 나오는 말은 아니어서 심화로 표시했어요.',
        '계산: 0.4 kg인 공을 40 N으로 0.1초 밀면 4 ÷ 0.4 = 10 m/s, 0.2초 밀면 8 ÷ 0.4 = 20 m/s예요. 계산을 위한 예시 숫자예요.',
        '실제로는 천천히 오래 미는 것이 아니라, 미는 거리를 길게 해서 세게 미는 시간을 버는 것이에요.',
      ],
      ref: 'OpenStax 물리 8.1 · 8.2',
    },
    {
      title: '슛에 넣어 보면',
      steps: rowSteps(H_USE, ['팔꿈치 높이', '뒤로 빼기', '숙이기'], ['어깨만큼', '길게 민다', '나중에']),
      notes: [
        '공을 뒤로 충분히 빼면 미는 거리와 시간이 길어져 공이 받는 충격량이 커져요. 그래서 같은 힘으로도 더 빨라져요.',
        '흔한 실수: 급한 마음에 공을 귀 옆에서 바로 밀어 던지기. 수비가 가까우면 짧고 빠르게, 틈이 있으면 길게 고르는 것도 전략이에요.',
        '어깨가 아프면 바로 쉬어요. 하루에 던지는 수를 정해 둬요.',
      ],
      ref: 'OpenStax 물리 8.2',
    },
    P.com.scenes[0],
    {
      title: '점프슛의 좋은 점',
      steps: [
        step('더 가까이', '공중은 규칙 안', { kind: 'calc', rows: [['골 에어리어 선', '골에서 6 m'], ['선 앞에서 뛰어', '1 m 앞으로']], ans: '골 5 m 앞에서 던진다' }),
        step('시간이 준다', '골키퍼의 시간', { kind: 'calc', rows: [['6 m에서', react(6, 20)], ['5 m에서', react(5, 20)]], ans: '더 빨리 정해야 막는다' }),
      ],
      notes: [
        '공격수는 골 에어리어 선을 밟을 수 없지만, 선 밖에서 뛰어 공중에서 던지는 것은 괜찮아요. 땅에 닿기 전에 공을 놓아야 해요.',
        '계산: 공이 20 m/s라면 6 m는 0.30초, 5 m는 0.25초예요. 뛰어 나간 거리와 공의 속도는 계산을 위한 예시 숫자이고, 공이 느려지는 것은 뺐어요.',
        '사람이 보고 움직이기 시작하는 데에도 시간이 걸려요. 그래서 골키퍼는 공이 떠난 뒤가 아니라 몸통과 팔을 보고 미리 준비해요.',
        '공중에서는 나아가는 길을 바꿀 수 없으니, 뛰기 전에 방향을 정하고 공중에서는 던지는 때와 손목만 바꿔요. 팔을 앞으로 휘두르면 나머지 몸은 뒤로 조금 밀리지만, 무게중심이 가는 길은 그대로예요.',
      ],
      ref: 'IHF 규칙 1:4 · 6:1 (골 에어리어)의 거리로 계산',
    },
    P.spin.scenes[0],
    P.impulse.scenes[1],
    {
      title: '직접 해 보기',
      steps: rowSteps(H_TRY, ['걸음 비교', '빼기 비교', '까닭 쓰기'], ['다섯 번씩', '영상으로 재기', '원리와 잇기']),
      notes: [
        '활동지: ① 같은 자리에서 제자리 던지기와 세 걸음 던지기를 다섯 번씩 하고 벽까지 걸린 시간을 느린 영상으로 세요. ② 공을 짧게 뺄 때와 길게 뺄 때를 비교해요. ③ 차이가 난 까닭을 한 문장씩 써요.',
        '거리 ÷ 시간이 공의 평균 속도예요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 사람이 아니라 벽이나 빈 골대에 던져요. 던지는 방향을 같게 하고 줍는 동안 멈춰요. 부드러운 공을 써요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    { q: '경험이 많은 선수가 달랐던 점은?', options: ['상체를 더 일찍 숙였다', '상체를 더 늦게 숙였다', '팔을 먼저 움직였다'], answer: 1, why: '몸통이 돌고 팔이 나올 때까지 기다린다', ref: WAGNER },
    { q: '20 m/s인 공이 6 m를 가는 시간은?', options: ['0.30초', '3초', '1.2초'], answer: 0, why: '6 ÷ 20 = 0.30', ref: '거리 ÷ 속도' },
    ...P.com.asks,
    ...P.spin.asks,
    ...P.impulse.asks,
  ],
  sources: [
    { label: 'Wagner H 외. Skill-dependent proximal-to-distal sequence in team-handball (초록)', edition: '2012', url: 'https://doi.org/10.1080/02640414.2011.617773' },
    WAGNER3_SOURCE,
    { label: 'IHF Rules of the Game — 1:4 · 6:1', edition: '2025-07-01', url: 'https://www.federhandball.it/wp-content/uploads/2025/07/Regolamento-tecnico-di-giuoco-2025-inglese.pdf' },
    { label: 'OpenStax, University Physics 1권 — 9.6 (무게중심)', edition: '1권', url: 'https://openstax.org/books/university-physics-volume-1/pages/9-6-center-of-mass' },
    PHYSICS('5.1 · 8.1 · 8.2', '8-2-impulse'),
  ],
}

/** ITF 규칙 1: 끝줄 ~ 네트 11.885 m, 네트 가운데 0.914 m, 서비스 라인 6.40 m */
const T_COURT = { base: 11.885, net: 0.914, line: 6.4 }
const land = (h: number) => overNet(T_COURT.base, h, T_COURT.net).toFixed(1)
const T_THREE = [
  ['다리에서 라켓까지', '아래에서 위로 이어진다'],
  ['높은 곳에서', '들어갈 수 있는 길이 넓어진다'],
  ['회전을 섞어', '세게 쳐도 떨어뜨린다'],
] as const
const T_ORDER = [
  ['무릎 신전', '굽혔다 펴며 땅을 민다'],
  ['골반 · 몸통 돌림', '다리의 힘을 이어받는다'],
  ['어깨 내회전', '위팔이 돌며 라켓이 빨라진다'],
] as const
const T_USE = [
  ['첫 서브', '빠르게, 회전은 조금'],
  ['두 번째 서브', '회전을 많이 걸어 안전하게'],
  ['공 던져 올리기', '늘 같은 높이와 자리에'],
] as const
const T_TRY = [
  ['무릎 쓰기와 안 쓰기', '같은 자리에서 다섯 번씩'],
  ['회전 없이와 톱스핀', '네트 위 높이와 떨어진 곳'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const TENNIS_SERVE: BodyDeck = {
  id: 'tennis-serve',
  field: '운동역학',
  sport: 'tennis',
  name: '테니스 서브',
  summary: '운동 사슬 · 높이 · 톱스핀',
  cover: { kind: 'spin', dir: 'top', on: 'air', text: '톱스핀은 공을 아래로 누른다' },
  standards: STANDARDS,
  links: [{ label: '자세 분석으로 내 서브 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '서브의 세 원리',
      steps: rowSteps(T_THREE, ['사슬', '높이', '회전'], ['아래에서 위로', '길이 넓어진다', '떨어뜨린다']),
      notes: [
        '질문: 서브를 아주 세게 치면 왜 자꾸 서비스 칸을 넘어갈까요? 선수들은 어떻게 세게 치고도 넣을까요?',
        '다리에서 라켓까지 → 높이 → 회전 순서로 봐요.',
        '머리 위에서 치는 서브를 기준으로 했어요. 배구 서브와 배드민턴 스매시와도 비교해 봐요.',
      ],
      ref: 'PE LOG 차례',
    },
    {
      title: '다리에서 라켓까지',
      flow: true,
      steps: rowSteps(T_ORDER, ['무릎 신전', '몸통 돌림', '어깨 내회전'], ['땅을 민다', '이어받는다', '라켓이 빨라진다']),
      notes: [
        'Colomar 등(2022)이 서브 연구를 모아 정리한 글에서는 다리로 미는 힘, 고관절(엉덩관절)과 몸통의 돌림, 위팔 펴기와 어깨 내회전이 라켓과 공을 빠르게 하는 데 크게 보탠다고 했어요.',
        '왜: 땅을 밀어 얻은 움직임을 큰 부분에서 작은 부분으로 이어 주면 마지막의 라켓이 가장 빨라져요.',
        'Wagner 등(2014)의 연구에서 테니스 서브의 순서는 핸드볼 슛, 배구 스파이크와 같았어요.',
        '흔한 실수: 무릎을 편 채 팔로만 치기, 몸이 네트를 본 채 시작하기. 어깨가 아프면 바로 쉬어요.',
      ],
      ref: `${COLOMAR} · ${WAGNER3}`,
    },
    {
      title: '얼마나 높아야 들어갈까',
      steps: [
        step('곧게 간다면', '서비스 라인 6.4 m', { kind: 'calc', rows: [['2.4 m에서 치면', `네트 뒤 ${land(2.4)} m`], ['2.6 m에서 치면', `네트 뒤 ${land(2.6)} m`], ['2.8 m에서 치면', `네트 뒤 ${land(2.8)} m`]], ans: '2.6 m보다 높아야 들어간다' }),
        step('낮은 사람은', '떨어뜨려야 한다', { kind: 'spin', dir: 'top', on: 'air', text: '중력과 톱스핀이 공을 떨어뜨린다' }),
      ],
      notes: [
        `계산: 끝줄에서 네트까지 11.885 m, 네트 가운데 높이 0.914 m예요. 공이 네트 위를 스치며 곧게 간다면 떨어지는 곳은 11.885 × 0.914 ÷ (치는 높이 − 0.914)예요. 2.4 m면 ${land(2.4)} m, 2.8 m면 ${land(2.8)} m이고, 서비스 라인은 6.40 m예요.`,
        '치는 높이는 계산을 위한 예시 숫자예요. 공의 크기는 빼고, 코트 가운데로 곧게 친다고 보았어요.',
        '실제 공은 곧게 가지 않아요. 중력이 끌어내리고 톱스핀이 더 끌어내려요. 그래서 키가 작아도 넣을 수 있어요. 대신 너무 빠르면 떨어질 시간이 없어 길어져요.',
        '흔한 실수: 공을 낮게 던져 올려 팔이 굽은 채 치기. 치는 곳이 낮아져 들어갈 길이 좁아져요.',
      ],
      ref: 'ITF 테니스 규칙 1의 치수로 계산',
    },
    P.air.scenes[0],
    P.spin.scenes[0],
    {
      title: '서브에 넣어 보면',
      steps: rowSteps(T_USE, ['첫 서브', '두 번째', '던져 올리기'], ['빠르게', '회전 많이', '늘 똑같이']),
      notes: [
        '두 번째 서브는 놓치면 점수를 잃어요. 톱스핀을 많이 걸면 네트 위로 넉넉히 넘기고도 서비스 칸에 떨어져요. 떨어진 뒤에는 높이 튀어 받기도 어려워요.',
        '톱스핀을 걸려면 라켓이 공의 뒤쪽을 아래에서 위로 쓸어 올려야 해요.',
        '흔한 실수: 두 번째 서브를 살살 밀어 치기. 느리기만 하고 떨어뜨리는 힘이 없어요.',
      ],
      ref: 'NASA 글렌 연구소 · 공의 양력 · OpenStax 물리 5.1',
    },
    {
      title: '직접 해 보기',
      steps: rowSteps(T_TRY, ['무릎 비교', '회전 비교', '까닭 쓰기'], ['다섯 번씩', '떨어진 곳 표시', '원리와 잇기']),
      notes: [
        '활동지: ① 무릎을 편 채와 굽혔다 펴며 다섯 번씩 서브를 넣고 들어간 수를 적어요. ② 회전 없이와 톱스핀으로 다섯 번씩 넣고 떨어진 곳을 표시해요. ③ 차이가 난 까닭을 한 문장씩 써요.',
        '처음에는 서비스 라인 근처에서 시작해 조금씩 뒤로 가요. 부드러운 공을 쓰면 더 쉬워요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 옆 사람과 라켓이 닿지 않게 서고, 모두 같은 방향으로 넣어요. 바닥의 공은 바로 치워요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    { q: '서브에서 힘이 이어지는 순서는?', options: ['어깨 내회전', '무릎 신전', '몸통 돌림'], answer: [1, 2, 0], why: '땅에서 시작해 라켓으로 이어진다', ref: COLOMAR },
    { q: '더 높은 곳에서 치면 좋은 점은?', options: ['네트를 넘기고도 가까이 떨어진다', '공이 가벼워진다', '서비스 칸이 넓어진다'], answer: 0, why: '내려가는 길이 더 가팔라진다', ref: 'ITF 테니스 규칙 1의 치수로 계산' },
    ...P.air.asks,
    ...P.spin.asks,
  ],
  sources: [
    { label: 'Colomar J 외. Determinant physical factors of tennis serve velocity (초록)', edition: '2022', url: 'https://doi.org/10.1123/ijspp.2022-0091' },
    WAGNER3_SOURCE,
    { label: 'NASA Glenn Research Center. Lift of a Baseball · Soccer Ball', edition: '웹', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-of-a-baseball/' },
    { label: 'ITF Rules of Tennis — 1', edition: '2026', url: 'https://assets.tenniscanada.com/production/Rules-of-the-Court-2026.pdf' },
    PHYSICS('5.1 · 6.1', '5-1-friction'),
  ],
}
