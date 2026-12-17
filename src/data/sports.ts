import type { CourtId } from '../components/CourtDiagram'
import type { LeagueRules, SportId } from '../lib/league'
import { INVASION } from './sportsInvasion'
import { NET } from './sportsNet'
import { MORE } from './sportsMore'
import { SKILL } from './sportsSkill'
import { SCHOOL } from './sportsSchool'
import { COACHING, PLAYBOOK } from './sportsCoaching'
import { SECTION_ILLUST } from './sportIllustrations'

/**
 * 종목 수업자료 (6-5 ④, 2026-10-27).
 * 모든 내용은 아래 공식 규칙서를 직접 읽고 줄여 쓴 것이다(원문을 옮기지 않음). 줄마다 조항 번호를 단다.
 * 역사는 여러 자료가 같게 말하는 것만 넣었다(날짜가 엇갈리는 것은 넣지 않음).
 * 규칙이 바뀌면 이 파일과 sources의 판(edition)을 같이 고친다.
 */

export interface GuideItem {
  t: string
  /** 규칙서 조항 (예: '제8조', 'Law 11') */
  ref?: string
}
/** 규격 표 한 줄 (예: 둘레 | 750~770 mm | 장비 규정) */
export interface Spec {
  label: string
  value: string
  ref?: string
}
/** 절에 붙는 그림: 직접 그린 경기장 또는 자유 이용 사진(src/data/sportPhotos.ts 열쇠) */
/** big = 그림이 장 전체(제목 + 큰 그림, 문장은 발표자 노트) — 칸이 많은 도식용 */
export type Figure = { kind: 'court'; court: CourtId; caption: string; big?: boolean } | { kind: 'photo'; photo: string; caption: string }

export interface GuideSection {
  title: string
  /** 수업에서 처음 꺼내는 한두 문장 */
  lead?: string
  items: GuideItem[]
  specs?: Spec[]
  figure?: Figure
}
export interface GuideSource {
  label: string
  edition: string
  url: string
}

/** 2022 개정 교육과정의 경쟁 유형으로 묶음 (2026-10-27 교사 결정: 영역 · 네트 · 필드 · 기술형) */
export type SportGroup = 'invasion' | 'net' | 'field' | 'skill'
export const SPORT_GROUPS: { id: SportGroup; name: string; desc: string }[] = [
  { id: 'invasion', name: '영역형', desc: '상대 진영으로 들어가 골 · 득점을 노려요' },
  { id: 'net', name: '네트형', desc: '네트나 정해진 공간 너머로 보내 상대가 받지 못하게 해요' },
  { id: 'field', name: '필드형', desc: '공격과 수비를 번갈아 하며 치고 달려 점수를 내요' },
  { id: 'skill', name: '기술형', desc: '정해진 동작 · 기록 · 표적에 도전해요 (동작형 · 기록형)' },
]

/** SPORTS BRACKET(교사 팀 편성 · 대진표 앱)에서 고를 설정. 이름은 그 앱 화면 글자 그대로 */
export interface BracketGuide {
  /** 대회설정 → 방식 */
  formats: string
  /** 대회설정 → 스코어 방식: 단일 점수 / 3세트제 / 5세트제 */
  scoreMode: '단일 점수' | '3세트제' | '5세트제'
  /** 리그전 승 · 무 · 패 승점 */
  points: { win: number; draw: number; loss: number }
  pointsNote: string
  /** 득점자 기록 켜기/끄기 */
  scorer: boolean
  notes: string[]
}

export interface SportGuide {
  id: SportId
  name: string
  emoji: string
  group: SportGroup
  summary: string
  /** 표지 사진 (sportPhotos 열쇠) */
  cover?: string
  sections: GuideSection[]
  sources: GuideSource[]
  bracket?: BracketGuide
  /** 예전 PE LOG 리그전 기본값 (리그전 메뉴는 2026-10-27 숨김 — 이미 만든 리그전을 보여 줄 때만) */
  league?: LeagueRules
  pointsNote?: string
  scoreSteps?: number[]
  /** 공식 국제 규칙서가 없는 학교 종목: 근거가 보도 · 수업 자료라는 알림 (보조심판 AI 요청문 맨 앞에도 붙는다) */
  unofficial?: string
}

