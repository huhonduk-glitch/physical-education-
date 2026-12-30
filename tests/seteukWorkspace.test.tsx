// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FORM_FOLDERS, FORM_LINKS, formsUrl } from '../src/data/formLinks'
import { db } from '../src/db/db'
import { defaultSettings } from '../src/db/settings'
import { getDraft } from '../src/db/seteukRepo'
import type { SeteukDraft } from '../src/db/types'
import { NAV } from '../src/lib/nav'
import { AI_CONFIRM_ITEMS } from '../src/lib/seteukCheck'
import SeteukEditor from '../src/pages/seteuk/SeteukEditor'
import { rosterBadge } from '../src/pages/seteuk/seteukShared'
import { AppContext } from '../src/state/AppContext'

const D = (p: Partial<SeteukDraft> = {}): SeteukDraft => ({ id: 'd', schoolYear: 2026, studentId: 's1', groupId: 'g1', text: '글', status: 'draft', updatedAt: 1, ...p })
const flags = { errors: 0, warns: 0, stale: false, thin: false }

describe('명단: 한 줄에 배지 하나, 가장 급한 것', () => {
  it('오류 → 근거 바뀜 → AI 고쳐 쓰기 → 비슷한 글 → 확인 → 초안', () => {
    const all = { errors: 2, warns: 3, stale: true, sim: 0.6, thin: true }
    expect(rosterBadge(D({ aiUsed: true }), all).label).toBe('오류 2')
    expect(rosterBadge(D({ aiUsed: true }), { ...all, errors: 0 }).label).toBe('근거 바뀜')
    expect(rosterBadge(D({ aiUsed: true }), { ...all, errors: 0, stale: false }).label).toBe('AI · 고쳐 쓰기')
    expect(rosterBadge(D(), { ...all, errors: 0, stale: false }).label).toBe('유사 60%')
    expect(rosterBadge(D(), { ...flags, warns: 3 }).label).toBe('확인 3')
    expect(rosterBadge(D(), flags).label).toBe('초안')
  })
  it('빈칸은 근거 부족을 먼저, 확정한 글에 오류가 있으면 둘 다 알린다', () => {
    expect(rosterBadge(undefined, { ...flags, thin: true }).label).toBe('근거 부족')
    expect(rosterBadge(D({ text: ' ' }), flags).label).toBe('빈칸')
    expect(rosterBadge(D({ status: 'confirmed' }), { ...flags, warns: 1 }).label).toBe('확정')
    expect(rosterBadge(D({ status: 'confirmed' }), { ...flags, errors: 1 }).label).toBe('확정 · 오류 1')
  })
})

describe('메뉴 · 서식 바로가기', () => {
  it('평가 메뉴의 생기부 묶음에 최종 점검(새 탭)', () => {
    const g = NAV.find((s) => s.id === 'eval')!.groups.find((x) => x.title === '생기부')!
    expect(g.items.map((i) => i.label)).toEqual(['세특 쓰기', '설문 · 자기평가', '세특 키워드', '생기부 최종 점검'])
    expect(g.items.at(-1)!.to).toBe('https://huhonduk-glitch.github.io/saenggibu-open/')
  })
  it('서식 주소: 업무 폴더가 없으면 모음 주소, 둘 다 없으면 없음(버튼 숨김)', () => {
    expect(formsUrl('team', { all: '', team: '' })).toBe('')
    expect(formsUrl('team', { all: 'https://a', team: '' })).toBe('https://a')
    expect(formsUrl('team', { all: 'https://a', team: 'https://b' })).toBe('https://b')
    expect(formsUrl(undefined, { all: 'https://a' })).toBe('https://a')
    for (const u of [...Object.values(FORM_LINKS), ...FORM_FOLDERS.map((f) => f.url)]) expect(u).toMatch(/^https:\/\/drive\.google\.com\/drive\/folders\/[\w-]+$/)
    expect(new Set(FORM_FOLDERS.map((f) => f.url)).size).toBe(8)
  })
})

const NOTE = '수비 위치를 스스로 찾아 동료에게 알려 줌'
const basis = {
  student: { id: 's1', schoolYear: 2026, grade: 1, classNo: 1, number: 1, name: '가상학생', gender: 'M', status: '재학' },
  signals: {},
  evidence: [{ id: 'r1', text: NOTE }],
  parts: [{ id: 'r1', kind: 'note', text: `${NOTE}.` }],
  standards: [{ id: 'std:[가01]', text: '[가01] 경기 전략을 적용한다.' }],
  studentTexts: [{ kind: '자기평가서', title: '배드민턴', name: '소감', text: '서브가 늘었다' }],
} as never
const frame = { name: '성실', minBytes: 900, maxBytes: 1200, guide: '', maxParts: 5 }

