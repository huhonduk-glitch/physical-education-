import { BREATH } from './breathDeck'
import { ENERGY } from './energyDeck'
import { LEVER_DECK } from './leverDeck'
import { NERVE } from './nerveDeck'
import { MUSCLE } from './muscleDeck'
import { BASKETBALL_SHOT } from './basketballDeck'
import { BADMINTON_SMASH, TABLE_TENNIS_DRIVE } from './racketDecks'
import { SPRINT_RUN } from './sprintDeck'
import { GYMNASTICS_TURN } from './gymDeck'
import { BASEBALL_BATTING, HANDBALL_SHOT, TENNIS_SERVE } from './swingDecks'
import { FLYING_DISC, JUMP_ROPE } from './restDecks'
import { SOCCER_KICK } from './soccerDeck'
import { VOLLEYBALL_SKILLS } from './volleyballDeck'
import { STANDING_LONG_JUMP } from './sljDeck'
import type { GuideSource } from './sports'

/**
 * 운동생리학 수업자료 (2026-12-27 지시서). 종목이 아니라 부위별 묶음 하나 = 슬라이드 한 벌.
 * 사실은 OpenStax Anatomy and Physiology 2e 원문과 대조했다(절 번호가 ref). 그 책의 그림 · 문장은 비상업 조건이라 가져오지 않고 그림은 앱이 직접 그린다.
 */
export type Part = 'ra' | 'rv' | 'la' | 'lv' | 'pa' | 'pv' | 'ao' | 'vc' | 'lungs' | 'body' | 'tv' | 'puv' | 'mv' | 'aov'

export type BodyFig =
  /** on = 밝게 보일 곳(없으면 모두), ask = 이름 대신 '?'를 쓸 곳, zoom = 심장만 크게, wall = 심실 벽 두께 표시, still = 멈춘 심장(흐름 없음), brain = 온몸을 '뇌 · 온몸'으로, tag = 아래쪽 짧은 말 */
  | { kind: 'heart'; on: Part[]; ask?: Part; zoom?: boolean; wall?: boolean; still?: boolean; brain?: boolean; tag?: string }
  /** 누운 사람의 가슴을 가로로 자른 모습 */
  | { kind: 'chest'; on: 'down' | 'up' | 'lean'; depth?: boolean }
  /** 앞에서 본 가슴: 누르는 자리와 패드 자리 */
  | { kind: 'front'; on: ('hand' | 'padR' | 'padL' | 'heart')[] }
  | { kind: 'beat'; on: 'go' | 'gap' | 'swap' | 'only' | 'both' }
  | { kind: 'ecg'; on: 'normal' | 'vf' | 'shock' }
  | { kind: 'order'; on: number[] }
  | { kind: 'vessels'; on: ('artery' | 'vein')[] }
  | { kind: 'names'; on: ('pa' | 'pv' | 'ao' | 'vc')[] }
  | { kind: 'exchange'; on: ('lungs' | 'body')[] }
  | MuscleFig
  | EnergyFig
  | BreathFig
  | NerveFig
  | MechFig
  | SciFig

/** 근육 묶음 그림 (MuscleFigure) */
export type MuscleFig =
  | { kind: 'level'; on: 1 | 2 | 3 | 4 }
  | { kind: 'sarcomere'; on: 'rest' | 'short' | 'both'; lit?: 'z' | 'thick' | 'thin' | 'overlap' }
  | { kind: 'nerve'; on: 'signal' | 'ach' | 'spread' | 'calcium' | 'stop' | 'back' }
  | { kind: 'bridge'; on: 'covered' | 'open' | 'attach' | 'pull' | 'release' | 'cock' }
  | { kind: 'atp'; on: 1 | 2 | 3 }
  | { kind: 'arm'; on: 'up' | 'hold' | 'down'; lit?: 'muscle' | 'tendon' | 'joint'; text?: string }
  | { kind: 'knee'; pose: 'bent' | 'mid' | 'straight'; on: 'quad' | 'tendon' | 'ham'; text: string }

/** 호흡계 그림 (BreathNerveFigure). gasSwap = 폐포 · 근육과 피 사이의 기체 교환 */
export type BreathFig =
  | { kind: 'airPath'; on: 1 | 2 | 3 }
  | { kind: 'airPump'; on: 'in' | 'out' }
  | { kind: 'gasSwap'; at: 'lung' | 'muscle'; on: 'o2' | 'co2' }

/** 신경계 그림 (BreathNerveFigure) */
export type NerveFig =
  | { kind: 'neuron'; on: 1 | 2 | 3 }
  | { kind: 'synapse'; on: 1 | 2 | 3 }
  | { kind: 'reflex'; on: 1 | 2 | 3 }
  | { kind: 'motorUnit'; on: 'small' | 'big' | 'all' }

/** 에너지 대사 그림 (EnergyFigure) */
export type EnergyFig =
  | { kind: 'atpCycle'; on: 'spend' | 'low' | 'charge' | 'both' }
  /** on = 1 재료, 2 만드는 과정과 ATP, 3 남는 것 · 빠르기 · 시간 */
  | { kind: 'energyWay'; of: 'pcr' | 'gly' | 'oxy'; on: 1 | 2 | 3 }
  /** at초 동안 전력으로 운동했을 때의 몫 */
  | { kind: 'energyShare'; at: number }
  /** [이름, 앞쪽 몫 %]. on번째까지 보인다 */
  | { kind: 'energyBars'; bars: readonly (readonly [string, number])[]; on: number; names: readonly [string, string]; text: string }
  | { kind: 'soreness'; on: 'flat' | 'down' }

