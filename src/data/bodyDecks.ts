import type { GuideSource } from './sports'

/**
 * 운동생리학 수업자료 (2026-12-27 지시서). 종목이 아니라 부위별 묶음 하나 = 슬라이드 한 벌.
 * 사실은 OpenStax Anatomy and Physiology 2e 원문과 대조했다(절 번호가 ref). 그 책의 그림 · 문장은 비상업 조건이라 가져오지 않고 그림은 앱이 직접 그린다.
 */
export type Part = 'ra' | 'rv' | 'la' | 'lv' | 'pa' | 'pv' | 'ao' | 'vc' | 'lungs' | 'body' | 'tv' | 'puv' | 'mv' | 'aov'

export type BodyFig =
  /** on = 밝게 보일 곳(없으면 모두), ask = 이름 대신 '?'를 쓸 곳, zoom = 심장만 크게, wall = 심실 벽 두께 표시 */
  | { kind: 'heart'; on: Part[]; ask?: Part; zoom?: boolean; wall?: boolean }
  | { kind: 'vessels'; on: ('artery' | 'vein')[] }
  | { kind: 'names'; on: ('pa' | 'pv' | 'ao' | 'vc')[] }
  | { kind: 'exchange'; on: ('lungs' | 'body')[] }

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
  name: string
  summary: string
  cover: BodyFig
  standards: string[]
  scenes: BodyScene[]
  asks: BodyAsk[]
  sources: GuideSource[]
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

export const BODY_DECKS: BodyDeck[] = [CIRCULATION]
export const bodyDeckOf = (id: string) => BODY_DECKS.find((d) => d.id === id)
