import { G } from '../lib/projectile'
import type { BodyDeck, BodyFig, BodyStep, NerveFig } from './bodyDecks'

/**
 * 신경계 묶음 (2026-12-31). OpenStax Anatomy and Physiology 2e 10.4 · 12.1 · 12.4 · 12.5 · 13.2 · 14.3, Woods 2015 · Proctor · Schneider 2018(초록), 세계육상연맹 TR 16과 대조.
 * 숫자를 고치거나 더할 때는 tests/breathNerveDeck.test.ts의 표부터.
 */
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })
const cell = (on: 1 | 2 | 3): BodyFig => ({ kind: 'neuron', on })
const gap = (on: 1 | 2 | 3): BodyFig => ({ kind: 'synapse', on })
const unit = (on: Extract<NerveFig, { kind: 'motorUnit' }>['on']): BodyFig => ({ kind: 'motorUnit', on })
const jerk = (on: 1 | 2 | 3): BodyFig => ({ kind: 'reflex', on })
const rows = (r: readonly (readonly [string, string])[], on: number): BodyFig => ({ kind: 'rows', rows: r, on })

const WOODS = 'Woods 외 2015, Front Hum Neurosci'
const HICK = 'Proctor · Schneider 2018, Q J Exp Psychol'
const JOB = [
  ['느낀다', '눈 · 귀 · 피부 · 근육에서'],
  ['정한다', '뇌와 척수가 견주어 본다'],
  ['움직인다', '근육에 신호를 보낸다'],
] as const
const BRAIN = [
  ['대뇌', '계획하고 명령한다'],
  ['소뇌', '계획과 실제를 견주어 고친다'],
  ['뇌줄기', '호흡과 심장 박동을 맡는다'],
] as const
const CHOICE = [
  ['하나만 기다릴 때', '신호가 오면 바로 움직인다'],
  ['고를 것이 있을 때', '무엇을 할지 정하느라 늦다'],
  ['경기에서는', '상대가 미리 못 알아채게'],
] as const
const TRY = [
  ['짝이 자를 놓는다', '말없이 갑자기'],
  ['두 손가락으로 잡는다', '떨어진 길이를 읽는다'],
  ['다섯 번 재어 본다', '가운데 값을 쓴다'],
] as const
/** 자가 d m 떨어지는 데 걸리는 시간(초) */
export const dropTime = (d: number) => Math.sqrt((2 * d) / G)
const ruler = (cm: number): BodyFig => ({ kind: 'calc', rows: [['떨어진 길이', `${cm} cm`], ['시간', '√(2 × 길이 ÷ 9.8)']], ans: `약 ${dropTime(cm / 100).toFixed(2)}초`, study: '공기 저항은 빼고 계산한 값' })

