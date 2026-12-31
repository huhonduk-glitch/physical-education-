import type { BodyDeck, BodyFig, BodyStep, EnergyFig } from './bodyDecks'

/**
 * 에너지 대사 묶음 (2026-12-31). 생화학은 OpenStax Anatomy and Physiology 2e 10.3 · 24.2, 비율은 아래 논문 원문 · 초록과 대조. 문장 · 그림은 새로 만듦.
 * 숫자를 고치거나 더할 때는 tests/energyDeck.test.ts의 표부터 (원문 확인 → 표 → 자료).
 */
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })
const atp = (on: Extract<EnergyFig, { kind: 'atpCycle' }>['on']): BodyFig => ({ kind: 'atpCycle', on })
const way = (of: Extract<EnergyFig, { kind: 'energyWay' }>['of'], on: 1 | 2 | 3): BodyFig => ({ kind: 'energyWay', of, on })
const share = (at: number): BodyFig => ({ kind: 'energyShare', at })

const GASTIN = 'Gastin · Suppiah 2026, Sports Med'
const SPENCER = 'Spencer · Gastin 2001, Med Sci Sports Exerc'
const BOGDANIS = 'Bogdanis 외 1995, J Physiol'
const SCHWANE = 'Schwane 외 1983, Phys Sportsmed'
const ROBERGS = 'Robergs 외 2004, Am J Physiol'

/** 전력으로 t초 운동했을 때 전체 에너지에서 유산소가 맡은 몫 % (Gastin · Suppiah 2026 표 5, 0초는 모델의 시작값) */
export const AEROBIC: readonly (readonly [number, number])[] = [[0, 0], [5, 5], [10, 9], [15, 14], [20, 18], [30, 25], [45, 34], [60, 42], [75, 49], [90, 54], [120, 62], [180, 72], [240, 78], [300, 81]]
/** 반반이 되는 때(초). 화면에는 '약 80초' */
export const CROSS = 78.6

const WAYS = [
  ['ATP-PC 시스템', '가장 빠르게 만든다'],
  ['젖산 시스템', '산소 없이 빠르게'],
  ['유산소 시스템', '산소로 오래 만든다'],
] as const
const LACTATE = [
  ['다시 연료로', '산소로 에너지를 낸다'],
  ['간으로 간다', '포도당이 되어 저장된다'],
  ['피로의 까닭은 여럿', '젖산 탓만은 아니다'],
] as const
const PE = [
  ['50m · 제자리멀리뛰기', '무산소의 몫이 크다'],
  ['왕복오래달리기', '유산소의 몫이 크다'],
  ['농구 · 축구 경기', '두 능력이 다 필요하다'],
] as const
const TRY = [
  ['짧게 전력으로', '20m 달리기를 여섯 번'],
  ['쉬는 시간', '20초와 90초로 쉰다'],
  ['기록을 견준다', '마지막 두 번을 본다'],
] as const
const rows = (r: readonly (readonly [string, string])[], on: number): BodyFig => ({ kind: 'rows', rows: r, on })

const RUNS = [['200m', 29], ['400m', 43], ['800m', 66], ['1500m', 84]] as const
const run = (n: number): BodyFig => ({ kind: 'energyBars', bars: RUNS, on: n, names: ['유산소', '무산소'], text: '고도로 훈련된 선수 20명, 러닝머신' })
const PCR = [['직후', 20], ['1분 30초 뒤', 65], ['6분 뒤', 85.5]] as const
const refill = (n: number): BodyFig => ({ kind: 'energyBars', bars: PCR, on: n, names: ['크레아틴인산', '빈 만큼'], text: '30초 전력 자전거 뒤, 남자 14명' })

