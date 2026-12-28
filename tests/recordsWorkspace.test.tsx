// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../src/db/db'
import { defaultSettings } from '../src/db/settings'
import GroupBoardPage from '../src/pages/groups/GroupBoardPage'
import { AppContext } from '../src/state/AppContext'

const settings = { ...defaultSettings(), schoolYear: 2026, latestYear: 2026 }
const student = (n: number, name: string) => ({ id: `s${n}`, schoolYear: 2026, grade: 1, classNo: 1, classCode: '01', number: n, name, gender: 'M', studentCode: `1010${n}`, status: '재학', memo: '' })

beforeEach(async () => {
  localStorage.clear()
  await Promise.all(db.tables.map((t) => t.clear()))
  await db.students.bulkAdd([student(1, '가상하나'), student(2, '가상둘'), student(3, '가상셋')] as never)
  await db.groups.add({ id: 'g1', schoolYear: 2026, semester: 0, kind: 'homeroom', name: '1학년 1반', subject: '체육', grade: 1, classNo: 1, memberIds: [], color: 'blue', sortOrder: 0, archived: false, createdAt: 1 } as never)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
const desktop = () => vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
const open = async () => {
  render(
    <AppContext.Provider value={{ settings, updateSettings: async () => {}, lock: () => {}, readOnly: false, standards: {} } as never}>
      <MemoryRouter initialEntries={['/groups/g1']}>
        <Routes>
          <Route path="/groups/:id" element={<GroupBoardPage />} />
        </Routes>
      </MemoryRouter>
    </AppContext.Provider>,
  )
  return screen.findByRole('tablist', { name: '기록 방법' })
}
const cell = async (name: string) => (await screen.findAllByRole('button', { name: new RegExp(`^${name} \\d+일 기록$`) }))[0]

describe('누가기록 화면', () => {
  it('보기는 네 가지, 처음은 기록표. 카드 · 항목 · 체크표는 한 묶음이고 쓰던 방식을 기억한다', async () => {
    const tabs = await open()
    expect(within(tabs).getAllByRole('tab').map((t) => t.textContent)).toEqual(['기록표', '출결', '학생별', '다른 입력 방식'])
    expect(within(tabs).getByRole('tab', { name: '기록표' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(within(tabs).getByRole('tab', { name: '다른 입력 방식' }))
    fireEvent.click(await screen.findByRole('tab', { name: '체크표' }))
    cleanup()
    await open()
    expect((await screen.findByRole('tab', { name: '체크표' })).getAttribute('aria-selected')).toBe('true')
  })

  it('입력 칩은 고른 묶음만. 칭찬은 두 번, 결석도 두 번 눌러 기록한다', async () => {
    await open()
    await cell('가상하나')
    expect(screen.getByRole('button', { name: '친구 도움' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: '체육복' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '친구 도움' }))
    fireEvent.click(await cell('가상하나'))
    await waitFor(async () => expect((await db.records.toArray()).map((r) => [r.studentId, r.type, r.category])).toEqual([['s1', 'exemplary', '친구 도움']]))
    fireEvent.click(screen.getByRole('radio', { name: '출결' }))
    expect(screen.queryByRole('button', { name: '친구 도움' })).toBeNull()
    fireEvent.click(await cell('가상둘'))
    await waitFor(async () => expect((await db.attendance.toArray()).map((r) => [r.studentId, r.status])).toEqual([['s2', 'absent']]))
  })

  it('학생별: 한 명은 바로, 체크하면 여러 명에게. 오른쪽에 그 학생 기록만', async () => {
    desktop()
    const tabs = await open()
    fireEvent.click(within(tabs).getByRole('tab', { name: '학생별' }))
    fireEvent.click(await screen.findByRole('button', { name: /가상둘/ }))
    fireEvent.click(screen.getByRole('button', { name: '★ 친구 도움' }))
    await waitFor(async () => expect((await db.records.toArray()).map((r) => r.studentId)).toEqual(['s2']))
    fireEvent.click(screen.getByRole('checkbox', { name: '가상하나 함께 기록' }))
    fireEvent.click(screen.getByRole('checkbox', { name: '가상셋 함께 기록' }))
    fireEvent.click(screen.getByRole('button', { name: '▲ 체육복' }))
    await waitFor(async () => expect((await db.records.toArray()).filter((r) => r.type === 'unprepared').map((r) => r.studentId).sort()).toEqual(['s1', 's3']))
    const line = screen.getByRole('region', { name: '가상둘 누가기록' })
    await waitFor(() => expect(within(line).getByText(/친구 도움/)).toBeTruthy())
    expect(within(line).queryByText(/체육복/)).toBeNull()
  })

  it('점호 · 일지 · 역할은 더보기에, 빠른 입력은 버튼으로 연다', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: '더보기' }))
    for (const t of ['간편 인원점검 (점호)', '수업 일지', '수업 역할', '빠른 입력']) expect(screen.getByText(t)).toBeTruthy()
    fireEvent.click(screen.getByText('빠른 입력'))
    expect(await screen.findByLabelText('빠른 입력 글')).toBeTruthy()
  })
})