export const NERVE: BodyDeck = {
  id: 'nerve',
  name: '신경계',
  summary: '신호의 길과 반응 시간',
  cover: cell(3),
  standards: ['[12스의01-01]', '[12스과02-02]'],
  scenes: [
    {
      title: '느끼고 정하고 움직인다',
      flow: true,
      steps: JOB.map(([k], i) => step(k, ['감각', '통합', '반응'][i], rows(JOB, i + 1))),
      notes: [
        '날아오는 공을 치는 장면으로 시작해 보세요. 눈으로 보고, 칠지 말지 정하고, 팔을 휘둘러요.',
        '신경계가 하는 일은 크게 셋이에요. 감각, 통합, 반응이라고 불러요.',
        '감각은 눈과 귀에서만 오지 않아요. 근육과 관절도 몸이 어디에 있는지 알려 줘요.',
        '뇌와 척수를 중추신경계, 거기서 온몸으로 뻗은 신경을 말초신경계라고 해요.',
        '반응에는 마음먹고 하는 것과 저절로 일어나는 것이 있어요.',
      ],
      ref: 'OpenStax 12.1',
    },
    {
      title: '신호가 가는 길',
      flow: true,
      steps: [step('받는다', '가지돌기에서', cell(1)), step('달린다', '축삭을 따라', cell(2)), step('넘긴다', '끝에서 다음 세포로', cell(3))],
      notes: [
        '신경 세포(뉴런)는 신호를 받는 가지돌기, 멀리 보내는 긴 축삭, 다음 세포와 만나는 끝부분으로 나뉘어요.',
        '축삭을 따라가는 신호는 전기 신호예요. 활동 전위라고 해요.',
        '축삭을 감싼 말이집이 있으면 신호가 마디에서 마디로 건너뛰듯 가서 더 빨라요.',
        '축삭이 굵을수록 신호가 빨라요.',
      ],
      ref: 'OpenStax 12.1 · 12.4',
    },
    {
      title: '틈을 건너는 신호',
      flow: true,
      steps: [step('신호 도착', '축삭 끝까지 왔다', gap(1)), step('물질이 나온다', '신경전달물질', gap(2)), step('받는 쪽', '자물쇠와 열쇠처럼', gap(3))],
      notes: [
        '신경 세포와 다음 세포 사이에는 아주 좁은 틈이 있어요. 이 만나는 곳을 시냅스라고 해요.',
        '전기 신호가 끝에 닿으면 신경전달물질이 틈으로 나와요.',
        '이 물질이 받는 쪽의 수용체에 맞물리면 신호가 이어져요. 열쇠와 자물쇠처럼 짝이 정해져 있어요.',
        '근육과 만나는 곳에서는 아세틸콜린이 나와요. 그다음은 근육 자료의 근수축으로 이어져요.',
      ],
      ref: 'OpenStax 12.5',
    },
    {
      title: '힘을 조절하는 법',
      steps: [step('작은 묶음', '섬세한 움직임', unit('small')), step('큰 묶음', '크고 센 움직임', unit('big')), step('더 많이 부른다', '힘이 점점 커진다', unit('all'))],
      notes: [
        '운동 신경 하나와 그 신경이 움직이는 근섬유를 묶어 운동단위라고 해요.',
        '눈을 움직이는 근육은 신경 하나가 근섬유 여섯 개쯤을 맡아요. 그래서 아주 섬세해요.',
        '허벅지 근육은 신경 하나가 수천 개를 맡아 크고 센 힘을 내요.',
        '약한 힘이 필요하면 작은 운동단위부터 쓰고, 힘이 더 필요하면 큰 운동단위까지 불러요. 이것을 동원이라고 해요.',
        '생각해 보기: 농구 자유투와 스쿼트는 어느 쪽에 가까울까요?',
        '그림의 근섬유 수는 견주기 쉽게 줄여 그린 것이에요.',
      ],
      ref: 'OpenStax 10.4',
    },
    {
      title: '생각보다 빠른 반사',
      flow: true,
      steps: [step('힘줄을 친다', '근육이 늘어난다', jerk(1)), step('척수가 답한다', '뇌보다 먼저', jerk(2)), step('무릎 신전', '다리가 저절로 펴진다', jerk(3))],
      notes: [
        '무릎뼈 아래 힘줄을 가볍게 치면 허벅지 앞쪽 근육이 살짝 늘어나요.',
        '근육 속 감각기(근방추)가 늘어난 것을 척수에 알리고, 척수가 바로 그 근육에 수축하라는 신호를 보내요.',
        '뇌가 명령하기를 기다리지 않아서 빨라요. 다리가 펴진 뒤에 "움직였네" 하고 알게 돼요.',
        '뜨거운 것에 닿았을 때 손을 떼는 것도 반사예요. 이때는 반대쪽 근육을 풀어 주는 신호도 함께 나가요.',
        '이 신장 반사는 점프할 때도 일어나요. 종목별 과학 원리의 신장-단축 주기와 이어 보세요.',
      ],
      ref: 'OpenStax 14.3',
    },
    {
      title: '뇌가 나눠 맡는 일',
      steps: BRAIN.map(([k], i) => step(k, ['명령한다', '고친다', '숨과 심장 박동'][i], rows(BRAIN, i + 1))),
      notes: [
        '대뇌의 운동 영역은 움직임을 계획하고 척수로 명령을 보내요.',
        '소뇌는 하려던 움직임과 몸에서 온 감각을 견주어 어긋난 만큼 고쳐요.',
        '물속에서 걸으면 평소처럼 안 걸어져요. 소뇌가 걸음을 더 크게 하도록 바꿔 줘요.',
        '뇌줄기(뇌간)는 호흡과 심장 박동을 조절해요. 호흡계 자료의 "숨을 쉬라고 시키는 것"과 같은 곳이에요.',
        '세 곳은 따로 일하지 않고 늘 신호를 주고받아요.',
      ],
      ref: 'OpenStax 13.2 · 14.3',
    },
    {
      title: '반응하는 데 걸리는 시간',
      steps: [
        step('약 0.2초', '보고 누르기까지', { kind: 'calc', rows: [['본 사람', '1,469명 (18~65세)'], ['하는 일', '보이면 단추 누르기']], ans: '평균 0.213초', study: '기계가 늦는 시간을 뺀 값 (Woods 외 2015)' }),
        step('0.1초 규칙', '빠르면 부정 출발', { kind: 'calc', rows: [['육상 출발', '총소리를 듣고'], ['0.100초보다 빠르면', '미리 움직였다']], ans: '부정 출발', study: '세계육상연맹 경기 규칙 TR 16' }),
      ],
      notes: [
        '신호를 느끼고 움직이기 시작할 때까지 걸리는 시간을 반응 시간이라고 해요.',
        '1,469명이 화면에 무엇이 보이면 단추를 누르게 했더니 평균 0.213초였어요. 나이가 들수록 조금씩 느려졌어요.',
        '육상에서는 출발 신호 뒤 0.100초보다 빨리 움직이면 부정 출발이에요. 듣고 나서 움직였다고 보기에 너무 빠르다는 뜻이에요.',
        '보고 단추를 누른 시간과 듣고 출발한 시간은 재는 방법이 달라요. 두 숫자를 바로 견주지 마세요.',
        '반응 시간은 재는 방법과 기계에 따라 달라져요. 학생 기록을 이 평균과 견주어 평가하지 마세요.',
      ],
      ref: `${WOODS} (1,469명, 초록) · 세계육상연맹 TR 16`,
    },
    {
      title: '고를 것이 많으면 늦다',
      steps: CHOICE.map((_, i) => step(['하나', '여럿', '속임 동작'][i], ['바로 움직인다', '정하느라 늦다', '늦게 알아채게'][i], rows(CHOICE, i + 1))),
      notes: [
        '할 수 있는 선택이 많아질수록 반응이 늦어져요. 심리학에서 힉의 법칙이라고 불러요.',
        '1952년에 나온 뒤 많은 연구가 이어졌어요. 연습을 많이 하거나 신호와 동작이 잘 맞으면 늦어지는 정도가 줄어요.',
        '경기에 써 보면, 같은 자세에서 여러 공격이 나올 수 있을 때 수비는 고를 것이 많아져요. 이것은 원리를 경기에 대어 본 설명이에요.',
        '반대로 수비는 상대가 자주 하는 것을 미리 알아 두면 고를 것이 줄어요.',
      ],
      ref: `${HICK} (초록)`,
    },
    {
      title: '자로 재어 보기',
      steps: [...TRY.map((_, i) => step(['놓기', '잡기', '다섯 번'][i], ['말없이 갑자기', '길이를 읽는다', '가운데 값'][i], rows(TRY, i + 1))), step('20cm라면', '길이를 시간으로', ruler(20))],
      notes: [
        '30cm 자의 0 눈금을 잡을 사람의 엄지와 검지 사이에 맞춰요. 짝이 말없이 놓으면 잡아요.',
        '떨어진 길이가 짧을수록 빨리 반응한 것이에요.',
        `길이를 시간으로 바꿔 봐요. 10cm는 약 ${dropTime(0.1).toFixed(2)}초, 15cm는 약 ${dropTime(0.15).toFixed(2)}초, 20cm는 약 ${dropTime(0.2).toFixed(2)}초예요. 물체가 떨어지는 공식으로 계산했어요.`,
        '이 시간에는 손가락을 오므리는 시간도 들어 있어요.',
        '바꿔 보기: 색이 다른 자 두 개를 들고 한 가지 색만 잡게 하면 고를 것이 생겨요. 얼마나 늦어지는지 견주어 봐요.',
        '처음 몇 번은 익숙해지면서 빨라져요. 연습을 두세 번 한 뒤에 재게 하세요.',
      ],
      ref: '자유 낙하 공식(g = 9.8 m/s²)으로 계산 · 수업 활동 예시',
    },
  ],
  asks: [
    { q: '신경계가 일하는 차례는?', options: ['정한다 → 느낀다 → 움직인다', '느낀다 → 정한다 → 움직인다', '움직인다 → 느낀다 → 정한다'], answer: 1, why: '감각 → 통합 → 반응', ref: 'OpenStax 12.1' },
    { q: '무릎 반사에서 바로 답하는 곳은?', options: ['대뇌', '소뇌', '척수'], answer: 2, why: '뇌의 명령을 기다리지 않아 빠르다', ref: 'OpenStax 14.3' },
    { q: '더 센 힘이 필요하면 신경은?', options: ['운동단위를 더 부른다', '운동단위를 줄인다', '신호를 멈춘다'], answer: 0, why: '작은 것부터 큰 것까지 차례로 부른다', ref: 'OpenStax 10.4' },
    { q: '고를 것이 늘어나면 반응은?', options: ['빨라진다', '늦어진다', '그대로다'], answer: 1, why: '무엇을 할지 정하는 시간이 든다', ref: HICK },
    { q: '움직임을 견주어 고치는 곳은?', options: ['소뇌', '뇌줄기', '척수'], answer: 0, why: '계획과 실제의 차이를 고친다', ref: 'OpenStax 13.2 · 14.3' },
  ],
  sources: [
    ...([
      ['10.4 Nervous System Control of Muscle Tension', '10-4-nervous-system-control-of-muscle-tension'],
      ['12.1 Basic Structure and Function of the Nervous System', '12-1-basic-structure-and-function-of-the-nervous-system'],
      ['12.4 The Action Potential', '12-4-the-action-potential'],
      ['12.5 Communication Between Neurons', '12-5-communication-between-neurons'],
      ['13.2 The Central Nervous System', '13-2-the-central-nervous-system'],
      ['14.3 Motor Responses', '14-3-motor-responses'],
    ] as const).map(([t, u]) => ({ label: `OpenStax, Anatomy and Physiology 2e — ${t}`, edition: '2판', url: `https://openstax.org/books/anatomy-and-physiology-2e/pages/${u}` })),
    { label: 'Woods DL 외. Factors influencing the latency of simple reaction time (초록)', edition: '2015', url: 'https://doi.org/10.3389/fnhum.2015.00131' },
    { label: "Proctor RW, Schneider DW. Hick's law for choice reaction time: A review (초록)", edition: '2018', url: 'https://doi.org/10.1080/17470218.2017.1322622' },
    { label: 'World Athletics Technical Rules — TR 16', edition: '2026', url: 'https://worldathletics.org/about-iaaf/documents/book-of-rules' },
  ],
}
