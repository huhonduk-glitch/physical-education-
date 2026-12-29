import type { FlowId } from './peFlows'

/**
 * 행정 서식 모음 주소 (2026-12-28 교사 요청 「각종 서식을 한곳에서 다 받을 수 있게」).
 * 주소만 여기에 넣으면 버튼이 나온다. 비어 있으면 버튼을 숨긴다(빈 곳으로 가지 않게).
 * all = 전체 모음 폴더, 나머지 = 업무별 하위 폴더(없으면 all로)
 */
export const FORM_LINKS: Partial<Record<FlowId | 'all', string>> = {
  all: 'https://drive.google.com/drive/folders/1xca2vBTjLQGWyAchqDFc5ILSPslo0eJ7',
  team: '',
  club: 'https://drive.google.com/drive/folders/1gHFHZUO8IUbdcHFQ-ZnTsiBUVl9oHmD7',
  committee: '',
  sportsday: 'https://drive.google.com/drive/folders/138t6uLj4AeZCyl9pbrqadQ3aVL05xyzd',
  paps: 'https://drive.google.com/drive/folders/1aIjDTRxkTdg2Y9v05ri-SB4h4tb_PGy7',
  clinic: 'https://drive.google.com/drive/folders/1aIjDTRxkTdg2Y9v05ri-SB4h4tb_PGy7',
}
export const formsUrl = (id?: FlowId, links = FORM_LINKS): string => (id && links[id]) || links.all || ''
