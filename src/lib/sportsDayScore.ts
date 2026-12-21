/**
 * 체육대회 반 대항 점수 (2026-12-22 교사 'schoolpe 참고해 업그레이드' — 반별 순위 · 종목별 순위 점수 구성만 참고).
 * 반 이름 · 종목 이름 · 등수만 다룬다(학생 정보 없음). 등수별 점수는 학교 계획마다 달라 교사가 정한다.
 */
export interface DayEvent {
  id: string
  name: string
  /** 1위부터 받는 점수 (모자라면 0) */
  points: number[]
  /** 등수대로 반 이름 (1위가 맨 앞). 같은 등수는 없음 — 공동 순위는 같은 점수를 직접 넣어 쓴다 */
  places: string[]
}

export interface DayBoard {
  teams: string[]
  events: DayEvent[]
}

export interface DayRow {
  team: string
  total: number
  /** 등수별 횟수 (0 = 1위 횟수) — 동점이면 1위가 많은 반이 앞 */
  medals: number[]
  rank: number
}

export const EMPTY_BOARD: DayBoard = { teams: [], events: [] }

/** '100, 70, 40, 20' → [100, 70, 40, 20] (숫자가 아닌 칸은 버림) */
export function readPoints(text: string): number[] {
  return text
    .split(/[\s,·/]+/)
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && v >= 0)
}

/** '1학년 1~8반' 같은 묶음이나 줄 · 쉼표로 나눈 반 이름. 겹치는 이름은 한 번만 */
export function readTeams(text: string): string[] {
  const out: string[] = []
  for (const part of text.split(/[\n,]+/).map((v) => v.trim()).filter(Boolean)) {
    const m = part.match(/^(.*?)(\d+)\s*[~-]\s*(\d+)\s*(반|팀|조)?$/)
    if (m && Number(m[3]) >= Number(m[2]) && Number(m[3]) - Number(m[2]) < 30) {
      for (let k = Number(m[2]); k <= Number(m[3]); k++) out.push(`${m[1]}${k}${m[4] ?? ''}`.trim())
    } else out.push(part)
  }
  return [...new Set(out)]
}

/** 반마다 합계 · 등수 횟수 · 순위 (합계 → 1위 횟수 → 2위 횟수 … 모두 같으면 같은 순위) */
export function dayStandings(b: DayBoard): DayRow[] {
  const depth = Math.max(0, ...b.events.map((e) => e.places.length))
  const rows = b.teams.map((team) => {
    const medals = Array.from({ length: depth }, () => 0)
    let total = 0
    for (const e of b.events) {
      const k = e.places.indexOf(team)
      if (k < 0) continue
      medals[k]++
      total += e.points[k] ?? 0
    }
    return { team, total, medals, rank: 0 }
  })
  const cmp = (a: DayRow, c: DayRow) => {
    if (c.total !== a.total) return c.total - a.total
    for (let k = 0; k < depth; k++) if (c.medals[k] !== a.medals[k]) return c.medals[k] - a.medals[k]
    return 0
  }
  rows.sort(cmp)
  rows.forEach((r, i) => (r.rank = i > 0 && cmp(rows[i - 1], r) === 0 ? rows[i - 1].rank : i + 1))
  return rows
}

/** 등수 넣기: 누른 반을 다음 등수로, 이미 있으면 빼고 뒤 등수를 당김 */
export function togglePlace(e: DayEvent, team: string): DayEvent {
  return { ...e, places: e.places.includes(team) ? e.places.filter((t) => t !== team) : [...e.places, team] }
}

/** 반 이름을 바꾸거나 지우면 종목 등수에서도 바꿈 · 뺌 */
export function setTeams(b: DayBoard, teams: string[]): DayBoard {
  return { teams, events: b.events.map((e) => ({ ...e, places: e.places.filter((t) => teams.includes(t)) })) }
}
