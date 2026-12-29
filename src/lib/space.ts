/**
 * 학교 공유 공간 (CLAUDE.md 0-4 예외 · 6-13, 2026-11-05 교사 결정): 같은 학교 체육 선생님끼리 교구 대여 장부 · 체육관 예약.
 * 교사 Cloudflare 계정의 Worker(relay/space) + D1. 공유 코드 + 비밀번호를 아는 사람만.
 * 올리는 것: 교구 이름 · 수량 · 선생님 이름 · 날짜 · 교시 · 장소 · 짧은 메모. **학생 정보는 올리지 않는다.**
 */

export const SPACE_URL_DEFAULT = 'https://pelog-space.huhonduk.workers.dev'

export interface SpaceConn {
  url: string
  code: string
  pass: string
  /** 학교 이름 (공간 이름) */
  name: string
  /** 기록에 남길 내 이름 */
  me: string
}

export type SpaceCol = 'gear' | 'lend' | 'book'

export interface SpaceRow<T> {
  id: string
  data: T
  updated: number
  by: string
}

export interface Gear {
  name: string
  qty: number
  /** 보관 장소 (체육창고 등) */
  place?: string
}
export interface Lend {
  gearId: string
  gearName: string
  qty: number
  teacher: string
  /** 빌린 날 · 반납 예정 (YYYY-MM-DD) */
  from: string
  due: string
  returned?: string
  memo?: string
}
export interface Booking {
  place: string
  date: string
  /** 1~n교시, 0 = 아침, 4.5 = 점심, 20 = 방과후 (bookSlots) */
  period: number
  teacher: string
  /** 반 · 내용 (예: 3-2 배구). 학생 이름은 적지 않는다 */
  purpose?: string
}

export class SpaceError extends Error {}

