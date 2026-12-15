import { describe, expect, it } from 'vitest'
import { formatMissingRollCallCopy, formatUnfinishedCopy, rollCallStats, unfinishedStudents } from '../src/lib/checklist'

const students = [
  { id: 's1', no: '1', name: '학생A' },
  { id: 's2', no: '2', name: '학생B' },
  { id: 's3', no: '3', name: '학생C' },
]

describe('수업 체크리스트 · 간편 인원점검 유틸', () => {
  it('미완료 학생 필터링 및 명단 복사 문구', () => {
    const un = unfinishedStudents(students, ['s2'])
    expect(un.map((s) => s.id)).toEqual(['s1', 's3'])
    expect(formatUnfinishedCopy('1학년 2반', '수행평가 제출', un, (s) => s.no)).toBe(
      '[1학년 2반] 수행평가 제출 미완료 (2명): 1 학생A, 3 학생C',
    )
    expect(formatUnfinishedCopy('1학년 2반', '수행평가 제출', [] as typeof students, (s) => s.no)).toBe(
      '[1학년 2반] 수행평가 제출 — 전원 완료',
    )
  })

  it('인원점검 통계 및 미확인 명단 복사 문구', () => {
    const st = rollCallStats(students, ['s1', 's3'])
    expect(st.total).toBe(3)
    expect(st.checkedCount).toBe(2)
    expect(st.missingCount).toBe(1)
    expect(st.missing.map((s) => s.id)).toEqual(['s2'])
    expect(formatMissingRollCallCopy('1학년 2반', '2026-05-15', st.missing, (s) => s.no)).toBe(
      '[1학년 2반] 2026-05-15 인원점검 미확인 (1명): 2 학생B',
    )
    expect(formatMissingRollCallCopy('1학년 2반', '2026-05-15', [] as typeof students, (s) => s.no)).toBe(
      '[1학년 2반] 2026-05-15 인원점검 — 전원 확인 완료',
    )
  })
})
