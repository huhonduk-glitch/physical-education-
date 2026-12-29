import { easiestShot, FREE_THROW, RING, shot } from '../lib/projectile'
import type { BodyDeck, BodyFig, BodyStep } from './bodyDecks'
import { PRINCIPLES as P } from './principles'

/** 농구 슛 속 과학 원리 (2026-12-29). 자유투 거리로 계산한다 */
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })
const rows = (r: readonly (readonly [string, string])[], ks: string[], lines: string[]) => r.map((_, i) => step(ks[i], lines[i], { kind: 'rows', rows: r, on: i + 1 }))
const FIBA = 'FIBA 규칙 2026 장비 1.2.1 · 표 1'
const TRAN = 'Tran · Silverberg 2008, J Sports Sci'
const NAKANO = 'Nakano 외 2020, Hum Mov Sci'
const CABAR = 'Cabarkapa 외 2023, PMC10531893'
const LI = 'Li 외 2025, PMC12121884'

const up = RING.height - FREE_THROW.release
const DEG = [40, 52, 65] as const
const speed = (deg: number, h: number = FREE_THROW.release) => shot(FREE_THROW.d, RING.height - h, deg).v.toFixed(1)
const entry = (deg: number) => shot(FREE_THROW.d, up, deg).entry.toFixed(0)
const wide = (deg: number) => (RING.cm * Math.sin((deg * Math.PI) / 180)).toFixed(1)
const tight = ((Math.asin(RING.ball / RING.cm) * 180) / Math.PI).toFixed(0)
const best = (h: number) => Math.round(easiestShot(FREE_THROW.d, RING.height - h))

