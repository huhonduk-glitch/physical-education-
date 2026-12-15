/**
 * 수업반 통합 누가기록 타임라인 · 검색. 순수 함수.
 * 학생별 페이지에 일일이 들어가지 않고 한 반의 칭찬 · 지도 · 관찰 · 부장 · 견학 기록을 시간순으로 모아
 * 기간 · 유형 · 학생 · 키워드 · 검색어로 즉시 조회한다.
 * 견학 사유는 건강 정보이므로 maskedDetail로 분리하고 검색어 매칭 대상에서 뺀다.
 */
import type { Absence, ClassRecord, Keyword, Student } from '../db/types'
import { inRange } from './checkBoard'

export type TimelineKind = 'exemplary' | 'unprepared' | 'observation' | 'captain' | 'absence'

export const TIMELINE_KIND_LABEL: Record<TimelineKind, string> = {
  exemplary: '칭찬',
  unprepared: '지도',
  observation: '관찰',
  captain: '부장',
  absence: '견학',
}

export interface TimelineItem {
  id: string
  rawId: string
  source: 'record' | 'absence'
  kind: TimelineKind
  date: string
  period?: number
  studentId: string
  studentNo: string
  studentName: string
  category: string
  note?: string
  /** 견학 사유·상세 (건강 정보 — 화면에서 가림) */
  maskedDetail?: string
  keywordIds: string[]
  keywordLabels: string[]
  /** 세특 근거(studentEvidence)로 쓰여 중요(★) 표시가 가능한 기록인지 */
  canStar: boolean
  sortKey: number
}

export interface TimelineFilter {
  range?: [string, string]
  kind?: TimelineKind | 'all'
  studentId?: string
  keywordId?: string
  query?: string
}

export function buildTimeline(
  records: readonly ClassRecord[],
  absences: readonly Absence[],
  students: readonly Student[],
  keywords: readonly Keyword[],
  numberOf: (s: Student) => string,
): TimelineItem[] {
  const stuMap = new Map(students.map((s) => [s.id, s]))
  const kwMap = new Map(keywords.map((k) => [k.id, k.label]))
  const out: TimelineItem[] = []

  for (const r of records) {
    const s = stuMap.get(r.studentId)
    if (!s) continue
    const keywordLabels = r.keywordIds.map((kid) => kwMap.get(kid)).filter((x): x is string => !!x)
    const canStar = r.type !== 'unprepared' && (r.keywordIds.length > 0 || !!r.note?.trim() || r.type === 'captain')
    out.push({
      id: r.id,
      rawId: r.id,
      source: 'record',
      kind: r.type,
      date: r.date,
      period: r.period,
      studentId: s.id,
      studentNo: numberOf(s),
      studentName: s.name,
      category: r.category,
      note: r.note,
      keywordIds: r.keywordIds,
      keywordLabels,
      canStar,
      sortKey: r.createdAt,
    })
  }

  for (const a of absences) {
    const s = stuMap.get(a.studentId)
    if (!s) continue
    out.push({
      id: `abs:${a.id}`,
      rawId: a.id,
      source: 'absence',
      kind: 'absence',
      date: a.date,
      period: a.period,
      studentId: s.id,
      studentNo: numberOf(s),
      studentName: s.name,
      category: '견학',
      maskedDetail: a.detail ? `${a.reason} · ${a.detail}` : a.reason,
      keywordIds: [],
      keywordLabels: [],
      canStar: false,
      sortKey: 0,
    })
  }

  return out.sort((x, y) => y.date.localeCompare(x.date) || (y.period ?? 0) - (x.period ?? 0) || y.sortKey - x.sortKey || x.studentNo.localeCompare(y.studentNo, undefined, { numeric: true }))
}

export function filterTimeline(items: readonly TimelineItem[], f: TimelineFilter): TimelineItem[] {
  const tokens = (f.query ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  return items.filter((item) => {
    if (f.range && !inRange(item.date, f.range)) return false
    if (f.kind && f.kind !== 'all' && item.kind !== f.kind) return false
    if (f.studentId && item.studentId !== f.studentId) return false
    if (f.keywordId && !item.keywordIds.includes(f.keywordId)) return false
    if (tokens.length > 0) {
      const hay = [item.date, item.studentNo, item.studentName, TIMELINE_KIND_LABEL[item.kind], item.category, item.note ?? '', ...item.keywordLabels]
        .join(' ')
        .toLowerCase()
      if (!tokens.every((t) => hay.includes(t))) return false
    }
    return true
  })
}
