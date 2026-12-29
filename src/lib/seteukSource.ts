/** 세특에 반영할 근거 종류 (2026-12-29 교사 요청 '요소별로 내가 골라서'). 끈 종류는 초안 · AI 요청에서 빠지고 기록은 그대로 남는다 */
export const SETEUK_SOURCES = [
  { id: 'praise', label: '칭찬' },
  { id: 'observation', label: '관찰 메모' },
  { id: 'keyword', label: '세특 키워드' },
  { id: 'captain', label: '체육부장' },
  { id: 'role', label: '수업 역할' },
  { id: 'assess', label: '수행평가 결과' },
  { id: 'standard', label: '성취기준' },
  { id: 'inquiry', label: '탐구활동' },
  { id: 'student', label: '자기평가 · 보고서' },
] as const
export type SeteukSource = (typeof SETEUK_SOURCES)[number]['id']