/** 운동역학 그림 (LeverFigure). F = 받침점, E = 힘점, L = 작용점 */
export type MechFig =
  | { kind: 'lever'; of: 'seesaw' | 'barrow' | 'tweezers' | 'head' | 'heel' | 'arm' | 'knee'; on?: ('F' | 'E' | 'L')[]; ask?: 'F' | 'E' | 'L' }
  | { kind: 'classes'; on: (1 | 2 | 3)[] }
  | { kind: 'plane'; on: 'sagittal' | 'frontal' | 'transverse' }
  | { kind: 'torque'; on: 'arms' | 'calc' | 'bent' }
  | { kind: 'gain'; on: 'force' | 'speed' }
  | { kind: 'reach'; on: 'near' | 'far' }
  | { kind: 'bat'; on: 'long' | 'short' }

/** 종목 속 과학 원리 그림 (ScienceFigure). 원리 카드가 값을 정하고 종목이 다시 쓴다 */
export type SciFig =
  | { kind: 'leg'; pose: 'stand' | 'squat' | 'drive' | 'off'; on?: ('hip' | 'knee' | 'ankle')[]; force?: 'me' | 'pair' | 'split'; text: string }
  | { kind: 'ssc'; on: 'stretch' | 'turn' | 'shorten' }
  /** 세 줄 카드: [큰 글, 설명] */
  | { kind: 'rows'; rows: readonly (readonly [string, string])[]; on: number }
  /** study = 연구 이름. 없으면 '예시 숫자'라고 적힌다 */
  | { kind: 'calc'; rows: readonly (readonly [string, string])[]; ans: string; study?: string }
  | { kind: 'bars'; title: string; unit: string; bars: readonly (readonly [string, number])[]; note: string }
  | { kind: 'area'; x: string; areas: readonly { name: string; pts: readonly (readonly [number, number])[]; at: readonly [number, number, ('start' | 'end')?]; tone?: number }[]; text: string }
  | { kind: 'paths'; paths: readonly { name: string; v: number; deg: number; h: number; tone?: number; faint?: boolean }[]; split?: 'x' | 'y'; max?: readonly [number, number]; text: string }
  /** 자유투 거리에서 링까지. h = 놓는 높이(m) */
  | { kind: 'shot'; shots: readonly { name: string; deg: number; h?: number; tone?: number }[]; text: string }
  /** 링을 옆에서 본 그림. deg = 공이 들어가는 각도(수평에서) */
  | { kind: 'ring'; deg: number; text: string }
  /** 오른쪽으로 가는 공의 회전 */
  | { kind: 'spin'; dir: 'back' | 'top'; on: 'turn' | 'floor' | 'rim' | 'board' | 'air' | 'racket'; above?: boolean; text: string }
  /** 회전 없는 공이 갈 수 있는 여러 길 */
  | { kind: 'wobble'; text: string }
  /** 네트 위를 곧게 넘는 공. h = 때리는 높이(m), 네트 1 m 앞에서 */
  | { kind: 'net'; net: number; hits: readonly { h: number; tone?: number }[]; text: string }
  /** 땅이 미는 힘 n(N)을 앞 · 위로 나눔. deg = 바닥에서 잰 각도 */
  | { kind: 'lean'; deg: number; n: number; text: string }
  /** 편 몸과 모은 몸의 회전 */
  | { kind: 'tuck'; on: 'open' | 'tuck'; text: string }
  /** 옆에서 본 원반: 뜨는 힘 · 안 돌 때 · 돌 때 */
  | { kind: 'disc'; on: 'lift' | 'flip' | 'spin'; text: string }
  /** 셔틀콕이 거리에 따라 느려지는 그래프. air = 저항이 있는 선도 그린다 */
  | { kind: 'slow'; v: number; air?: boolean; marks?: readonly number[]; text: string }
  /** 셔틀콕이 맞은 뒤 돌아서는 모습 */
  | { kind: 'shuttle'; on: 'hit' | 'turn' | 'fly'; text: string }
  /** 기저면(가운데에서 양옆 half m)과 무게중심 [옆, 높이] m */
  | { kind: 'base'; half: number; com: readonly [number, number]; turn?: boolean; text: string }
  /** 차는 다리: 뒤로 → 넓적다리 → 종아리 */
  | { kind: 'kick'; on: 'back' | 'thigh' | 'hit'; text: string }
  /** 위에서 본 공, 차는 자리 (차는 사람 기준) */
  | { kind: 'strike'; at: 'mid' | 'right' | 'left'; text: string }
  | { kind: 'jump'; on: 'all' | 'takeoff' | 'flight' | 'landing' | 'air-back' | 'air-front' | 'reach' | 'sit'; text: string }

export interface BodyStep {
  /** 화면에 크게 나오는 핵심어 */
  k: string
  /** 핵심어 아래 짧은 한 줄 */
  line: string
  fig: BodyFig
}
export interface BodyScene {
  title: string
  steps: BodyStep[]
  /** 차례가 있는 장 (자료 화면에서 → 로 잇는다) */
  flow?: boolean
  /** 선생님 대본 (PPT 발표자 노트 · 자료 화면) */
  notes: string[]
  ref: string
}
export interface BodyAsk {
  q: string
  fig?: BodyFig
  options: string[]
  /** 번호 하나 = 고르기, 여러 개 = 순서 맞히기 */
  answer: number | number[]
  why: string
  ref: string
}
export interface BodyDeck {
  id: string
  /** 없으면 운동생리학 */
  field?: '운동역학'
  /** 종목별 과학 원리: 이 종목 안내 화면에서도 연다 */
  sport?: string
  /** 같은 자료를 함께 보여 줄 다른 종목 */
  also?: string[]
  /** 투사체를 직접 밀어 보는 칸 */
  lab?: boolean
  name: string
  summary: string
  /** 표지 · 자료 화면 · 출처에 늘 보이는 주의 */
  caution?: string
  cover: BodyFig
  standards: string[]
  scenes: BodyScene[]
  asks: BodyAsk[]
  sources: GuideSource[]
  /** 새 탭으로 여는 공개 화면 (예: 3D 몸 보기) */
  links?: { label: string; url: string }[]
}