const FIVB: GuideSource = {
  label: 'FIVB 공식 배구 규칙 (Official Volleyball Rules)',
  edition: '2025-2028',
  url: 'https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf',
}
const BWF: GuideSource = {
  label: 'BWF 배드민턴 경기 규칙 (Laws of Badminton, BWF Statutes 4.1)',
  edition: '2025-04-26 시행 v5.0 (2027-01-04 시행 v2.0 참고)',
  url: 'https://corporate.bwfbadminton.com/statutes/',
}
const OLY = (sport: string, path: string): GuideSource => ({ label: `올림픽 공식 누리집 — ${sport}`, edition: '역사 참고', url: `https://www.olympics.com/en/sports/${path}/` })

const RULES: SportGuide[] = [
  ...INVASION,
  {
    id: 'volleyball',
    group: 'net',
    cover: 'ai-vb-overview',
    bracket: {
      formats: '📊 리그전 또는 🏅 조별+토너먼트',
      scoreMode: '3세트제',
      points: { win: 3, draw: 0, loss: 0 },
      pointsNote: '많이 쓰는 방식. 공식 경기는 5세트제(3세트 먼저, 6.3)',
      scorer: false,
      notes: ['세트 점수는 25점 · 2점 차, 마지막 세트 15점(6.2 · 6.3). 수업 시간이 짧으면 15점 세트로 미리 정해 두세요.', '세트마다 점수를 넣으면 이긴 세트 수가 경기 결과가 돼요.'],
    },
    name: '배구',
    emoji: '🏐',
    summary: '6명씩, 랠리마다 1점, 25점 세트, 3번 안에 넘기기',
    sections: [
      {
        title: '역사',
        items: [
          { t: '1895년 미국 매사추세츠주 홀리오크 YMCA의 체육 지도자 윌리엄 G. 모건이 농구보다 덜 거친 실내 운동으로 만들었다. 처음 이름은 민토네트(Mintonette).' },
          { t: '1964년 도쿄 올림픽부터 정식 종목이다.' },
        ],
      },
      {
        title: '경기장 · 인원',
        items: [
          { t: '코트는 18 m × 9 m.', ref: '1.1' },
          { t: '네트 높이: 남자 2.43 m, 여자 2.24 m.', ref: '2.1' },
          { t: '경기 중에는 언제나 한 팀 6명.', ref: '7.3.1' },
        ],
      },
      {
        title: '점수 · 세트',
        items: [
          { t: '랠리 포인트: 랠리를 이긴 팀이 1점. 서브한 팀이 이기면 계속 서브, 받은 팀이 이기면 1점을 얻고 서브권도 가져간다.', ref: '6.1' },
          { t: '세트는 25점을 먼저 내고 2점 앞서야 이긴다. 24-24면 2점 차가 날 때까지(26-24, 27-25…).', ref: '6.2' },
          { t: '3세트를 먼저 이기면 경기 승리. 2-2면 5세트는 15점(2점 차).', ref: '6.3' },
        ],
      },
      {
        title: '경기 방법 · 반칙',
        items: [
          { t: '블로킹을 빼고 팀은 3번 안에 공을 넘겨야 한다(4번이면 반칙).', ref: '9.1 · 9.3.1' },
          { t: '한 선수가 공을 연달아 두 번 칠 수 없다(블로킹 다음은 예외).', ref: '9.1.1' },
          { t: '공을 잡거나 던지면 반칙(캐치). 공은 몸 어디에 닿아도 된다.', ref: '9.2.1 · 9.2.2 · 9.3.3' },
          { t: '서브권을 새로 얻은 팀은 시계 방향으로 한 자리씩 돌고 서브한다(앞 오른쪽 선수가 뒤 오른쪽으로 가서 서브).', ref: '7.6.2 · 12.2.2.2' },
          { t: '서브는 주심의 휘슬 뒤 8초 안에.', ref: '12.4.4' },
          { t: '세트마다 작전시간 2번(30초), 선수 교체 6번까지.', ref: '15.1 · 15.4' },
        ],
      },
      {
        title: '심판 신호 (도표 11)',
        items: [
          { t: '서브 허락: 서브할 방향으로 손을 움직임 / 서브할 팀: 그쪽으로 팔을 뻗음.', ref: '도표 11-1 · 2' },
          { t: '작전시간: 한 손바닥을 다른 손 손가락 위에 대 T자 / 교체: 두 팔뚝을 서로 돌림.', ref: '도표 11-4 · 5' },
          { t: '세트(경기) 끝: 손을 편 채 가슴 앞에서 팔뚝을 엇갈림.', ref: '도표 11-9' },
          { t: '서브 지연: 손가락 8개를 폄 / 자리 · 순서 반칙: 집게손가락으로 원을 그림.', ref: '도표 11-11 · 13' },
          { t: '포 히트: 손가락 4개 / 더블 컨택트: 손가락 2개 / 공격 반칙: 손을 편 채 팔뚝을 아래로.', ref: '도표 11-17 · 18 · 21' },
          { t: '공 인: 팔과 손가락으로 바닥을 가리킴 / 동시 반칙 · 다시 하기: 두 엄지를 세움.', ref: '도표 11-14 · 23' },
        ],
      },
    ],
    sources: [FIVB, OLY('배구', 'volleyball')],
    league: { kind: 'sets', allowDraw: false, points: { win: 3, draw: 0, loss: 0, forfeit: 0, winDecider: 2, lossDecider: 1 }, setRule: { target: 25, decider: 15, winBy: 2, setsToWin: 2 } },
    pointsNote: '많이 쓰는 방식(승 3 · 마지막 세트까지 가서 이기면 2 · 지면 1). 규칙서에는 승점이 없어 교사가 바꿀 수 있어요. 수업 기본은 3판 2선승(공식은 5판 3선승)',
    scoreSteps: [1],
  },
  {
    id: 'badminton',
    group: 'net',
    cover: 'ai-bd-overview',
    bracket: {
      formats: '🏆 토너먼트 또는 📊 리그전',
      scoreMode: '3세트제',
      points: { win: 2, draw: 0, loss: 1 },
      pointsNote: '많이 쓰는 방식. 경기는 3게임 2선승(7.1)',
      scorer: false,
      notes: ['게임은 21점, 20-20이면 2점 차, 29-29면 30점(7.2~7.5). 수업에서는 1게임 21점이나 15점으로 줄여도 돼요(7.1 "정해 두지 않으면").', '단식 · 복식을 섞으면 종목을 나눠 대회를 따로 만드세요.'],
    },
    name: '배드민턴',
    emoji: '🏸',
    summary: '단식(1 대 1) · 복식(2 대 2), 21점 3게임 2선승, 랠리마다 1점',
    sections: [
      {
        title: '한눈에 보기',
        lead: '네트 너머로 셔틀콕을 쳐서, 상대 코트 바닥에 떨어뜨리면 1점을 얻는 경기예요.',
        items: [
          { t: '단식은 1 대 1, 복식은 2 대 2로 해요. 남녀가 한 명씩 짝을 이루면 혼합 복식이에요.', ref: '정의' },
          { t: '올림픽 종목은 남자 단식 · 여자 단식 · 남자 복식 · 여자 복식 · 혼합 복식 다섯 가지예요.' },
          { t: '셔틀콕은 바닥에 떨어지기 전에 한 번에 넘겨야 해요. 같은 편이 두 번 이어서 칠 수 없어요.', ref: '13.3.7 · 13.3.8' },
          { t: '랠리를 이긴 쪽이 1점을 얻어요. 21점을 먼저 내는 쪽이 게임을 이기고, 3게임 중 2게임을 먼저 이기면 승리예요.', ref: '7.1 ~ 7.3' },
          { t: '단식과 복식은 쓰는 코트 넓이와 서브 넣는 곳이 달라요. 아래에서 그림으로 비교해요.', ref: '도표 A' },
        ],
      },
      {
        title: '역사',
        items: [
          { t: '이름은 영국 글로스터셔의 배드민턴 하우스(보퍼트 공작의 집)에서 이 놀이를 한 데서 왔다는 설명이 널리 알려져 있어요.' },
          { t: '1992년 바르셀로나 올림픽부터 정식 종목이에요. 혼합 복식은 1996년 애틀랜타 올림픽부터 열렸어요.' },
        ],
      },
      {
        title: '경기장 — 선 이름',
        lead: '한 코트에 단식 선과 복식 선이 함께 그려져 있어요. 선 이름부터 익혀요.',
        specs: [
          { label: '코트 길이', value: '13.40 m', ref: '도표 A' },
          { label: '코트 너비', value: '복식 6.10 m · 단식 5.18 m', ref: '도표 A' },
          { label: '짧은 서비스 라인', value: '네트에서 1.98 m', ref: '도표 A' },
          { label: '복식 롱 서비스 라인', value: '끝줄에서 0.76 m 안쪽', ref: '도표 A' },
          { label: '네트 높이', value: '가운데 1.524 m · 복식 옆줄 위 1.55 m', ref: '1.10' },
          { label: '선 너비', value: '40 mm', ref: '1.1' },
        ],
        items: [
          { t: '바깥 세로선이 복식 옆줄, 그 안쪽 0.46 m 세로선이 단식 옆줄이에요.', ref: '도표 A' },
          { t: '맨 끝 가로선(끝줄)은 단식 롱 서비스 라인도 돼요. 그 안쪽 0.76 m 가로선이 복식 롱 서비스 라인이에요.', ref: '도표 A' },
          { t: '네트에서 1.98 m 떨어진 가로선이 짧은 서비스 라인, 그 뒤를 반으로 나누는 선이 센터 라인이에요.', ref: '도표 A' },
          { t: '선은 그 구역에 들어가요. 셔틀이 선에 걸쳐 떨어지면 안(인)이에요.', ref: '1.3 · 13.3.1' },
          { t: '기둥은 단식을 할 때도 복식 옆줄 위에 세워요(높이 1.55 m).', ref: '1.4 · 1.5' },
        ],
        figure: { kind: 'court', court: 'badminton', caption: '배드민턴 코트 — BWF 규칙 도표 A의 치수로 그림', big: true },
      },
      {
        title: '단식 코트와 복식 코트',
        lead: '랠리 중에 셔틀이 떨어져도 되는 곳(인)이 단식과 복식에서 달라요.',
        items: [
          { t: '단식: 단식 옆줄(안쪽 세로선)과 끝줄 안이 인이에요. 길고 좁은 코트예요.', ref: '도표 A' },
          { t: '복식: 복식 옆줄(바깥 세로선)과 끝줄 안이 인이에요. 양옆 0.46 m가 더 넓어요.', ref: '도표 A' },
          { t: '복식 롱 서비스 라인은 서브에만 써요. 서브가 끝나면 복식도 끝줄까지 모두 인이에요.', ref: '9.1.3 · 도표 A' },
          { t: '서브가 돌아온 뒤에는 단식 · 복식 모두 코트 어디에서든 칠 수 있어요. 복식은 두 사람 중 누가 쳐도 돼요.', ref: '10.2 · 11.2' },
        ],
        figure: { kind: 'court', court: 'badmintonPlay', caption: '초록 = 인. 단식은 양옆 회색 줄이 아웃', big: true },
      },
      {
        title: '용구 — 셔틀콕 · 라켓',
        lead: '깃털 셔틀콕은 깃털 16개를 코르크에 꽂아 만들어요.',
        specs: [
          { label: '깃털', value: '16개 · 길이 62~70 mm', ref: '2.2.1 · 2.2.2' },
          { label: '깃털 끝 원', value: '지름 58~68 mm', ref: '2.2.3' },
          { label: '코르크(밑동)', value: '지름 25~28 mm, 아래가 둥글게', ref: '2.2.5' },
          { label: '셔틀콕 무게', value: '4.74~5.50 g', ref: '2.2.6' },
          { label: '라켓', value: '길이 680 mm · 너비 230 mm 이하', ref: '4' },
        ],
        items: [
          { t: '수업에서는 잘 안 망가지는 플라스틱(합성) 셔틀콕을 많이 써요. 규칙도 깃털 대신 합성 재료를 쓸 수 있게 해요.', ref: '2.3' },
          { t: '라켓은 손잡이(핸들) · 샤프트 · 헤드 · 줄을 맨 면(스트링)으로 나뉘어요. 셔틀은 줄 맨 면으로 쳐요.', ref: '4.1' },
        ],
      },
      {
        title: '점수 · 게임',
        lead: '랠리마다 이긴 쪽이 1점을 얻어요(서브권이 없어도 점수가 나요).',
        items: [
          { t: '21점을 먼저 내면 게임을 이겨요. 따로 정하지 않으면 3게임 중 2게임을 먼저 이기면 승리예요.', ref: '7.1 · 7.2' },
          { t: '20-20이 되면 2점 먼저 앞서는 쪽이 이겨요. 29-29가 되면 30점째를 낸 쪽이 이겨요.', ref: '7.4 · 7.5' },
          { t: '게임을 이긴 쪽이 다음 게임에 먼저 서브해요.', ref: '7.6' },
          { t: '코트는 1게임 · 2게임이 끝날 때, 3게임에서 한쪽이 11점이 될 때 바꿔요.', ref: '8.1' },
          { t: '앞선 점수가 11점이 되면 60초, 게임 사이에는 120초까지 쉴 수 있어요.', ref: '16.2' },
          { t: '바뀔 예정: 2027년 1월 4일부터 국제 규칙은 15점 게임으로 바뀌어요(14-14면 2점 차, 20-20이면 21점째).', ref: '2027 규칙 7.2 ~ 7.5' },
        ],
      },
      {
        title: '서브 규칙 — 단식 · 복식 공통',
        lead: '서브는 아래에서 위로, 대각선 서비스 코트로 넣어요. 서버가 아래를 어기면 서비스 폴트예요.',
        items: [
          { t: '서버와 리시버는 대각선으로 마주 보는 서비스 코트 안에 서고, 선을 밟지 않아요.', ref: '9.1.3' },
          { t: '서브가 끝날 때까지 두 발의 일부는 바닥에 붙인 채 움직이지 않아요.', ref: '9.1.4' },
          { t: '셔틀을 돌리지 않고 놓고, 라켓은 셔틀 밑동(코르크)을 먼저 쳐요.', ref: '9.1.5' },
          { t: '라켓에 맞는 순간 셔틀 전체가 바닥에서 1.15 m보다 아래에 있어야 해요.', ref: '9.1.6' },
          { t: '서브 동작을 시작하면 라켓은 멈추지 않고 앞으로 나가요(두 번 끊어 치기 안 됨). 헛치면 폴트예요.', ref: '9.1.7 · 9.1.8' },
          { t: '리시버가 준비되기 전에 서브하면 렛(다시)이에요. 리시버가 받으려고 하면 준비된 것으로 봐요.', ref: '9.5 · 14.2.1' },
        ],
      },
      {
        title: '단식 · 복식 서비스 코트',
        lead: '서브가 떨어져야 하는 곳은 단식은 길고 좁게, 복식은 넓고 짧게예요.',
        items: [
          { t: '단식 서비스 코트: 짧은 서비스 라인 ~ 끝줄, 단식 옆줄 ~ 센터 라인.', ref: '도표 A' },
          { t: '복식 서비스 코트: 짧은 서비스 라인 ~ 복식 롱 서비스 라인, 복식 옆줄 ~ 센터 라인.', ref: '도표 A' },
          { t: '짧은 서비스 라인 앞에 떨어지면 폴트예요. 단식 서브가 복식 롱 서비스 라인 뒤에 떨어지면 인, 복식 서브가 거기 떨어지면 아웃이에요.', ref: '도표 A · 13.3.1' },
          { t: '서브할 곳은 서브하는 쪽 점수가 0이나 짝수면 오른쪽, 홀수면 왼쪽 서비스 코트예요.', ref: '10.1 · 11.1' },
        ],
        figure: { kind: 'court', court: 'badmintonServe', caption: '파랑 = 서브하는 곳, 노랑 = 서브가 떨어져야 하는 곳 (점수가 짝수일 때)', big: true },
      },
      {
        title: '단식 서브 순서',
        lead: '단식은 서버 점수만 보면 서브 자리가 정해져요.',
        items: [
          { t: '서버 점수가 0이나 짝수면 오른쪽, 홀수면 왼쪽 서비스 코트에서 서브하고 받아요.', ref: '10.1' },
          { t: '서버가 랠리를 이기면 1점을 얻고, 다른 쪽 서비스 코트로 옮겨 다시 서브해요.', ref: '10.3.1' },
          { t: '리시버가 랠리를 이기면 1점을 얻고, 리시버가 새 서버가 돼요. 자기 점수에 맞는 쪽에서 서브해요.', ref: '10.3.2' },
          { t: '예: 서버 5점이면 왼쪽, 8점이면 오른쪽에서 서브해요.' },
        ],
        figure: { kind: 'court', court: 'badmintonSinglesOrder', caption: '단식 서브 순서 예 — A가 처음 서브', big: true },
      },
      {
        title: '복식 서브 순서',
        lead: '복식은 서브하는 팀 점수로 자리를 정하고, 서브권은 네 사람이 차례로 돌아가요.',
        items: [
          { t: '서브하는 팀 점수가 0이나 짝수면 오른쪽, 홀수면 왼쪽 서비스 코트에 선 사람이 서브해요. 대각선에 선 사람만 받아요.', ref: '11.1' },
          { t: '서브하는 팀이 이기면 1점, 서버만 옆 서비스 코트로 옮겨 다시 서브해요(짝은 그대로).', ref: '11.3.1' },
          { t: '받는 팀이 이기면 1점, 서브권만 넘어가요. 선수들은 서브하다 점수를 낼 때가 아니면 서비스 코트를 바꾸지 않아요.', ref: '11.1.5 · 11.3.2' },
          { t: '서브 차례: 처음 서버 → 처음 리시버의 짝 → 처음 서버의 짝 → 처음 리시버 → 처음 서버 ….', ref: '11.4' },
          { t: '순서나 자리를 잘못 잡은 것을 알게 되면 바로잡고, 그때까지 점수는 그대로 둬요.', ref: '12' },
        ],
        figure: { kind: 'court', court: 'badmintonDoublesOrder', caption: '복식 서브 순서 예 — A1이 처음 서브, B1이 처음 받음', big: true },
      },
      {
        title: '폴트 · 렛',
        lead: '폴트가 나면 상대가 1점, 렛이면 그 랠리를 다시 해요.',
        items: [
          { t: '셔틀이 코트 밖에 떨어짐 · 네트를 못 넘김 · 네트 밑으로 지나감 · 천장이나 벽 · 몸이나 옷에 닿음.', ref: '13.3' },
          { t: '같은 선수가 연달아 두 번 침 · 복식에서 짝과 이어서 침 · 라켓에 얹었다가 던지듯 침.', ref: '13.3.6 ~ 13.3.8' },
          { t: '경기 중 라켓 · 몸 · 옷이 네트나 기둥에 닿음. 네트 위로 상대 코트에 넘어감(친 뒤 라켓이 따라 넘어가는 것은 괜찮음).', ref: '13.4.1 · 13.4.2' },
          { t: '네트 밑으로 상대 코트에 들어가 방해하거나, 소리 · 몸짓으로 상대를 흐트러뜨림.', ref: '13.4.3 ~ 13.4.5' },
          { t: '렛: 리시버가 준비 안 됨 · 서버와 리시버가 함께 폴트 · 셔틀이 네트 위에 걸림 · 뜻하지 않은 일. 마지막 서버가 다시 서브해요.', ref: '14' },
        ],
      },
    ],
    sources: [BWF, OLY('배드민턴', 'badminton')],
    league: { kind: 'sets', allowDraw: false, points: { win: 2, draw: 0, loss: 1, forfeit: 0 }, setRule: { target: 21, decider: 21, winBy: 2, cap: 30, setsToWin: 2 } },
    pointsNote: '많이 쓰는 방식(승 2 · 패 1). 규칙서에는 승점이 없어 교사가 바꿀 수 있어요',
    scoreSteps: [1],
  },
  ...NET,
  ...MORE,
  ...SKILL,
  ...SCHOOL,
]

/** 자료를 준비 중인 종목 (2026-10-27 교사 요청 목록). 공식 규칙서 · 자료를 확인하는 대로 SPORTS로 옮긴다 */
export const UPCOMING: { id: string; name: string; emoji: string; group: SportGroup; note?: string }[] = [
]

/** 규칙서 요약 뒤에 수업 지도 내용(포지션 · 기술 · 전술 · 안전 · 생각해 봅시다)을 이어 붙인다 (2026-10-31) */
function withCoaching(g: SportGuide): SportGuide {
  const c = COACHING[g.id]
  const ill = SECTION_ILLUST[g.id] ?? {}
  // 그림이 없는 절에만 자유 이용 삽화를 붙인다 (sportIllustrations.ts)
  const sections = [...g.sections, ...(c ?? [])].map((s) => (!s.figure && ill[s.title] ? { ...s, figure: ill[s.title] } : s))
  return { ...g, sections, sources: c ? [...g.sources, PLAYBOOK] : g.sources }
}
export const SPORTS: SportGuide[] = RULES.map(withCoaching)

export const sportOf = (id: string): SportGuide | undefined => SPORTS.find((s) => s.id === id)