const THREE = [
  ['속도', '너무 느리면 못 닿고 빠르면 넘어간다'],
  ['각도', '링에 들어가는 길을 정한다'],
  ['회전', '링이나 백보드에 닿은 뒤를 정한다'],
] as const
const ARM = [
  ['다리에서 시작', '고관절 · 무릎 신전, 발목 저측굴곡'],
  ['팔꿈치 신전', '올라오는 속도를 이어받는다'],
  ['손목 굴곡', '손끝으로 공을 쓸어 회전을 준다'],
] as const
const TRY = [
  ['낮게 / 보통 / 높게', '같은 자리에서 다섯 번씩'],
  ['다리를 쓸 때 / 안 쓸 때', '닿는 거리와 느낌을 비교'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const BASKETBALL_SHOT: BodyDeck = {
  id: 'basketball-shot',
  field: '운동역학',
  sport: 'basketball',
  name: '농구 슛',
  summary: '투사체 · 들어가는 각도 · 회전',
  cover: { kind: 'shot', shots: [{ name: '52°', deg: 52, tone: 1 }], text: '자유투 선에서 링까지' },
  standards: ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]'],
  links: [{ label: '자세 분석으로 내 슛 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '슛에서 정하는 세 가지',
      steps: rows(THREE, ['속도', '각도', '회전'], ['얼마나 빠르게', '얼마나 높게', '어떻게 돌릴까']),
      notes: [
        '질문: 공이 손을 떠난 뒤에는 아무도 공을 건드리지 못해요. 그러면 들어갈지 안 들어갈지는 언제 정해질까요?',
        '손을 떠나는 순간의 속도 · 각도 · 회전, 그리고 놓는 자리가 정해요. 오늘은 이 세 가지를 하나씩 봐요.',
        '계산은 모두 자유투 거리로 했어요. 자유투 선에서 링 가운데까지는 바닥으로 4.225 m, 링의 높이는 3.05 m예요.',
      ],
      ref: 'FIBA 규칙 2026 2.5.3 · 2.5.4 · 장비 1.2.4',
    },
    P.projectile.scenes[0],
    {
      title: '높이 오면 링이 넓다',
      steps: [
        step('위에서 보면', '링이 다 보인다', { kind: 'ring', deg: 90, text: '각도 90°' }),
        step('45°로 오면', '좁아 보인다', { kind: 'ring', deg: 45, text: '각도 45°' }),
        step('낮게 오면', '공만 겨우 지난다', { kind: 'ring', deg: 35, text: '각도 35°' }),
        step('계산해 보기', '45 cm × 사인(각도)', { kind: 'calc', rows: [['45°로 오면', `${wide(45)} cm`], ['35°로 오면', `${wide(35)} cm`], ['농구공', `${RING.ball} cm`]], ans: `약 ${tight}°보다 낮으면 닿는다`, study: '규칙 치수로 계산 · FIBA 2026' }),
      ],
      notes: [
        '질문: 동전을 바로 위에서 보면 동그랗고, 비스듬히 보면 어떻게 보일까요? 링도 공이 오는 쪽에서 보면 납작해 보여요.',
        `왜: 공이 지나갈 수 있는 폭은 링 안지름 × 사인(들어가는 각도)이에요. 규칙의 링 안지름은 45.0 cm 이상이고, 남자 7호 공의 지름은 둘레로 계산하면 약 ${RING.ball} cm예요.`,
        `계산: 45°로 들어오면 ${wide(45)} cm, 35°면 ${wide(35)} cm예요. 약 ${tight}°보다 낮으면 링에 닿지 않고는 지날 수 없어요.`,
        '공이 링 근처에서 곧게 온다고 보고 어림한 값이에요. 실제로는 링에 닿고도 들어가는 공이 많아요. "낮으면 절대 안 들어간다"는 뜻이 아니에요.',
      ],
      ref: FIBA,
    },
    {
      title: '너무 높아도 어렵다',
      steps: [
        step('낮은 슛', '낮게 들어간다', { kind: 'shot', shots: [{ name: '40°', deg: DEG[0], tone: 0 }], text: `링에 ${entry(DEG[0])}°로 들어간다` }),
        step('알맞은 슛', '가장 느려도 닿는다', { kind: 'shot', shots: [{ name: '40°', deg: DEG[0], tone: 0 }, { name: '52°', deg: DEG[1], tone: 1 }], text: `링에 ${entry(DEG[1])}°로 들어간다` }),
        step('아주 높은 슛', '더 세게 던져야', { kind: 'shot', shots: [{ name: '40°', deg: DEG[0], tone: 0 }, { name: '52°', deg: DEG[1], tone: 1 }, { name: '65°', deg: DEG[2], tone: 2 }], text: `링에 ${entry(DEG[2])}°로 들어간다` }),
        step('속도 비교', '낮아도 높아도 세게', { kind: 'calc', rows: DEG.map((d) => [`${d}°로 던지면`, `${speed(d)} m/s`] as const), ans: '가운데가 가장 느리다' }),
      ],
      notes: [
        '질문: 높이 던질수록 링이 넓어 보인다면, 무조건 높이 던지면 될까요?',
        `계산: ${FREE_THROW.release} m 높이에서 놓아 자유투 링 가운데를 지나려면 40°는 ${speed(40)} m/s, 52°는 ${speed(52)} m/s, 65°는 ${speed(65)} m/s가 필요해요. 가장 느린 속도로 닿는 각도는 약 ${best(FREE_THROW.release)}°예요. 공기 저항을 뺀 계산이고 놓는 높이는 예시 숫자예요.`,
        '왜: 낮으면 떨어지기 전에 빨리 가야 해서, 아주 높으면 위로 올리는 속도가 많이 필요해서 둘 다 빨라야 해요. 빠르게 던질수록 힘 조절이 어려워요.',
        '흔한 실수: "무조건 높이"라고만 배워 팔 힘으로 던지기. 링이 넓어지는 이득과 힘이 드는 손해를 함께 봐야 해요.',
      ],
      ref: 'OpenStax 물리 3.4의 식으로 계산',
    },
    {
      title: '연구에서 본 각도',
      steps: [
        step('컴퓨터 계산', '수십만 번 던져 보기', { kind: 'calc', rows: [['던지는 각도', '52°'], ['백스핀', '1초에 3바퀴까지']], ans: '링의 뒤쪽을 겨눈다', study: 'Tran · Silverberg 2008 · 시뮬레이션' }),
        step('실제 선수', '느린 쪽을 골랐다', { kind: 'calc', rows: [['던진 각도', '가장 느린 각도 근처'], ['차이', '평균 2.8°']], ans: '실수의 영향이 작은 각도', study: 'Nakano 외 2020 · 선수 9명' }),
      ],
      notes: [
        'Tran · Silverberg(2008)는 컴퓨터 시뮬레이션으로 자유투를 수십만 번 던졌어요. 공을 2.134 m에서 놓고 성공률이 70%인 남자 선수를 가정했을 때 52°, 1초에 3바퀴까지의 백스핀, 링 뒤쪽 겨냥이 좋았어요.',
        'Nakano 등(2020)은 대학 선수 8명과 프로 선수 1명, 모두 9명의 자유투를 쟀어요. 선수들의 각도는 가장 느린 속도로 닿는 각도와 평균 2.8°만 달랐어요. 이 각도에서는 각도가 조금 틀려도 공이 떨어지는 자리가 가장 적게 바뀌었어요.',
        '가장 좋은 각도는 놓는 높이와 거리, 사람에 따라 달라요. 모든 학생에게 "52°로 던져라"라고 정해 주는 근거로 쓰지는 않아요.',
      ],
      ref: `${TRAN} · ${NAKANO}`,
    },
    {
      title: '높은 데서 놓기',
      steps: [
        step('높이 놓으면', '덜 세게 던져도', { kind: 'shot', shots: [{ name: '1.9 m에서', deg: best(1.9), h: 1.9, tone: 0 }, { name: '2.3 m에서', deg: best(2.3), h: 2.3, tone: 1 }], text: '저마다 가장 느린 각도로 던질 때' }),
        step('잘 넣는 그룹', '놓는 높이가 달랐다', { kind: 'calc', rows: [['공을 놓는 높이', '더 높다'], ['몸이 올라간 높이', '더 크다']], ans: '2점 슛을 잘 넣는 그룹', study: 'Cabarkapa 외 2023 · 여자 18명' }),
      ],
      notes: [
        `계산: 1.9 m에서 놓으면 ${speed(best(1.9), 1.9)} m/s, 2.3 m에서 놓으면 ${speed(best(2.3), 2.3)} m/s가 필요해요. 링과의 높이 차이가 줄어서예요. 예시 숫자예요.`,
        'Cabarkapa 등(2023)은 농구를 해 본 여자 18명을 살폈어요. 5.10 m 슛을 절반 넘게 넣는 그룹이 공을 더 높은 데서 놓고, 몸도 더 많이 올라갔어요.',
        '두 그룹을 견준 연구라서, 높이 놓기만 하면 잘 들어간다고 말할 수는 없어요. Tran · Silverberg(2008)도 일정하게 던질 수 있는 범위에서 높이 놓으라고 했어요.',
      ],
      ref: `${CABAR} · ${TRAN}`,
    },
    P.chain.scenes[0],
    {
      title: '다리에서 손끝까지',
      steps: rows(ARM, ['다리에서', '팔꿈치 신전', '손목 굴곡'], ['아래에서 위로', '팔을 편다', '손끝이 마지막']),
      notes: [
        '슛도 다리에서 시작해요. 고관절(엉덩관절)과 무릎 신전, 발목 저측굴곡으로 올라온 속도를 팔꿈치 신전(팔 펴기)이 이어받고, 손목 굴곡(손바닥 쪽으로 굽히기)이 마무리해요.',
        'Li 등(2025)은 경험이 다른 30명이 4.8 m와 6.75 m에서 던지는 슛을 쟀어요. 경험이 많은 쪽이 공을 위로 보내는 속도가 더 컸어요.',
        '쓰는 법: 무릎을 굽혔다가 펴는 흐름을 끊지 않고 공을 올려요. 먼 거리일수록 팔 힘보다 다리를 더 써요.',
        '흔한 실수: 다 올라가서 멈춘 뒤 팔로만 던지기, 팔꿈치가 옆으로 벌어지기, 공을 손바닥으로 밀어 회전이 걸리지 않게 하기.',
      ],
      ref: LI,
    },
    P.spin.scenes[0],
    {
      title: '링과 백보드에 닿으면',
      steps: [
        step('링에 닿으면', '앞으로 덜 튄다', { kind: 'spin', dir: 'back', on: 'rim', text: '마찰이 뒤로 붙잡는다' }),
        step('백보드에', '아래로 꺾인다', { kind: 'spin', dir: 'back', on: 'board', text: '마찰이 공을 아래로 민다' }),
      ],
      notes: [
        '백스핀이 걸린 공이 링 위에 닿으면 마찰이 뒤로 작용해 앞으로 튀는 속도가 줄어요. 링 근처에 머물 기회가 늘어나요.',
        '백보드에 닿을 때는 공의 앞면이 위로 도니까, 마찰은 아래로 작용해요. 그래서 공이 링 쪽으로 꺾여 내려와요.',
        'Slegers · Love(2022)는 대학 선수 26명의 슛을 쟀어요. 같은 선수 안에서는 회전축이 틀어질수록 공이 옆으로 빗나가는 경향이 있었어요. 회전은 곧게 뒤로 도는 것이 좋아요.',
        '그림은 방향을 보여 주는 것이고, 튀는 각도를 잰 것이 아니에요.',
      ],
      ref: 'OpenStax 물리 5.1 · Slegers · Love 2022, J Sports Sci',
    },
    P.spin.scenes[1],
    {
      title: '직접 해 보기',
      steps: rows(TRY, ['높이 비교', '다리 비교', '까닭 쓰기'], ['다섯 번씩', '운동 사슬 확인', '원리와 잇기']),
      notes: [
        '활동지: ① 같은 자리에서 낮게 · 보통 · 높게 다섯 번씩 던져 들어간 수를 적어요. ② 무릎을 굽히지 않고 다섯 번, 굽혔다 펴며 다섯 번 던져 비교해요. ③ 차이가 난 까닭을 오늘 배운 원리로 한 문장씩 써요.',
        '다섯 번은 적은 횟수라 우연히 달라질 수 있어요. 반 전체의 수를 모아 보면 더 믿을 만해요. 번호로만 적고 순위를 매기지 않아요.',
        '키가 작거나 힘이 모자란 학생은 링에 가까이 서거나 작은 공을 써요. 거리가 멀면 자세가 무너져 비교가 되지 않아요.',
        '안전: 공이 굴러다니지 않게 줍는 사람을 정하고, 던지는 사람 앞으로 지나가지 않아요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    ...P.projectile.asks,
    { q: '공이 높은 각도로 들어오면 좋은 점은?', options: ['링이 더 넓게 보인다', '공이 가벼워진다', '힘이 덜 든다'], answer: 0, why: '보이는 폭은 각도가 클수록 넓다', ref: FIBA },
    { q: '자유투를 아주 높게 던지면?', options: ['더 느리게 던져도 된다', '더 빠르게 던져야 한다', '속도와 상관없다'], answer: 1, why: '위로 올리는 속도가 많이 필요하다', ref: 'OpenStax 물리 3.4의 식으로 계산' },
    ...P.chain.asks,
    ...P.spin.asks,
    { q: '백스핀 공이 백보드에 닿으면 마찰은?', options: ['공을 위로 민다', '공을 아래로 민다', '작용하지 않는다'], answer: 1, why: '앞면이 위로 돌아 마찰은 아래로 작용한다', ref: 'OpenStax 물리 5.1' },
  ],
  sources: [
    { label: 'FIBA Official Basketball Rules 2026 — Basketball Equipment 1.2.1 · 1.2.4 · 표 1', edition: '2026', url: 'https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf' },
    { label: "Tran CM, Silverberg LM. Optimal release conditions for the free throw in men's basketball (초록)", edition: '2008', url: 'https://doi.org/10.1080/02640410802004948' },
    { label: 'Nakano N 외. Basketball players minimize the effect of motor noise (초록)', edition: '2020', url: 'https://doi.org/10.1016/j.humov.2020.102583' },
    { label: 'Cabarkapa D 외. Kinematic differences in female basketball players (초록)', edition: '2023', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10531893/' },
    { label: 'Li M 외. Playing experience and basketball release velocity (초록)', edition: '2025', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12121884/' },
    { label: 'Slegers N, Love D. The role of ball backspin alignment (초록)', edition: '2022', url: 'https://doi.org/10.1080/02640414.2022.2080164' },
    { label: 'Bobbert MF, van Ingen Schenau GJ. Coordination in vertical jumping (초록)', edition: '1988', url: 'https://doi.org/10.1016/0021-9290(88)90175-3' },
    { label: 'Chiu LZ 외. Proximal-to-distal sequencing in vertical jumping (초록)', edition: '2014', url: 'https://doi.org/10.1519/JSC.0000000000000388' },
    { label: 'OpenStax, College Physics 2e — 3.4 · 5.1 · 6.1', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/3-4-projectile-motion' },
  ],
}