function Host() {
  const d = useLiveQuery(() => db.seteukDrafts.toArray())
  if (!d) return null
  return <SeteukEditor inline group={{ id: 'g1', name: '1학년 1반', subject: '체육', kind: 'homeroom' } as never} basis={basis} draft={d[0]} level={3} autoLevel={3} levelCount={5} frame={frame} names={['가상학생']} onClose={() => {}} />
}
const open = () =>
  render(
    <AppContext.Provider value={{ settings: defaultSettings(), updateSettings: async () => {}, lock: () => {}, readOnly: false, standards: {} } as never}>
      <MemoryRouter>
        <Host />
      </MemoryRouter>
    </AppContext.Provider>,
  )
const final = async () => (await screen.findByLabelText('최종안')) as HTMLTextAreaElement

describe('학생 한 명: 자료 · 초안 · 최종안', () => {
  beforeEach(() => db.seteukDrafts.clear())
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })
  it('근거와 기록 초안이 처음부터 보이고, 옮기기 전에는 저장하지 않는다', async () => {
    open()
    expect((await final()).value).toBe('')
    expect(screen.getByText(NOTE)).toBeTruthy()
    expect(screen.getByLabelText('초안').textContent).toContain(`${NOTE}.`)
    expect(await getDraft(db, 'g1', 's1')).toBeUndefined()
    fireEvent.click(screen.getByText('최종안으로 옮기기'))
    await waitFor(async () => expect((await getDraft(db, 'g1', 's1'))?.text).toBe(`${NOTE}.`))
    expect((await final()).value).toBe(`${NOTE}.`)
    fireEvent.click(await screen.findByRole('button', { name: '확정' }))
    await waitFor(async () => expect((await getDraft(db, 'g1', 's1'))?.status).toBe('confirmed'))
  })
  it('예전 판에서 쓴 글 · AI 글 · 확인 표시가 그대로 열리고, AI 글 그대로면 확정이 막힌다', async () => {
    const ai = '경기 중 수비 위치를 찾아 알려 줌.'
    await db.seteukDrafts.add(D({ text: ai, aiText: ai, aiUsed: true, aiConfirm: AI_CONFIRM_ITEMS.map(() => true) }))
    open()
    expect((await final()).value).toBe(ai)
    expect(screen.getByLabelText('초안').textContent).toContain(ai)
    expect(screen.getAllByRole('checkbox').every((c) => (c as HTMLInputElement).checked)).toBe(true)
    expect((screen.getByRole('button', { name: '확정' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(await final(), { target: { value: `${ai} 이후 전략을 바꾸어 적용함.` } })
    expect((screen.getByRole('button', { name: '확정' }) as HTMLButtonElement).disabled).toBe(false)
  })
  it('학생 글은 [근거로 쓰기]로 확인해야 근거가 되고, 이 학생만 목표 분량을 정한다', async () => {
    open()
    await final()
    expect(screen.queryByText(/확인함/)).toBeNull()
    fireEvent.click(screen.getByText('근거로 쓰기'))
    fireEvent.change(screen.getByLabelText('확인한 내용'), { target: { value: '짧은 서브의 높이를 낮춤' } })
    fireEvent.click(screen.getByText('확인했어요 · 넣기'))
    await screen.findByText('자기평가서 (확인함) — 짧은 서브의 높이를 낮춤')
    fireEvent.click(screen.getByText(/목표 900~1,200/))
    fireEvent.change(screen.getByLabelText('최대 바이트'), { target: { value: '1600' } })
    expect((screen.getByText('정하기') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('최대 바이트'), { target: { value: '1000' } })
    fireEvent.click(screen.getByText('정하기'))
    await waitFor(async () => expect((await getDraft(db, 'g1', 's1'))?.bytes).toEqual({ min: 900, max: 1000 }))
  })
  it('쓴 글이 있으면 옮기기 전에 묻고, 그만두면 글이 남는다', async () => {
    await db.seteukDrafts.add(D({ text: '선생님이 쓴 글.' }))
    vi.stubGlobal('confirm', () => false)
    open()
    await final()
    fireEvent.click(screen.getByText('최종안으로 옮기기'))
    expect((await final()).value).toBe('선생님이 쓴 글.')
    expect((await getDraft(db, 'g1', 's1'))?.text).toBe('선생님이 쓴 글.')
  })
  it('개인정보가 든 글은 확정되지 않고, 점검은 한 줄로 접혀 있다', async () => {
    await db.seteukDrafts.add(D({ text: '연락처 010-0000-0000을 남김.' }))
    open()
    await final()
    expect((screen.getByRole('button', { name: '확정' }) as HTMLButtonElement).disabled).toBe(true)
    const line = screen.getByRole('button', { name: /고칠 것 \d/ })
    expect(line.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('필수 수정')).toBeNull()
    fireEvent.click(line)
    expect(screen.getAllByText('필수 수정').length).toBeGreaterThan(0)
  })
})