const h = (on: Part[], zoom = false): BodyFig => ({ kind: 'heart', on, ...(zoom && { zoom }) })
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })

const PULMONARY: Part[] = ['rv', 'pa', 'lungs', 'pv', 'la']
const SYSTEMIC: Part[] = ['lv', 'ao', 'body', 'vc', 'ra']

const CIRCULATION: BodyDeck = {
  id: 'circulation',
  name: '순환계',
  summary: '심장의 방과 판막 · 폐순환 · 체순환',
  cover: h([]),
  standards: ['[12스의01-01]', '[12스의02-01]', '[12스과02-02]'],
  scenes: [
    {
      title: '순환은 두 개',
      steps: [
        step('폐순환', '심장 ↔ 폐', h(PULMONARY)),
        step('체순환', '심장 ↔ 온몸', h(SYSTEMIC)),
        step('이어진 한 길', '둘을 번갈아 돈다', h([])),
      ],
      notes: [
        '피가 도는 길은 두 개예요. 심장에서 폐로 갔다 오는 폐순환, 심장에서 온몸으로 갔다 오는 체순환(온몸 순환)입니다.',
        '폐순환에서는 산소를 받고 이산화탄소를 내보내요. 체순환에서는 온몸의 조직에 산소를 주고 이산화탄소를 받아 와요.',
        '두 길은 따로 떨어진 것이 아니라 하나로 이어져 있어요. 폐순환이 끝나는 곳에서 체순환이 시작됩니다.',
        '빨강은 산소가 많은 피, 파랑은 산소가 적은 피를 나타내는 약속이에요. 실제 피가 파란색인 것은 아니에요.',
      ],
      ref: 'OpenStax 19.1',
    },
    {
      title: '심장의 네 방',
      steps: [
        step('우심방', '온몸에서 온 피를 받는다', h(['ra'], true)),
        step('우심실', '폐로 내보낸다', h(['rv'], true)),
        step('좌심방', '폐에서 온 피를 받는다', h(['la'], true)),
        step('좌심실', '온몸으로 내보낸다', h(['lv'], true)),
        step('심방은 받고', '심실은 내보낸다', h(['ra', 'rv', 'la', 'lv'], true)),
      ],
      notes: [
        '먼저 방향부터: 그림의 오른쪽 · 왼쪽은 보는 우리가 아니라 그 사람 기준이에요. 그래서 우심방 · 우심실이 화면에서는 왼쪽에 있어요.',
        '위쪽 두 방이 심방, 아래쪽 두 방이 심실이에요. 심방은 돌아온 피를 받고, 심실은 피를 심장 밖으로 내보내요.',
        '오른쪽 심장(우심방 · 우심실)에는 산소가 적은 피, 왼쪽 심장(좌심방 · 좌심실)에는 산소가 많은 피가 지나가요. 가운데 벽(사이막)이 둘을 나눠 섞이지 않게 해요.',
        '그림은 길을 보기 쉽게 단순하게 그린 것이에요. 실제 심장에서는 폐동맥과 대동맥이 서로 엇갈려 지나가요.',
      ],
      ref: 'OpenStax 19.1',
    },
    {
      title: '판막은 한쪽 문',
      steps: [
        step('① 삼첨판', '우심방 → 우심실', h(['tv'], true)),
        step('② 폐동맥판', '우심실 → 폐동맥', h(['puv'], true)),
        step('③ 이첨판', '좌심방 → 좌심실', h(['mv'], true)),
        step('④ 대동맥판', '좌심실 → 대동맥', h(['aov'], true)),
        step('거꾸로 못 간다', '피는 한 방향으로만', h(['tv', 'puv', 'mv', 'aov'], true)),
      ],
      notes: [
        '판막은 피가 거꾸로 흐르지 않게 막는 문이에요. 심장에는 네 개가 있어요.',
        '심방과 심실 사이에 두 개: 오른쪽은 삼첨판(세 조각), 왼쪽은 이첨판(두 조각)이에요. 이첨판은 승모판이라고도 불러요.',
        '심실에서 나가는 곳에 두 개: 폐동맥판과 대동맥판이에요.',
        '심실이 수축하면 삼첨판 · 이첨판은 닫히고 폐동맥판 · 대동맥판이 열려요. 심실이 이완하면 반대로 됩니다.',
      ],
      ref: 'OpenStax 19.1 · 19.3',
    },
    {
      title: '폐순환',
      flow: true,
      steps: [
        step('우심실', '산소 적은 피를 밀어낸다', h(['rv'])),
        step('폐동맥', '폐로 가는 길', h(['pa'])),
        step('폐', '산소를 받는다', h(['lungs'])),
        step('폐정맥', '심장으로 돌아오는 길', h(['pv'])),
        step('좌심방', '산소 많은 피가 도착', h(['la'])),
      ],
      notes: [
        '폐순환의 순서: 우심실 → 폐동맥 → 폐의 모세혈관 → 폐정맥 → 좌심방.',
        '우심실이 수축하면 산소가 적은 피가 폐동맥으로 나가요. 폐동맥은 왼쪽 폐와 오른쪽 폐로 갈라져요.',
        '폐의 모세혈관에서 산소가 피로 들어오고 이산화탄소가 나가요.',
        '산소가 많아진 피는 폐정맥을 지나 좌심방으로 돌아와요. 폐정맥은 보통 네 개(왼쪽 두 개, 오른쪽 두 개)예요.',
      ],
      ref: 'OpenStax 19.1 · 20.5',
    },
    {
      title: '체순환',
      flow: true,
      steps: [
        step('좌심실', '산소 많은 피를 밀어낸다', h(['lv'])),
        step('대동맥', '온몸으로 가는 길', h(['ao'])),
        step('온몸', '산소를 준다', h(['body'])),
        step('대정맥', '심장으로 돌아오는 길', h(['vc'])),
        step('우심방', '산소 적은 피가 도착', h(['ra'])),
      ],
      notes: [
        '체순환의 순서: 좌심실 → 대동맥 → 온몸의 모세혈관 → 대정맥 → 우심방.',
        '좌심실이 수축하면 산소가 많은 피가 대동맥으로 나가 온몸으로 갈라져요. 머리와 뇌로 가는 피도 여기서 나가요.',
        '온몸의 모세혈관에서 산소와 영양분을 조직에 주고, 이산화탄소와 노폐물을 받아요.',
        '위쪽 몸의 피는 위대정맥, 가로막 아래의 피는 아래대정맥으로 모여 우심방으로 돌아와요. 그림에서는 하나로 그렸어요.',
      ],
      ref: 'OpenStax 19.1 · 20.5',
    },
    {
      title: '피 한 방울의 한 바퀴',
      flow: true,
      steps: [
        step('우심방', '온몸에서 돌아온 피', h(['ra'])),
        step('삼첨판', '문이 열린다', h(['tv'])),
        step('우심실', '폐로 밀어낸다', h(['rv'])),
        step('폐동맥판', '문이 열린다', h(['puv'])),
        step('폐동맥', '산소 적은 피', h(['pa'])),
        step('폐', '산소를 받는다', h(['lungs'])),
        step('폐정맥', '산소 많은 피', h(['pv'])),
        step('좌심방', '폐에서 돌아온 피', h(['la'])),
        step('이첨판', '문이 열린다', h(['mv'])),
        step('좌심실', '온몸으로 밀어낸다', h(['lv'])),
        step('대동맥판', '문이 열린다', h(['aov'])),
        step('대동맥', '산소 많은 피', h(['ao'])),
        step('온몸', '산소를 준다', h(['body'])),
        step('대정맥', '산소 적은 피', h(['vc'])),
        step('다시 우심방', '한 바퀴 끝', h(['ra'])),
      ],
      notes: [
        '피 한 방울을 따라가 봐요: 우심방 → 우심실 → 폐동맥 → 폐 → 폐정맥 → 좌심방 → 좌심실 → 대동맥 → 온몸 → 대정맥 → 우심방.',
        '한 바퀴를 도는 동안 심장을 두 번 지나가요. 한 번은 오른쪽 심장, 한 번은 왼쪽 심장이에요.',
        '학생 활동: 단계를 넘기기 전에 "다음은 어디일까?"를 먼저 물어보세요. 학생이 각자 심장의 방 · 혈관 · 폐 · 온몸을 맡아 공(피)을 순서대로 넘기는 놀이로 해도 좋아요.',
      ],
      ref: 'OpenStax 19.1',
    },
    {
      title: '두 심실은 함께 뛴다',
      steps: [
        step('같은 때', '두 심실이 함께 수축', h(['rv', 'lv'], true)),
        step('같은 양', '한 번에 내보내는 양이 같다', h(['rv', 'pa', 'lv', 'ao'], true)),
        step('다른 벽 두께', '왼쪽이 훨씬 두껍다', { kind: 'heart', on: ['rv', 'lv'], zoom: true, wall: true }),
      ],
      notes: [
        '한 바퀴를 순서대로 배우면 오른쪽이 먼저, 왼쪽이 나중에 뛴다고 생각하기 쉬워요. 실제로는 두 심방이 수축한 다음 두 심실이 함께 수축해요.',
        '우심실과 좌심실이 한 번에 내보내는 피의 양은 같아요.',
        '그런데 좌심실 벽이 훨씬 두꺼워요. 온몸을 도는 길은 길고 저항이 커서 더 큰 압력으로 밀어야 하기 때문이에요. 폐로 가는 길은 짧고 저항이 작아요.',
      ],
      ref: 'OpenStax 19.1 · 19.3',
    },
    {
      title: '동맥과 정맥',
      steps: [
        step('동맥', '심장에서 나가는 혈관', { kind: 'vessels', on: ['artery'] }),
        step('정맥', '심장으로 돌아오는 혈관', { kind: 'vessels', on: ['vein'] }),
        step('방향으로 구분', '산소가 아니라 방향!', { kind: 'vessels', on: ['artery', 'vein'] }),
      ],
      notes: [
        '동맥은 심장에서 나가는 혈관, 정맥은 심장으로 돌아오는 혈관이에요. 산소의 양이 아니라 피가 가는 방향으로 이름을 붙여요.',
        '동맥은 심장이 밀어낸 높은 압력을 견뎌야 해서 벽이 두껍고 안쪽 공간이 좁아요.',
        '정맥은 압력이 낮아서 벽이 얇고 안쪽 공간이 넓어요. 팔다리의 정맥에는 판막이 많아 피가 심장 쪽으로만 가게 도와요.',
      ],
      ref: 'OpenStax 20.1',
    },
    {
      title: '동맥혈과 정맥혈',
      steps: [
        step('동맥혈', '산소가 많은 피', { kind: 'names', on: ['ao', 'pv'] }),
        step('정맥혈', '산소가 적은 피', { kind: 'names', on: ['pa', 'vc'] }),
        step('폐에서는 반대', '폐동맥에 정맥혈!', { kind: 'names', on: ['pa', 'pv'] }),
      ],
      notes: [
        '"동맥에는 산소가 많은 피"라고 외우면 폐에서 틀려요. 동맥 · 정맥은 혈관의 이름이고, 동맥혈 · 정맥혈은 피에 산소가 얼마나 있는지를 말해요.',
        '폐동맥은 심장에서 나가니까 동맥이지만, 아직 폐에 가기 전이라 산소가 적은 피(정맥혈)가 흘러요.',
        '폐정맥은 심장으로 돌아오니까 정맥이지만, 폐에서 산소를 받은 뒤라 산소가 많은 피(동맥혈)가 흘러요.',
        '태어난 뒤의 몸에서 산소가 적은 피가 흐르는 동맥은 폐동맥 쪽뿐이고, 산소가 많은 피가 흐르는 정맥은 폐정맥뿐이에요.',
      ],
      ref: 'OpenStax 19.1',
    },
    {
      title: '모세혈관에서 바꾼다',
      steps: [
        step('폐에서', '산소가 피로 들어온다', { kind: 'exchange', on: ['lungs'] }),
        step('온몸에서', '산소가 세포로 나간다', { kind: 'exchange', on: ['body'] }),
        step('서로 반대', '그래서 둘 다 필요', { kind: 'exchange', on: ['lungs', 'body'] }),
      ],
      notes: [
        '산소와 이산화탄소를 바꾸는 일은 굵은 혈관이 아니라 아주 가는 모세혈관에서 일어나요.',
        '폐의 모세혈관: 산소가 피로 들어오고 이산화탄소가 피에서 나가요.',
        '온몸의 모세혈관: 산소와 영양분이 조직으로 나가고 이산화탄소와 노폐물이 피로 들어와요.',
        '다음 시간 연결: 심장이 멈추면 이 흐름이 끊겨요. 폐에 산소가 있어도 뇌까지 옮겨 줄 피가 흐르지 않아요.',
      ],
      ref: 'OpenStax 19.1 · 20.1',
    },
  ],
  asks: [
    { q: '?는 어느 방일까요?', fig: { kind: 'heart', on: ['la'], ask: 'la', zoom: true }, options: ['우심방', '좌심방', '우심실', '좌심실'], answer: 1, why: '화면에서는 오른쪽이지만 그 사람 기준으로 왼쪽이고, 위에 있으니 좌심방', ref: 'OpenStax 19.1' },
    { q: '폐동맥에는 어떤 피가 흐를까요?', options: ['산소가 많은 피', '산소가 적은 피'], answer: 1, why: '아직 폐에 가기 전이라 산소가 적은 피(정맥혈)', ref: 'OpenStax 19.1' },
    { q: '체순환 순서대로 놓아 보세요', options: ['대정맥', '좌심실', '온몸', '우심방', '대동맥'], answer: [1, 4, 2, 0, 3], why: '왼쪽 심실에서 나가 오른쪽 심방으로 돌아온다', ref: 'OpenStax 19.1' },
    { q: '좌심실 벽이 우심실보다 두꺼운 까닭은?', options: ['피를 더 많이 내보내서', '더 큰 압력으로 온몸까지 밀어야 해서', '산소가 많은 피라서'], answer: 1, why: '내보내는 양은 같지만 온몸을 도는 길의 저항이 더 크다', ref: 'OpenStax 19.1' },
  ],
  sources: [
    { label: 'OpenStax, Anatomy and Physiology 2e — 19.1 Heart Anatomy', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy' },
    { label: 'OpenStax, Anatomy and Physiology 2e — 19.3 Cardiac Cycle', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle' },
    { label: 'OpenStax, Anatomy and Physiology 2e — 20.1 Structure and Function of Blood Vessels', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/20-1-structure-and-function-of-blood-vessels' },
    { label: 'OpenStax, Anatomy and Physiology 2e — 20.5 Circulatory Pathways', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/20-5-circulatory-pathways' },
  ],
}

const press = (on: Part[], tag: string): BodyFig => ({ kind: 'heart', on, brain: true, tag })
const G = '가이드라인'

/** 숫자는 가이드라인 전문에서 쪽수를 확인한 것만 쓴다 (시험 tests/cprDeck.test.ts의 표) */
const CPR: BodyDeck = {
  id: 'cpr',
  name: '심폐소생술의 원리',
  summary: '멈춘 순환을 손으로 잇는 까닭',
  caution: '원리를 설명하는 자료예요. 실습은 마네킹과 강사가 필요해요.',
  cover: { kind: 'chest', on: 'down' },
  standards: ['[12체육1-01-03]', '[12스의01-01]'],
  scenes: [
    {
      title: '심장이 멈추면',
      steps: [
        step('뛰는 심장', '피가 쉬지 않고 돈다', { kind: 'heart', on: [], brain: true }),
        step('멈춘 심장', '피가 흐르지 않는다', { kind: 'heart', on: [], brain: true, still: true, tag: '흐름 없음' }),
        step('뇌가 위험하다', '산소를 나를 피가 없다', { kind: 'heart', on: ['body'], brain: true, still: true, tag: '흐름 없음' }),
        step('4~5분', '뒤에는 뇌 손상 시작', { kind: 'heart', on: ['body'], brain: true, still: true, tag: '흐름 없음' }),
      ],
      notes: [
        '지난 시간에 배운 두 순환을 떠올려 보세요. 폐에서 산소를 받아도, 그 피를 뇌와 온몸으로 밀어 주는 것은 심장이에요.',
        '심장이 멈추면 폐순환과 체순환이 함께 끊겨요. 산소를 실어 나를 피가 흐르지 않아요.',
        '심장이 멈추고 4~5분이 지나면 산소가 모자라 뇌 손상이 시작돼요. 구급대가 오기 전에 곁에 있는 사람이 시작해야 하는 까닭이에요.',
        '심폐소생술은 멈춘 순환과 호흡을 사람이 대신 이어서, 조직에 최소한의 산소를 보내는 응급처치예요.',
      ],
      ref: `${G} 3쪽 · OpenStax 19.1`,
    },
    {
      title: '무엇부터 할까',
      flow: true,
      steps: [
        step('반응 확인', '어깨를 두드리며 묻는다', { kind: 'order', on: [1] }),
        step('119 신고', '심장충격기도 부탁한다', { kind: 'order', on: [2] }),
        step('호흡 확인', '119 안내를 따른다', { kind: 'order', on: [3] }),
        step('가슴압박', '숨이 없거나 이상하면', { kind: 'order', on: [4] }),
        step('심장충격기', '오는 대로 켠다', { kind: 'order', on: [5] }),
        step('계속한다', '구급대가 올 때까지', { kind: 'order', on: [6] }),
      ],
      notes: [
        '먼저 그곳이 안전한지 살피고 다가가요. 어깨를 가볍게 두드리며 "괜찮으세요?" 하고 물어요.',
        '반응이 없으면 숨을 확인하기 전에 119에 먼저 신고하고 심장충격기를 부탁해요. 스피커폰으로 켜 두면 안내를 들으며 할 수 있어요.',
        '헐떡이거나 가끔 쉬는 숨은 정상 호흡이 아니에요. 심장이 멈춘 직후에 나타날 수 있는 숨이라, 숨을 쉰다고 착각하기 쉬워요.',
        '일반인은 맥박을 확인하지 않아요. 반응이 없고 숨이 없거나 이상하면 바로 가슴압박을 시작해요.',
        '구급대가 오거나, 환자가 움직이거나, 숨이 정상으로 돌아올 때까지 계속해요.',
        '심장이 멈춘 것이 아닌 사람에게 했더라도 크게 다치게 할 가능성은 낮아요. 의심되면 시작해요.',
      ],
      ref: `${G} 57쪽 · 60~62쪽 · 65쪽 · 71쪽`,
    },
    {
      title: '누르면 밀려 나간다',
      steps: [
        step('심장이 눌린다', '복장뼈와 척추 사이에서', { kind: 'chest', on: 'down' }),
        step('우심실에서', '폐로 밀려 나간다', press(['rv', 'pa', 'lungs'], '누를 때')),
        step('좌심실에서', '뇌와 온몸으로 나간다', press(['lv', 'ao', 'body'], '누를 때')),
        step('두 순환이 함께', '한 번 누르면 양쪽으로', press(['rv', 'pa', 'lungs', 'lv', 'ao', 'body'], '누를 때')),
      ],
      notes: [
        '심장은 가슴 앞의 복장뼈(가슴뼈)와 등 쪽의 척추 사이에 있어요. 그래서 가슴을 누르면 심장 속 피가 눌려 나가요.',
        '우심실의 피는 폐동맥을 지나 폐로, 좌심실의 피는 대동맥을 지나 뇌와 온몸으로 가요. 지난 시간에 본 길 그대로예요.',
        '그림은 심장이 눌리는 모습만 단순하게 보여 줘요. 가슴 안의 압력이 바뀌는 것도 피의 흐름에 영향을 줘요.',
        '심폐소생술은 조직에 최소한의 산소를 보내며 시간을 버는 일이에요. 그래서 다음 장들처럼 제대로, 쉬지 않고 눌러야 해요.',
      ],
      ref: `OpenStax 19.1 · ${G} 3쪽 · 65쪽 · 69쪽`,
    },
    {
      title: '떼면 다시 채워진다',
      steps: [
        step('끝까지 올라오게', '심장에 피가 다시 찬다', { kind: 'chest', on: 'up' }),
        step('두 심방으로', '온몸과 폐에서 돌아온다', press(['vc', 'ra', 'rv', 'pv', 'la', 'lv'], '뗄 때')),
        step('기대고 있으면', '덜 채워진다', { kind: 'chest', on: 'lean' }),
      ],
      notes: [
        '누르는 것만큼 떼는 것도 중요해요. 가슴이 완전히 올라와야 다음에 보낼 피가 심장에 채워져요.',
        '손에 체중을 실은 채 기대면 가슴 안의 압력이 높아져서, 심장 근육으로 가는 피도 줄어들어요.',
        '누르고 나서 가슴에 기대지 않는 것이 핵심이에요. 누르는 시간과 떼는 시간은 같게 해요.',
        '학생 활동: 물이 든 스포이트나 물약 병을 눌렀다 놓아 보세요. 다 놓기 전에 다시 누르면 나오는 물이 줄어요.',
      ],
      ref: `${G} 66쪽 · 69쪽`,
    },
    {
      title: '어디를 얼마나',
      steps: [
        step('복장뼈 아래쪽 절반', '가슴 한가운데', { kind: 'front', on: ['hand'] }),
        step('약 5 cm', '깊이 (보통 체격의 성인)', { kind: 'chest', on: 'down', depth: true }),
        step('100~120번', '일 분 동안 누르는 횟수', { kind: 'beat', on: 'go' }),
      ],
      notes: [
        '자리: 가슴 한가운데, 복장뼈의 아래쪽 절반이에요. 한 손의 손바닥 뒤꿈치를 대고 다른 손을 겹쳐 깍지를 껴요. 손가락 끝은 가슴에 닿지 않게 해요.',
        '주로 쓰는 손을 아래에 두는 것이 유리해요. 팔꿈치를 펴고 체중으로 곧게 눌러요.',
        '깊이: 보통 체격의 성인은 약 5 cm. 6 cm를 넘으면 다칠 위험이 커질 수 있어요. 실제로는 얕게 누르는 일이 많아요.',
        '빠르기: 일 분에 100~120번. 더 빨리 누르면 깊이가 얕아진다는 연구가 있어요.',
        '바닥은 단단해야 해요. 푹신하면 몸이 함께 내려가 가슴이 덜 눌려요. 그림에서 눌린 깊이는 실제 비율이 아니에요.',
        '아기와 어린이는 깊이와 손 모양이 달라요. 이 장은 성인 기준이에요.',
      ],
      ref: `${G} 66~70쪽 (위치 · 깊이 · 속도 66쪽, 자세 68쪽)`,
    },
    {
      title: '멈추지 않는다',
      steps: [
        step('누르는 동안만', '피가 흐른다', { kind: 'beat', on: 'go' }),
        step('손을 멈추면', '흐름도 끊긴다', { kind: 'beat', on: 'gap' }),
        step('2분마다 교대', '지치면 얕아진다', { kind: 'beat', on: 'swap' }),
      ],
      notes: [
        '심장이 멈춰 있으니 피를 움직이는 것은 누르는 힘뿐이에요. 손을 멈추면 흐름도 멈춰요. 그래서 멈추는 횟수와 시간을 가장 짧게 해요.',
        '전체 시간 가운데 적어도 60%는 가슴을 누르고 있어야 하고, 높을수록 좋아요.',
        '누르는 사람이 지치면 깊이가 얕아져요. 두 명이 넘으면 2분마다 바꿔요. 바꿀 때도 멈추는 시간을 짧게 해요.',
        '가슴압박 시작이 1분 늦어질 때마다 뇌 기능을 잘 회복할 가능성이 13%씩 줄었다는 연구가 있어요. 곁에 있던 사람이 심폐소생술을 하면 생존율이 약 4배까지 높았어요.',
      ],
      ref: `${G} 38쪽 · 57쪽 · 66쪽 · 70쪽`,
    },
    {
      title: '인공호흡을 못 하겠다면',
      steps: [
        step('가슴압박만', '이것만으로도 도움', { kind: 'beat', on: 'only' }),
        step('배웠다면 함께', '인공호흡 2번씩 함께', { kind: 'beat', on: 'both' }),
      ],
      notes: [
        '인공호흡을 배우지 않았거나 꺼려지면 가슴압박만 계속해요. 아무것도 하지 않는 것보다 생존율을 높여요.',
        '인공호흡을 배웠고 할 뜻이 있으면 가슴압박 30번과 인공호흡 2번을 되풀이해요.',
        '물에 빠졌을 때처럼 숨이 막혀 심장이 멈춘 경우에는 피 속 산소가 이미 모자라서 인공호흡이 특히 중요해요.',
      ],
      ref: `${G} 57쪽 · 66쪽 · 67쪽 · 71쪽`,
    },
    {
      title: '심장충격기가 하는 일',
      steps: [
        step('평소의 심장', '규칙적인 신호로 뛴다', { kind: 'ecg', on: 'normal' }),
        step('심실세동', '떨기만 하고 못 밀어낸다', { kind: 'ecg', on: 'vf' }),
        step('전기 충격', '떨림을 끝낸다', { kind: 'ecg', on: 'shock' }),
        step('바로 다시 압박', '충격 뒤에도 곧바로', { kind: 'beat', on: 'go' }),
      ],
      notes: [
        '갑자기 생긴 심장정지는 대부분 심실세동 때문에 일어나요. 심장이 가만히 멈춘 것이 아니라, 신호가 뒤죽박죽이 되어 떨기만 하고 피를 밀어내지 못해요.',
        '충격은 멈춘 심장을 켜는 스위치가 아니에요. 짧고 강한 전류로 떨림을 끝내서, 심장이 스스로 규칙적인 신호를 되찾게 하는 것이에요.',
        '기계가 심장 신호를 읽고 충격이 필요한지 알려 줘요. "필요하지 않습니다"라고 하면 충격 없이 바로 가슴압박을 이어 가요.',
        '충격을 준 직후에도 곧바로 가슴압박을 다시 시작해요. 기계는 2분마다 다시 확인해요.',
        '심전도 그림은 차이를 보이려고 단순하게 그린 모양이에요.',
      ],
      ref: `${G} 57쪽 · 79쪽 · 82쪽 · 139쪽 · OpenStax 19.2`,
    },
    {
      title: '패드는 어디에',
      steps: [
        step('오른쪽 빗장뼈 아래', '한 장', { kind: 'front', on: ['padR'] }),
        step('왼쪽 옆구리 쪽', '젖꼭지 아래에 한 장', { kind: 'front', on: ['padL'] }),
        step('심장을 사이에', '사이로 전류가 지난다', { kind: 'front', on: ['padR', 'padL', 'heart'] }),
      ],
      notes: [
        '오른쪽 · 왼쪽은 환자 기준이에요. 패드 겉에 그려진 그림대로 맨 가슴에 단단히 붙여요. 땀이나 이물질은 닦아요.',
        '두 패드 사이에 심장이 있어야 전류가 심장을 지나가요.',
        '기계가 분석할 때와 충격을 줄 때는 아무도 환자에게 닿지 않게 해요. "모두 떨어지세요!"라고 외치고 눈으로 확인한 뒤 버튼을 눌러요.',
        '여성이라고 망설이지 않아요. 속옷을 풀거나 벗기지 않고 위치만 옮겨, 가슴 조직을 피해 맨살에 붙여요.',
        '8세가 안 된 어린이는 되도록 소아용으로 바꿔 쓰고, 없으면 성인용을 그대로 써요.',
      ],
      ref: `${G} 55쪽 · 82~84쪽 (어린이 84쪽)`,
    },
    {
      title: '시간을 벌고, 되돌린다',
      steps: [
        step('가슴압박', '피를 보내 시간을 번다', press(['rv', 'pa', 'lungs', 'lv', 'ao', 'body'], '누를 때')),
        step('심장충격기', '떨림을 끝내 되돌린다', { kind: 'ecg', on: 'shock' }),
        step('둘 다 빨리', '곁에 있는 사람부터', { kind: 'order', on: [4, 5] }),
      ],
      notes: [
        '가슴압박은 뇌 손상을 늦추며 시간을 벌지만, 그것만으로 심장이 곧바로 다시 뛰는 일은 드물어요.',
        '심장충격기는 떨림을 끝내지만, 그때까지 뇌와 심장에 피를 보내 줄 가슴압박이 있어야 효과가 커져요. 그래서 둘 다 필요해요.',
        '정리 질문: "가슴을 누르면 피는 어디로 가나요?", "왜 끝까지 떼야 하나요?", "왜 멈추면 안 되나요?"를 학생이 자기 말로 설명하게 해 보세요.',
        '이 자료로 원리를 이해했다면, 다음은 마네킹으로 직접 해 볼 차례예요.',
      ],
      ref: `${G} 79쪽 · 139쪽`,
    },
  ],
  asks: [
    { q: '가슴을 누를 때 좌심실의 피는 어디로 갈까요?', options: ['폐', '뇌와 온몸', '우심방'], answer: 1, why: '좌심실 → 대동맥 → 뇌와 온몸. 폐로 가는 것은 우심실의 피', ref: 'OpenStax 19.1' },
    { q: '누른 뒤 가슴이 끝까지 올라오게 하는 까닭은?', options: ['손을 쉬게 하려고', '심장에 피를 다시 채우려고', '숨을 쉬게 하려고'], answer: 1, why: '채워져야 다음에 누를 때 보낼 피가 있다', ref: `${G} 66쪽` },
    { q: '쓰러진 사람을 보았을 때의 순서는?', options: ['호흡 확인', '가슴압박', '반응 확인', '119 신고'], answer: [2, 3, 0, 1], why: '숨을 확인하기 전에 119에 먼저 신고한다', ref: `${G} 57쪽` },
    { q: '심장충격기가 하는 일은?', options: ['떨기만 하는 심장의 떨림을 끝낸다', '멈춘 심장에 피를 넣는다', '숨을 불어넣는다'], answer: 0, why: '떨림이 끝나면 심장이 규칙적인 신호를 되찾을 수 있다', ref: `${G} 139쪽` },
    { q: '충격을 준 직후에 할 일은?', options: ['맥박을 찾는다', '심장충격기를 끈다', '바로 가슴압박을 다시 한다'], answer: 2, why: '멈추는 시간을 가장 짧게 한다', ref: `${G} 82쪽` },
  ],
  sources: [
    { label: '질병관리청 · 대한심폐소생협회, 2025년 한국 심폐소생술 가이드라인 (쪽수는 책에 인쇄된 쪽수)', edition: '2026-02-09 파일', url: 'https://www.kacpr.org/' },
    { label: 'OpenStax, Anatomy and Physiology 2e — 19.1 Heart Anatomy', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy' },
    { label: 'OpenStax, Anatomy and Physiology 2e — 19.2 Cardiac Muscle and Electrical Activity', edition: '2판', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-2-cardiac-muscle-and-electrical-activity' },
  ],
}

export const BODY_DECKS: BodyDeck[] = [CIRCULATION, CPR, MUSCLE, ENERGY, BREATH, NERVE, LEVER_DECK, STANDING_LONG_JUMP, BASKETBALL_SHOT, VOLLEYBALL_SKILLS, SOCCER_KICK, BADMINTON_SMASH, TABLE_TENNIS_DRIVE, SPRINT_RUN, GYMNASTICS_TURN, BASEBALL_BATTING, HANDBALL_SHOT, TENNIS_SERVE, JUMP_ROPE, FLYING_DISC]
/** 운동생리학은 /body, 운동역학은 /mechanics */
export const deckPath = (d: BodyDeck) => `/${d.field ? 'mechanics' : 'body'}/${d.id}`
/** 답을 보일 때: 물음표를 이름으로 */
export const solved = (f: BodyFig): BodyFig => ('ask' in f ? { ...f, ask: undefined } : f)
export const bodyDeckOf = (id: string) => BODY_DECKS.find((d) => d.id === id)
export const decksOfSport = (id: string) => BODY_DECKS.filter((d) => d.sport === id || d.also?.includes(id))
