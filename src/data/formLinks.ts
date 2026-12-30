import type { FlowId } from './peFlows'

/**
 * 행정 서식 모음 주소 (2026-12-28 교사 요청 「각종 서식을 한곳에서 다 받을 수 있게」).
 * 주소만 여기에 넣으면 버튼이 나온다. 비어 있으면 버튼을 숨긴다(빈 곳으로 가지 않게).
 * all = 전체 모음 폴더, 나머지 = 업무별 하위 폴더(없으면 all로)
 */
export const FORM_LINKS: Partial<Record<FlowId | 'all', string>> = {
  all: 'https://drive.google.com/drive/folders/1xca2vBTjLQGWyAchqDFc5ILSPslo0eJ7',
  team: 'https://drive.google.com/drive/folders/1EaFJQyG5DogYaf3LK8kU5Ya_6JGH4C2c',
  club: 'https://drive.google.com/drive/folders/1gHFHZUO8IUbdcHFQ-ZnTsiBUVl9oHmD7',
  committee: 'https://drive.google.com/drive/folders/1bylqZpoqPKsKfS-pP1SeGGvGLN2dx6MW',
  sportsday: 'https://drive.google.com/drive/folders/138t6uLj4AeZCyl9pbrqadQ3aVL05xyzd',
  paps: 'https://drive.google.com/drive/folders/1aIjDTRxkTdg2Y9v05ri-SB4h4tb_PGy7',
  clinic: 'https://drive.google.com/drive/folders/1aIjDTRxkTdg2Y9v05ri-SB4h4tb_PGy7',
}

/** [업무 → 체육 업무 서식] 화면의 줄. 개수는 서식이 계속 늘어 적지 않는다 */
export const FORM_FOLDERS: { title: string; desc: string; url: string }[] = [
  { title: '학교운동부', desc: '연간 운영 계획 · 훈련일지 · 대회 참가 · 전지훈련 · 서약서 · 입단 신청서', url: FORM_LINKS.team! },
  { title: '학교체육소위원회', desc: '운영 규정 · 위촉장 · 회의 소집 · 심의 안건 · 회의록 · 서면결의서', url: FORM_LINKS.committee! },
  { title: '학교스포츠클럽', desc: '연간 계획 · 부원 모집 · 참가 동의서 · 출석부 · 교내 리그 · 결과 보고서', url: FORM_LINKS.club! },
  { title: '체육대회', desc: '운영 계획서 · 소음 양해 공문 · 모시는 글 · 사회자 대본 · 진행표 · 점수표 · 안전교육', url: FORM_LINKS.sportsday! },
  { title: 'PAPS · 건강체력교실', desc: '운영 계획 · 가정통신문 · 측정 기록지 · 결과 통지서 · 활동일지 · 결과 보고서', url: FORM_LINKS.paps! },
  { title: '시설 · 안전', desc: '이용 수칙 · 사용 신청서 · 안전 점검표 · 비상 연락망 · 안전 연간계획 · 수리 요청서', url: 'https://drive.google.com/drive/folders/1xjSkU4BSu6wTrlJUSj2Jec-ssG6sL4IG' },
  { title: '예산 · 교구', desc: '예산 요구서 · 견적 비교표 · 검수 확인서 · 교구 대장 · 폐기 신청서 · 정산서', url: 'https://drive.google.com/drive/folders/1W0C829hajiakQR_DvQkMo2XpM3SRxeHl' },
  { title: '체육과 운영', desc: '연간 업무 계획표 · 교과협의회 회의록 · 업무 인수인계서 · 수업 건강 조사서 · 견학 확인서', url: 'https://drive.google.com/drive/folders/1GcxCBwc6lIiBnlrq_gmHlrA7ISUSvsmE' },
]
export const formsUrl = (id?: FlowId, links = FORM_LINKS): string => (id && links[id]) || links.all || ''