async function call<T>(c: Pick<SpaceConn, 'url' | 'code' | 'pass'> | { url: string }, method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if ('code' in c) {
    headers['X-Space-Code'] = c.code
    headers['X-Space-Pass'] = c.pass
  }
  let res: Response
  try {
    res = await fetch(`${c.url.replace(/\/$/, '')}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new SpaceError('공유 공간에 연결하지 못했어요. 인터넷을 확인해 주세요.')
  }
  const j = (await res.json().catch(() => ({}))) as { error?: string } & T
  if (!res.ok) throw new SpaceError(j.error ?? `공유 공간 오류 (${res.status})`)
  return j
}

export const createSpace = (url: string, name: string, pass: string) => call<{ code: string }>({ url }, 'POST', '/create', { name, pass })
export const checkSpace = (url: string, code: string, pass: string) => call<{ name: string }>({ url }, 'POST', '/check', { code: code.trim().toUpperCase(), pass })
export const listItems = <T>(c: SpaceConn, col: SpaceCol) => call<{ items: SpaceRow<T>[] }>(c, 'GET', `/items?col=${col}`).then((r) => r.items)
export const putItem = <T>(c: SpaceConn, col: SpaceCol, id: string, data: T) => call<{ updated: number }>(c, 'PUT', '/items', { col, id, data, by: c.me })
export const deleteItem = (c: SpaceConn, col: SpaceCol, id: string) => call<{ ok: true }>(c, 'DELETE', `/items?col=${col}&id=${encodeURIComponent(id)}`)

export const rowId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

/** 선생님께 보낼 초대 글 (코드만. 비밀번호는 따로 말로 전하게) */
export function inviteText(c: Pick<SpaceConn, 'name' | 'code'>): string {
  return `PE LOG 학교 공유 공간 '${c.name}'에 들어와 주세요.\n[업무 → 공유 공간 연결 → 코드로 들어가기]에서 공유 코드 ${c.code} 와 비밀번호(따로 알려 드려요)를 넣으면 교구 대여 장부 · 체육관 예약을 같이 봐요.`
}

// ── 순수 계산 ──

/** 대여 상태: 반납함 · 늦음(반납 예정일 지남) · 빌림 */
export function lendStatus(l: Lend, today: string): 'returned' | 'overdue' | 'out' {
  if (l.returned) return 'returned'
  return l.due < today ? 'overdue' : 'out'
}

/** 교구마다 지금 남은 수량 = 전체 − 반납 안 한 대여 수량 */
export function gearLeft(gear: readonly SpaceRow<Gear>[], lends: readonly SpaceRow<Lend>[]): Map<string, number> {
  const m = new Map(gear.map((g) => [g.id, g.data.qty]))
  for (const l of lends) if (!l.data.returned && m.has(l.data.gearId)) m.set(l.data.gearId, (m.get(l.data.gearId) ?? 0) - l.data.qty)
  return m
}

/** 예약 칸 찾기: 장소 · 날짜 · 교시가 같은 예약 */
export function bookingAt(list: readonly SpaceRow<Booking>[], place: string, date: string, period: number): SpaceRow<Booking> | undefined {
  return list.find((b) => b.data.place === place && b.data.date === date && b.data.period === period)
}

/** 같은 장소 · 날짜 · 교시에 두 개 이상(동시에 눌러 생긴 겹침) */
export function bookingClashes(list: readonly SpaceRow<Booking>[]): string[] {
  const seen = new Map<string, number>()
  for (const b of list) {
    const k = `${b.data.place}|${b.data.date}|${b.data.period}`
    seen.set(k, (seen.get(k) ?? 0) + 1)
  }
  return [...seen].filter(([, n]) => n > 1).map(([k]) => k)
}

/** 예약표 줄: 아침 · 1~4교시 · 점심 · 5~n교시 · 방과후. 숫자 순서가 곧 시간 순서 */
export const bookSlots = (periods: number): number[] => [0, ...Array.from({ length: periods }, (_, i) => i + 1), 4.5, 20].sort((a, b) => a - b)
export const slotLabel = (p: number) => (p === 0 ? '아침' : p === 4.5 ? '점심' : p === 20 ? '방과후' : `${p}교시`)

/** 같은 칸에 나보다 먼저 들어온 예약 (서버 시각이 이른 것, 같으면 id 순) */
export function earlierBooking(list: readonly SpaceRow<Booking>[], mine: SpaceRow<Booking>): SpaceRow<Booking> | undefined {
  const { place, date, period } = mine.data
  return list.find((b) => b.id !== mine.id && b.data.place === place && b.data.date === date && b.data.period === period && (b.updated < mine.updated || (b.updated === mine.updated && b.id < mine.id)))
}

/** 여러 칸 예약: 이미 찬 칸은 건너뛰고, 동시에 눌러 늦게 들어간 내 예약은 도로 뺀다(먼저 온 사람이 임자) */
export async function bookMany(c: SpaceConn, wanted: readonly Booking[]): Promise<{ done: Booking[]; taken: Booking[] }> {
  const before = await listItems<Booking>(c, 'book')
  const free = wanted.filter((w) => !bookingAt(before, w.place, w.date, w.period))
  const ids = new Set<string>()
  for (const w of free) {
    const id = rowId()
    await putItem<Booking>(c, 'book', id, w)
    ids.add(id)
  }
  const after = ids.size ? await listItems<Booking>(c, 'book') : before
  const done: Booking[] = []
  for (const r of after.filter((x) => ids.has(x.id))) {
    if (earlierBooking(after, r)) await deleteItem(c, 'book', r.id)
    else done.push(r.data)
  }
  const ok = new Set(done.map((d) => `${d.date}|${d.period}`))
  return { done, taken: wanted.filter((w) => !ok.has(`${w.date}|${w.period}`)) }
}

/** 그 주 월~일 날짜 (주말 예약도 받는다) */
export function weekDates(anyDate: string): string[] {
  const d = new Date(anyDate)
  const mon = new Date(d)
  mon.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(mon)
    x.setDate(mon.getDate() + i)
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  })
}
