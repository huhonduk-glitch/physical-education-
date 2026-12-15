import { describe, expect, it } from 'vitest'
import type { Absence, ClassRecord, Keyword, Student } from '../src/db/types'
import { buildTimeline, filterTimeline } from '../src/lib/timeline'

const stu = (id: string, number: number, name: string): Student => ({
  id,
  schoolYear: 2026,
  grade: 1,
  classNo: 1,
  classCode: '01',
  number,
  name,
  gender: 'F',
  studentCode: `101${String(number).padStart(2, '0')}`,
  status: '재학',
  memo: '',
})

const students: Student[] = [stu('s1', 1, '학생A'), stu('s2', 2, '학생B')]
const keywords: Keyword[] = [
  { id: 'k1', label: '리더십', category: '리더십', isActive: true, sortOrder: 0 },
  { id: 'k2', label: '배려', category: '배려', isActive: true, sortOrder: 1 },
]

const records: ClassRecord[] = [
  { id: 'r1', schoolYear: 2026, studentId: 's1', date: '2026-09-10', period: 2, type: 'observation', category: '관찰', note: '배구 토스 자세가 안정적임', keywordIds: ['k1'], groupId: 'g1', createdAt: 100, updatedAt: 100 },
  { id: 'r2', schoolYear: 2026, studentId: 's2', date: '2026-09-12', period: 4, type: 'unprepared', category: '체육복', keywordIds: [], groupId: 'g1', createdAt: 200, updatedAt: 200 },
  { id: 'r3', schoolYear: 2026, studentId: 's1', date: '2026-09-12', period: 4, type: 'exemplary', category: '정리정돈', keywordIds: ['k2'], groupId: 'g1', createdAt: 300, updatedAt: 300 },
]

const absences: Absence[] = [
  { id: 'a1', schoolYear: 2026, studentId: 's2', date: '2026-09-11', period: 3, reason: '생리', detail: '복통', altTaskDone: false, groupId: 'g1' },
]

describe('수업반 통합 누가기록 타임라인 · 검색', () => {
  it('기록과 견학을 최신 날짜 · 최신 생성순으로 통합 정렬한다', () => {
    const items = buildTimeline(records, absences, students, keywords, (s) => String(s.number))
    expect(items.map((x) => x.id)).toEqual(['r3', 'r2', 'abs:a1', 'r1'])
    expect(items[0].canStar).toBe(true)
    expect(items[1].canStar).toBe(false)
    expect(items[2].maskedDetail).toBe('생리 · 복통')
  })

  it('유형 · 학생 · 키워드 · 검색어(AND) · 기간으로 걸러낸다', () => {
    const items = buildTimeline(records, absences, students, keywords, (s) => String(s.number))
    expect(filterTimeline(items, { kind: 'observation' }).map((x) => x.id)).toEqual(['r1'])
    expect(filterTimeline(items, { studentId: 's1' }).map((x) => x.id)).toEqual(['r3', 'r1'])
    expect(filterTimeline(items, { keywordId: 'k2' }).map((x) => x.id)).toEqual(['r3'])
    expect(filterTimeline(items, { query: '학생A 배구' }).map((x) => x.id)).toEqual(['r1'])
    expect(filterTimeline(items, { query: '리더십' }).map((x) => x.id)).toEqual(['r1'])
    expect(filterTimeline(items, { range: ['2026-09-11', '2026-09-12'] }).map((x) => x.id)).toEqual(['r3', 'r2', 'abs:a1'])
  })

  it('건강 정보(견학 사유)는 검색어에 노출되지 않는다', () => {
    const items = buildTimeline(records, absences, students, keywords, (s) => String(s.number))
    expect(filterTimeline(items, { query: '복통' })).toEqual([])
    expect(filterTimeline(items, { query: '생리' })).toEqual([])
    expect(filterTimeline(items, { query: '견학' }).map((x) => x.id)).toEqual(['abs:a1'])
  })
})
