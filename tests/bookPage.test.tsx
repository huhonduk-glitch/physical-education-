// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultSettings } from '../src/db/settings'
import { addDays, todayStr } from '../src/lib/dates'
import { bookMany, bookSlots, slotLabel, weekDates, type Booking, type SpaceConn, type SpaceRow } from '../src/lib/space'
import BookPage from '../src/pages/space/BookPage'
import { AppContext } from '../src/state/AppContext'

const conn: SpaceConn = { url: 'https://space.test', code: 'ABCD2345', pass: 'secret1', name: '시연고', me: '김체육' }
let db: SpaceRow<Booking>[] = []
let clock = 100
/** 저장 직전에 끼어드는 다른 선생님 (동시에 누름) */
let rival: Booking | null = null

beforeEach(() => {
  db = []
  clock = 100
  rival = null
  vi.stubGlobal('confirm', () => true)
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const ok = (b: unknown) => new Response(JSON.stringify(b), { status: 200 })
    if (init.method === 'GET') return ok({ items: db })
    if (init.method === 'DELETE') {
      const id = new URL(url).searchParams.get('id')
      db = db.filter((r) => r.id !== id)
      return ok({ ok: true })
    }
    const b = JSON.parse(String(init.body)) as { id: string; data: Booking; by: string }
    if (rival) db = [...db, { id: 'rival', data: rival, updated: clock++, by: rival.teacher }]
    rival = null
    db = [...db.filter((r) => r.id !== b.id), { id: b.id, data: b.data, updated: clock++, by: b.by }]
    return ok({ ok: true, updated: clock })
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const mon = weekDates(todayStr())[0]
const bk = (o: Partial<Booking> = {}): Booking => ({ place: '체육관', date: mon, period: 3, teacher: '김체육', ...o })
const open = async () => {
  const settings = { ...defaultSettings(), schoolYear: 2026, latestYear: 2026, space: conn }
  render(
    <AppContext.Provider value={{ settings, updateSettings: async () => {}, lock: () => {}, readOnly: false, standards: {} } as never}>
      <MemoryRouter>
        <BookPage />
      </MemoryRouter>
    </AppContext.Provider>,
  )
  await screen.findByRole('button', { name: /월요일 3교시/ })
}

describe('예약 계산', () => {
  it('줄 순서: 아침 · 1~4 · 점심 · 5~7 · 방과후', () => {
    expect(bookSlots(7).map(slotLabel)).toEqual(['아침', '1교시', '2교시', '3교시', '4교시', '점심', '5교시', '6교시', '7교시', '방과후'])
  })
  it('찬 칸은 건너뛰고 알려 준다', async () => {
    db = [{ id: 'r1', data: bk({ teacher: '이체육' }), updated: 1, by: '이체육' }]
    const r = await bookMany(conn, [bk(), bk({ period: 4 })])
    expect(r.done.map((d) => d.period)).toEqual([4])
    expect(r.taken.map((d) => d.period)).toEqual([3])
  })
  it('동시에 누르면 먼저 들어간 예약만 남는다', async () => {
    rival = bk({ teacher: '이체육' })
    const r = await bookMany(conn, [bk()])
    expect(r.done).toEqual([])
    expect(db.map((x) => x.data.teacher)).toEqual(['이체육'])
  })
})

describe('예약 화면', () => {
  it('빈칸 → 반 · 내용, 두 교시, 2주 반복 → 4칸', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: '월요일 3교시 비어 있음' }))
    const s = within(screen.getByRole('dialog'))
    fireEvent.change(s.getByPlaceholderText('예: 3-2 배구'), { target: { value: '3-2 배구' } })
    fireEvent.click(s.getByRole('button', { name: '4교시' }))
    fireEvent.click(s.getByRole('button', { name: '2주' }))
    fireEvent.click(s.getByRole('button', { name: '4칸 예약하기' }))
    await screen.findByText(/4칸을 예약했어요/)
    expect(db.map((r) => `${r.data.date} ${r.data.period} ${r.data.purpose}`).sort()).toEqual([`${mon} 3 3-2 배구`, `${mon} 4 3-2 배구`, `${addDays(mon, 7)} 3 3-2 배구`, `${addDays(mon, 7)} 4 3-2 배구`].sort())
    await screen.findByRole('button', { name: '월요일 3교시 김체육 예약 3-2 배구' })
  })
  it('12교시와 토 · 일요일도 예약한다', async () => {
    await open()
    screen.getByRole('button', { name: '토요일 9교시 비어 있음' })
    fireEvent.click(screen.getByRole('button', { name: '일요일 12교시 비어 있음' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '1칸 예약하기' }))
    await screen.findByRole('button', { name: '일요일 12교시 김체육 예약' })
    expect(db.map((r) => [r.data.date, r.data.period])).toEqual([[addDays(mon, 6), 12]])
  })
  it('다른 선생님 칸은 보기만, 내 칸은 매주 예약을 한꺼번에 취소', async () => {
    db = [
      { id: 'a1', data: bk({ teacher: '이체육', period: 1, purpose: '2-1 농구' }), updated: 1, by: '' },
      { id: 'm1', data: bk(), updated: 2, by: '' },
      { id: 'm2', data: bk({ date: addDays(mon, 7) }), updated: 3, by: '' },
    ]
    await open()
    fireEvent.click(await screen.findByRole('button', { name: /월요일 1교시 이체육/ }))
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: /취소/ })).toBeNull()
    fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: '닫기' })[1])
    fireEvent.click(screen.getByRole('button', { name: /월요일 3교시 김체육/ }))
    fireEvent.click(screen.getByRole('button', { name: '매주 같은 시간 2칸 모두 취소' }))
    await waitFor(() => expect(db.map((r) => r.id)).toEqual(['a1']))
  })
  it('하루 현황은 모든 장소를 한 표로', async () => {
    db = [{ id: 'a1', data: bk({ teacher: '이체육', place: '운동장', date: todayStr(), purpose: '육상' }), updated: 1, by: '' }]
    await open()
    fireEvent.click(screen.getByRole('tab', { name: '하루 현황' }))
    await screen.findByRole('button', { name: '운동장 3교시 이체육 예약 육상' })
    screen.getByRole('button', { name: '체육관 3교시 비어 있음' })
  })
})