export const ENERGY: BodyDeck = {
  id: 'energy',
  name: '에너지 대사',
  summary: '에너지 길 세 가지와 회복',
  cover: atp('both'),
  standards: ['[12스의01-01]', '[12스의02-01]', '[12스과02-02]'],
  scenes: [
    {
      title: '근육의 에너지, ATP',
      steps: [step('힘을 낸다', 'ATP가 쪼개진다', atp('spend')), step('몇 초 분량', '저장된 ATP는 아주 적다', atp('low')), step('다시 붙인다', '쓰면서 계속 만든다', atp('charge'))],
      notes: [
        '먼저 물어보세요. "밥을 먹으면 그 에너지로 바로 근육이 움직일까요?" 근육이 직접 쓰는 것은 ATP라는 물질이에요.',
        'ATP는 인산 세 개가 붙은 물질이에요. 인산 하나가 떨어져 ADP가 될 때 나오는 에너지로 근육이 수축해요.',
        '근육에 저장된 ATP는 몇 초 수축할 만큼밖에 없어요. 그래서 운동하는 동안 ADP에 인산을 다시 붙여 계속 새로 만들어야 해요.',
        '이 "다시 만드는 일"이 에너지 대사의 핵심이에요. 음식은 다시 붙이는 데 드는 에너지를 줘요.',
        '비유: ATP는 충전해서 다시 쓰는 배터리예요. 버리고 새로 사는 건전지가 아니에요.',
      ],
      ref: 'OpenStax 10.3',
    },
    {
      title: '다시 채우는 세 길',
      steps: WAYS.map(([, line], i) => step(['ATP-PC', '젖산', '유산소'][i] + ' 시스템', line, rows(WAYS, i + 1))),
      notes: [
        'ATP를 다시 만드는 길은 세 가지예요. 만드는 빠르기와 버티는 시간이 서로 달라요.',
        'ATP-PC 시스템은 크레아틴인산(PC)을 써요. 인원질 시스템이라고도 해요.',
        '젖산 시스템은 산소 없이 포도당을 쪼개요. 무산소 해당 과정이라고도 해요.',
        '유산소 시스템은 산소를 써서 포도당과 지방산을 끝까지 분해해요.',
        '앞의 두 길은 산소를 쓰지 않아서 묶어 "무산소"라고 불러요. 숨을 참고 운동한다는 뜻이 아니에요.',
      ],
      ref: 'OpenStax 10.3',
    },
    {
      title: '첫째 길: 크레아틴인산',
      flow: true,
      steps: [step('크레아틴인산', '인산을 저장해 둔다', way('pcr', 1)), step('인산을 넘긴다', 'ADP가 곧바로 ATP로', way('pcr', 2)), step('약 15초', '가장 빠르지만 짧다', way('pcr', 3))],
      notes: [
        '쉬는 동안 근육은 남는 ATP의 에너지를 크레아틴에 옮겨 크레아틴인산으로 저장해 둬요.',
        '운동을 시작하면 크레아틴인산이 인산을 ADP에 넘겨 곧바로 ATP를 만들어요. 한 단계로 끝나서 세 길 가운데 가장 빨라요.',
        '대신 저장량이 적어 약 15초 분량이에요.',
        '출발, 점프, 던지기처럼 짧고 폭발적인 움직임에서 비중이 커요.',
      ],
      ref: 'OpenStax 10.3',
    },
    {
      title: '둘째 길: 산소 없이',
      flow: true,
      steps: [step('포도당', '혈당과 근육 글리코젠', way('gly', 1)), step('산소 없이', '포도당 1개로 ATP 2개', way('gly', 2)), step('젖산이 생긴다', '약 1분까지 버틴다', way('gly', 3))],
      notes: [
        '포도당은 핏속의 혈당이나 근육에 저장된 글리코젠에서 와요.',
        '포도당 하나를 쪼개 ATP를 2개 얻어요. 정확히는 4개를 만들고 2개를 써서 2개가 남아요.',
        '이때 생긴 피루브산이 젖산으로 바뀌어요. 덕분에 포도당을 계속 쪼갤 수 있어요.',
        '크레아틴인산보다는 느리지만 유산소보다 빨라요. 이 길에 크게 기대는 운동은 약 1분을 넘기기 어려워요.',
        '교과서에는 흔히 "산소가 부족하면 젖산이 생긴다"고 나와요. 실제로는 산소가 있어도 아주 빠르게 에너지를 써야 하면 젖산이 많이 생겨요.',
      ],
      ref: `OpenStax 10.3 · 24.2 · ${ROBERGS}`,
    },
    {
      title: '셋째 길: 산소로',
      flow: true,
      steps: [step('산소를 쓴다', '포도당 · 지방산과 함께', way('oxy', 1)), step('ATP가 많다', '포도당 1개로 약 36개', way('oxy', 2)), step('느리지만 오래', '숨과 피가 산소를 나른다', way('oxy', 3))],
      notes: [
        '미토콘드리아에서 산소를 써서 포도당과 지방산을 이산화탄소와 물로 분해해요.',
        '포도당 하나로 ATP를 약 36개 얻어요. 산소 없이 쪼갤 때의 2개보다 훨씬 많아요. 세는 방법에 따라 36보다 적게 적는 교재도 있어요.',
        '산소를 근육까지 날라야 해서 느리지만, 산소와 연료가 있으면 오래 이어져요.',
        '쉬거나 가볍게 움직일 때 필요한 ATP의 약 95%를 이 길이 맡아요. 지금 앉아 있는 우리 몸도 유산소로 움직이고 있어요.',
        '연결: 순환계 자료의 "폐순환과 체순환"이 바로 이 산소를 나르는 길이에요.',
      ],
      ref: 'OpenStax 10.3 · 24.2',
    },
    {
      title: '세 길은 함께 일한다',
      steps: [step('10초 전력', '무산소가 대부분', share(10)), step('60초 전력', '유산소도 벌써 42%', share(60)), step('약 80초', '여기서 반반이 된다', share(CROSS)), step('5분 전력', '유산소가 대부분', share(300))],
      notes: [
        '먼저 물어보세요. "ATP-PC가 끝나면 젖산, 젖산이 끝나면 유산소, 이렇게 차례로 켜질까요?" 많이 하는 오해예요.',
        '세 길은 운동을 시작할 때부터 함께 일해요. 시간에 따라 바뀌는 것은 차지하는 몫이에요.',
        '그래프는 "그 시간 동안 전력으로 운동했을 때 전체 에너지에서 차지하는 몫"이에요. 60초의 42%는 60초째 순간이 아니라 60초 전체의 몫이에요.',
        '연구 102편을 모은 분석에서 무산소와 유산소가 반반이 되는 때는 78.6초였어요. 화면에는 약 80초로 적었어요.',
        '성인 연구의 평균이에요. 사람, 종목, 힘 조절 방법에 따라 달라져요. 우리 학생의 값을 잰 것이 아니에요.',
      ],
      ref: `${GASTIN} (연구 102편, 성인)`,
    },
    {
      title: '달리는 거리로 보면',
      steps: RUNS.map(([k, v], i) => step(k, `유산소 ${v}%`, run(i + 1))),
      notes: [
        '거리가 길어질수록 유산소의 몫이 커져요. 200m 29%, 400m 43%, 800m 66%, 1500m 84%예요.',
        '"800m는 무산소 운동"이라고 생각하기 쉬운데, 이 연구에서는 유산소의 몫이 더 컸어요.',
        '200m도 약 30%는 유산소예요. 단거리 선수에게도 산소를 쓰는 능력이 도움이 되는 까닭이에요.',
        '호주 국가 수준 선수 20명이 종목별로 러닝머신에서 달린 결과예요. 학생은 같은 거리를 더 오래 달리므로 유산소의 몫이 더 클 수 있어요.',
        '활동: 우리 반 1000m는 어디쯤일지 짐작하고 까닭을 말해 보게 하세요.',
      ],
      ref: `${SPENCER} (선수 20명)`,
    },
    {
      title: '젖산은 나쁜 물질일까',
      steps: LACTATE.map(([k, line], i) => step(k, line, rows(LACTATE, i + 1))),
      notes: [
        '젖산은 버려지는 찌꺼기가 아니에요. 산소가 있으면 다시 피루브산으로 바뀌어 에너지로 쓰여요.',
        '일부는 피를 타고 간으로 가서 포도당이나 글리코젠으로 바뀌어요.',
        '근육이 지치는 까닭은 아직 다 밝혀지지 않았어요. ATP와 저장 연료가 줄고, 근육 속이 산성으로 바뀌고, 칼슘 조절이 흐트러지는 일이 함께 거론돼요.',
        '젖산이 근육을 산성으로 만드는 원인이라는 설명에는 반론이 있어요. 2004년의 한 논문은 젖산을 만드는 일이 오히려 산성화를 늦춘다고 봤고, 이 주장에도 반박이 이어졌어요.',
        '수업에서는 "젖산이 쌓여서 지친다" 한 문장으로 끝내지 말고, 여러 까닭 가운데 하나로 다뤄 주세요.',
      ],
      ref: `OpenStax 10.3 · ${ROBERGS}`,
    },
    {
      title: '다음 날 아픈 것은',
      steps: [step('평지 달리기', '젖산은 늘고 안 아팠다', { kind: 'soreness', on: 'flat' }), step('내리막 달리기', '젖산은 그대로, 아팠다', { kind: 'soreness', on: 'down' })],
      notes: [
        '"운동한 다음 날 아픈 것은 젖산이 쌓여서"라는 말이 널리 퍼져 있어요. 이 실험은 다른 결과를 보여 줘요.',
        '러닝머신에서 45분을 달리게 하고 사흘(72시간) 동안 근육통을 물었어요. 한 번은 평지, 한 번은 10% 내리막이었어요.',
        '평지에서는 혈중 젖산이 늘었지만 뚜렷한 근육통이 없었어요. 내리막에서는 젖산이 늘지 않았는데 근육통이 생겼어요.',
        '그래서 연구자들은 다음 날 근육통이 젖산과 관계없다고 봤어요.',
        '내리막에서는 허벅지 앞쪽이 늘어나면서 버티는 신장성 수축이 많아요. 근육 자료의 "같은 힘, 다른 길이"와 이어 설명해 보세요.',
      ],
      ref: `${SCHWANE} (초록)`,
    },
    {
      title: '쉬는 동안 채운다',
      steps: [step('바로 뒤', '약 20%만 남았다', refill(1)), step('1분 30초', '65%까지 빠르게', refill(2)), step('6분', '아직 다 차지 않았다', refill(3))],
      notes: [
        '30초 동안 전력으로 자전거를 탄 뒤 근육 속 크레아틴인산을 쟀어요. 쉴 때를 100%로 봐요.',
        '바로 뒤에는 약 20%, 1분 30초 뒤에는 65%, 6분 뒤에는 85.5%였어요. 처음에 빠르게, 뒤로 갈수록 천천히 차요.',
        '크레아틴인산이 많이 찬 사람일수록 다음 전력 질주의 힘도 더 많이 돌아왔어요.',
        '운동이 끝나도 숨이 찬 까닭이 여기 있어요. 쓴 크레아틴인산을 채우고 젖산을 처리하는 데 산소가 더 필요해요. 이것을 산소 부채라고 불러 왔어요.',
        '남자 14명이 30초 전력으로 탄 결과예요. 더 짧은 운동 뒤에는 더 빨리 찰 수 있어요.',
      ],
      ref: `${BOGDANIS} (남자 14명) · OpenStax 10.3`,
    },
    {
      title: '체육 시간에 찾아보기',
      steps: PE.map(([, line], i) => step(['몇 초', '몇 분', '질주와 회복'][i], line, rows(PE, i + 1))),
      notes: [
        '앞에서 본 시간 그래프를 우리가 하는 운동에 대어 봐요. 여기는 종목마다 잰 값이 아니라 걸리는 시간으로 짐작한 것이에요.',
        '50m 달리기와 제자리멀리뛰기는 몇 초 안에 끝나요. 크레아틴인산의 몫이 커요.',
        '왕복오래달리기는 몇 분 동안 점점 빨라져요. 처음에는 유산소로 넉넉하고, 끝으로 갈수록 무산소도 많이 보태요.',
        '농구와 축구는 짧은 전력 질주와 걷기, 가벼운 달리기가 섞여요. 질주할 때 쓴 크레아틴인산을 느슨할 때 유산소로 채워요. 그래서 경기 후반까지 뛰려면 두 능력이 모두 필요해요.',
        '꾸준한 유산소 운동을 하면 심장과 혈관이 산소를 더 잘 날라 오래 버틸 수 있어요.',
      ],
      ref: `${GASTIN} · OpenStax 10.3 (걸리는 시간으로 적용)`,
    },
    {
      title: '직접 해 보기',
      flow: true,
      steps: TRY.map(([k, line], i) => step(k, line, rows(TRY, i + 1))),
      notes: [
        '준비운동을 충분히 하고 시작해요. 아프거나 어지러우면 바로 멈추게 하세요.',
        '거리, 횟수, 쉬는 시간은 수업을 위한 예시예요. 연구에서 정한 처방이 아니니 학생 체력과 장소에 맞게 바꾸세요.',
        '20m 전력 달리기를 여섯 번 하며 기록을 적어요. 한 모둠은 20초, 다른 모둠은 90초를 쉬어요. 다음 시간에는 바꿔서 해요.',
        '예상해 보게 하세요. 쉬는 시간이 짧은 쪽이 뒤로 갈수록 더 느려질까요? 크레아틴인산이 다시 차는 시간과 이어 설명하게 해요.',
        '기록은 친구와 겨루지 말고 자기 첫 번째 기록과 견주게 하세요.',
      ],
      ref: `수업 활동 예시 · 원리는 ${BOGDANIS}`,
    },
  ],
  asks: [
    { q: '전력으로 운동할 때 무산소와 유산소가 반반이 되는 때는?', options: ['약 10초', '약 80초', '약 5분'], answer: 1, why: '연구 102편의 평균은 78.6초', ref: GASTIN },
    { q: '가장 빠르게 ATP를 만드는 것은?', options: ['유산소 시스템', '젖산 시스템', 'ATP-PC 시스템'], answer: 2, why: '인산을 넘기는 한 단계라 가장 빠르다', ref: 'OpenStax 10.3' },
    { q: '포도당 1개로 ATP를 많이 얻는 쪽은?', options: ['산소를 쓸 때', '산소 없이 쪼갤 때', '둘이 같다'], answer: 0, why: '약 36개와 2개. 대신 느리다', ref: 'OpenStax 10.3 · 24.2' },
    { q: '세 에너지 길은 언제 일할까?', options: ['하나가 끝나면 다음이 켜진다', '처음부터 함께, 몫만 바뀐다', '한 운동에 하나만 쓴다'], answer: 1, why: '시간에 따라 차지하는 몫이 바뀐다', ref: GASTIN },
    { q: '내리막 달리기 실험이 보여 준 것은?', options: ['젖산이 늘어야 아프다', '근육통은 늘 생긴다', '젖산이 안 늘어도 아프다'], answer: 2, why: '다음 날 근육통은 젖산과 관계없었다', ref: SCHWANE },
  ],
  sources: [
    { label: 'OpenStax, Anatomy and Physiology 2e — 10.3 Muscle Fiber Contraction and Relaxation', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/10-3-muscle-fiber-contraction-and-relaxation' },
    { label: 'OpenStax, Anatomy and Physiology 2e — 24.2 Carbohydrate Metabolism', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/24-2-carbohydrate-metabolism' },
    { label: 'Gastin PB, Suppiah HT. Anaerobic and aerobic energy system contribution during maximal exercise', edition: '2026', url: 'https://doi.org/10.1007/s40279-026-02414-7' },
    { label: 'Spencer MR, Gastin PB. Energy system contribution during 200- to 1500-m running (초록)', edition: '2001', url: 'https://doi.org/10.1097/00005768-200101000-00024' },
    { label: 'Bogdanis GC 외. Recovery of power output and muscle metabolites following 30 s of maximal sprint cycling (초록)', edition: '1995', url: 'https://doi.org/10.1113/jphysiol.1995.sp020533' },
    { label: 'Schwane JA 외. Is lactic acid related to delayed-onset muscle soreness? (초록)', edition: '1983', url: 'https://doi.org/10.1080/00913847.1983.11708485' },
    { label: 'Robergs RA 외. Biochemistry of exercise-induced metabolic acidosis (초록)', edition: '2004', url: 'https://doi.org/10.1152/ajpregu.00114.2004' },
  ],
}
