/**
 * 수업 체크리스트 · 간편 인원점검(원터치 점호) 순수 함수 모음.
 * ClassGroup.checklists에 JSON으로 저장해 DB 마이그레이션 없이 백업/동기화에 자동 포함된다.
 */
import type { Student } from '../db/types'

export interface ClassChecklist {
  id: string
  /** 예: 수행평가 보고서 제출 · 교구 반납 · 체육활동 동의서 */
  title: string
  /** 마감일 YYYY-MM-DD (선택) */
  dueDate?: string
  /** 완료한 학생 ID 목록 */
  doneIds: string[]
  createdAt: number
}

export const CHECKLIST_PRESETS = [
  '수행평가 제출',
  '체육활동 동의서',
  '교구 · 유니폼 반납',
  'PAPS 측정 완료',
] as const

export function unfinishedStudents<T extends Pick<Student, 'id'>>(students: readonly T[], doneIds: readonly string[]): T[] {
  const done = new Set(doneIds)
  return students.filter((s) => !done.has(s.id))
}

export function formatUnfinishedCopy<T extends Pick<Student, 'id' | 'name'>>(
  groupName: string,
  title: string,
  unfinished: readonly T[],
  numberOf: (s: T) => string,
): string {
  if (!unfinished.length) return `[${groupName}] ${title} — 전원 완료`
  const list = unfinished.map((s) => `${numberOf(s)} ${s.name}`).join(', ')
  return `[${groupName}] ${title} 미완료 (${unfinished.length}명): ${list}`
}

export function rollCallStats<T extends Pick<Student, 'id'>>(students: readonly T[], checkedIds: readonly string[]) {
  const checked = new Set(checkedIds)
  const missing = students.filter((s) => !checked.has(s.id))
  const total = students.length
  const checkedCount = total - missing.length
  return {
    total,
    checkedCount,
    missingCount: missing.length,
    missing,
  }
}

export function formatMissingRollCallCopy<T extends Pick<Student, 'id' | 'name'>>(
  groupName: string,
  date: string,
  missing: readonly T[],
  numberOf: (s: T) => string,
): string {
  if (!missing.length) return `[${groupName}] ${date} 인원점검 — 전원 확인 완료`
  const list = missing.map((s) => `${numberOf(s)} ${s.name}`).join(', ')
  return `[${groupName}] ${date} 인원점검 미확인 (${missing.length}명): ${list}`
}
