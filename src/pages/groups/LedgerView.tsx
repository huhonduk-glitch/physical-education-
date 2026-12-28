import { heldClasses, heldNote, planSessions, termFromSchedule, termSessions } from '../../lib/creditBase'
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { db } from '../../db/db'
import { setAttendance } from '../../db/attendanceRepo'
import { toggleCheck } from '../../db/recordsRepo'
import { checkItems, type CheckItem } from '../../lib/checkBoard'
import type { Student } from '../../db/types'
import { todayStr } from '../../lib/dates'
import { creditRisk } from '../../lib/attendance'
import { classColumns, filterLedger, ledgerCells, ledgerTotals, shiftMonth, weekSpans, type AttendMark } from '../../lib/ledger'
import { useApp } from '../../state/AppContext'
import Icon from '../../components/Icon'

const WD = ['일', '월', '화', '수', '목', '금', '토']
const ATT_NAME: Record<AttendMark, string> = { absent: '결석', late: '지각', early: '조퇴', result: '결과' }
const ATT: Record<AttendMark, { t: string; c: string }> = {
  absent: { t: '결', c: 'bg-danger text-white' },
  result: { t: '과', c: 'bg-danger-light text-danger' },
  early: { t: '조', c: 'bg-caution-light text-ink' },
  late: { t: '지', c: 'bg-caution-light text-ink' },
}

/** 입력 도구: 아무것도 안 고르면 칸을 눌러 기록 창, 고르면 칸을 누를 때마다 바로 넣기 · 빼기 */
type Tool = { kind: 'attend'; status: AttendMark } | { kind: 'check'; item: CheckItem } | null

/** 입력 묶음: 고른 묶음의 칩만 펼친다. 처음은 칭찬, 다음부터는 마지막에 쓴 묶음 (2026-12-28) */
type ToolGroup = 'attend' | 'praise' | 'guide'
const GROUP_KEY = 'pe.ledgerTools'
const readGroup = (): ToolGroup => {
  try {
    const g = localStorage.getItem(GROUP_KEY)
    return g === 'attend' || g === 'guide' ? g : 'praise'
  } catch {
    return 'praise'
  }
}

/**
 * 누가 기록표 (2026-11-05 교사 요청 — 나이스 출결 화면처럼): 세로 = 학생 명렬, 가로 = 이 달 수업일(주차로 묶음).
 * 위 입력 도구에서 결석 · 지각 · 칭찬 항목 등을 고르고 칸을 누르면 바로 기록된다(다시 누르면 지움) — 나이스 출결 입력과 같은 방식.
 * 도구를 안 고르면 칸을 눌러 그 학생 · 그 날짜의 기록 창을 연다. 칸에는 ★칭찬 수 · ▲지도 수 · 견학 · 출결 글자.
 */
export default function LedgerView({
  groupId,
  group,
  students,
  numberOf,
  onCell,
  readOnly,
  toolbar,
}: {
  groupId: string
  group?: { semester: 0 | 1 | 2; grade?: number }
  students: readonly Student[]
  numberOf: (s: Student) => string
  onCell: (s: Student, date: string) => void
  readOnly?: boolean
  /** 입력 도구를 놓을 자리 (보드의 보기 고르기와 같은 줄) */
  toolbar: HTMLElement | null
}) {
  const { settings } = useApp()
  const [tool, setTool] = useState<Tool>(null)
  // 찾기 · 거르기 (2026-11-12): 번호 · 이름으로 찾고, 이 달 기록이 있는 학생만 볼 수 있다
  const [find, setFind] = useState('')
  const [onlyMarked, setOnlyMarked] = useState(false)
  const tools = useMemo(() => checkItems(settings.recordButtons), [settings.recordButtons])
  const praiseTools = tools.filter((t) => t.type === 'exemplary')
  const guideTools = tools.filter((t) => t.type === 'unprepared')
  const [open, setOpen] = useState<ToolGroup>(readGroup)
  const today = todayStr()
  // 고교학점제 출석률 2/3 (누적 기록 화면과 같은 셈): 학년도 전체 결석 · 결과(인정 제외) / 수업 횟수(creditBase: 진도표 목표 차시 → 시간표 → 기록한 날 수)
  const year = useLiveQuery(async () => {
    const [att, recs, plans] = await Promise.all([
      db.attendance.where('groupId').equals(groupId).filter((x) => x.schoolYear === settings.schoolYear).toArray(),
      db.records.where('groupId').equals(groupId).filter((x) => x.schoolYear === settings.schoolYear).toArray(),
      db.progressPlans.where('groupIds').equals(groupId).toArray(),
    ])
    const missing = new Map<string, number>()
    for (const x of att) if ((x.status === 'absent' || x.status === 'result') && x.reason !== '인정') missing.set(x.studentId, (missing.get(x.studentId) ?? 0) + 1)
    const target = plans.reduce((m, p) => Math.max(m, p.target || 0), 0)
    const events = settings.neisSchedule?.events ?? []
    const sessions = group ? termSessions(groupId, settings.timetable, termFromSchedule(settings.schoolYear, group.semester, events, group.grade), events, group.grade, settings.timetableChanges) : 0
    const planCount = plans.reduce((m, p) => Math.max(m, planSessions(groupId, settings.timetable, p, settings.timetableChanges)), 0)
    const h = heldClasses({ planTarget: target, sessions, recordedDays: new Set([...att, ...recs].map((x) => x.date)).size, planSessions: planCount })
    return { missing, held: h.held, note: heldNote(h) }
  }, [groupId, settings.schoolYear, settings.timetable, settings.timetableChanges, settings.neisSchedule, group])
  const [month, setMonth] = useState(today.slice(0, 7))
  const data = useLiveQuery(async () => {
    const [r, a, t] = await Promise.all([
      db.records.where('groupId').equals(groupId).filter((x) => x.date.startsWith(month)).toArray(),
      db.absences.where('groupId').equals(groupId).filter((x) => x.date.startsWith(month)).toArray(),
      db.attendance.where('groupId').equals(groupId).filter((x) => x.date.startsWith(month)).toArray(),
    ])
    return { r, a, t }
  }, [groupId, month])

  const cols = useMemo(() => {
    const extra = [...(data?.r ?? []), ...(data?.a ?? []), ...(data?.t ?? [])].map((x) => x.date)
    // 시간표 요일 + 기록 있는 날 + 이번 주만 바꾼 보강, 결강 날은 뺌 (시간표가 없으면 평일 전부)
    return classColumns(month, groupId, settings.timetable, settings.timetableChanges, extra)
  }, [month, groupId, settings.timetable, settings.timetableChanges, data])
  const cells = useMemo(() => ledgerCells(data?.r ?? [], data?.a ?? [], (data?.t ?? []) as { studentId: string; date: string; status: AttendMark }[]), [data])
  const spans = weekSpans(cols)
  const shown = useMemo(() => filterLedger(students, numberOf, cells, find, onlyMarked), [students, numberOf, cells, find, onlyMarked])

  const tap = (s: Student, date: string) => {
    if (!tool || readOnly) return onCell(s, date)
    if (tool.kind === 'check') {
      void toggleCheck(db, { schoolYear: settings.schoolYear, groupId, studentId: s.id, date, type: tool.item.type, category: tool.item.label })
      return
    }
    // 그 학생 · 그날 출결 줄이 이미 있으면 그 교시 줄을 고친다 (같은 상태면 지우기 = 출석)
    const cur = (data?.t ?? []).find((x) => x.studentId === s.id && x.date === date)
    const next = cur?.status === tool.status ? null : tool.status
    void setAttendance(db, { schoolYear: settings.schoolYear, groupId, studentId: s.id, date, period: cur?.period }, next)
  }
  const attendTool = (status: AttendMark): Tool => ({ kind: 'attend', status })
  const chips: { key: string; label: string; tool: Tool; on: string }[] =
    open === 'attend'
      ? (['absent', 'late', 'early', 'result'] as const).map((st) => ({ key: st, label: ATT_NAME[st], tool: attendTool(st), on: 'bg-danger text-white' }))
      : (open === 'praise' ? praiseTools : guideTools).map((item) => ({ key: item.key, label: item.label, tool: { kind: 'check', item }, on: open === 'praise' ? 'bg-brand text-white' : 'bg-danger text-white' }))
  const toolKey = !tool ? null : tool.kind === 'attend' ? tool.status : tool.item.key
  // 묶음을 누르면 첫 항목이 바로 골라진다 — 결석은 [출결] → 칸, 두 번으로 끝나게
  const pickGroup = (g: ToolGroup) => {
    setOpen(g)
    const first = g === 'attend' ? attendTool('absent') : (g === 'praise' ? praiseTools : guideTools)[0]
    setTool(first && 'key' in first ? { kind: 'check', item: first } : ((first as Tool) ?? null))
    try {
      localStorage.setItem(GROUP_KEY, g)
    } catch {
      /* 무시 */
    }
  }
  const [y, m] = month.split('-')

  const toolRow = (
      <>
        {!readOnly && (
          <>
            <div className="segment shrink-0 max-lg:[&_button]:min-h-[44px] [&_button]:flex-auto [&_button]:px-3 [&_button]:whitespace-nowrap lg:[&_button]:px-2" role="radiogroup" aria-label="입력 묶음">
              {(
                [
                  ['attend', '출결', 1],
                  ['praise', '★ 칭찬', praiseTools.length],
                  ['guide', '▲ 지도', guideTools.length],
                ] as const
              )
                .filter(([, , n]) => n > 0)
                .map(([g, label]) => (
                  <button key={g} type="button" role="radio" aria-checked={open === g} onClick={() => pickGroup(g)}>
                    {label}
                  </button>
                ))}
            </div>
            <div className="-mx-4 flex min-w-0 gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] max-lg:order-last max-lg:basis-[calc(100%+2rem)] lg:mx-0 lg:flex-1 lg:flex-wrap lg:gap-1 lg:overflow-visible lg:px-0" role="group" aria-label="입력 항목">
              {chips.map((c) => {
                const on = toolKey === c.key
                return (
                  <button key={c.key} type="button" className={`chip min-h-[44px] shrink-0 px-3 text-sm lg:min-h-[36px] lg:px-2 ${on ? c.on : ''}`} aria-pressed={on} onClick={() => setTool(on ? null : c.tool)}>
                    {c.label}
                  </button>
                )
              })}
            </div>
          </>
        )}
        <div className="ml-auto flex shrink-0 items-center" role="group" aria-label="달 고르기">
          <button type="button" className="btn btn-ghost min-h-[44px] min-w-[44px] px-1 lg:min-h-[36px] lg:min-w-0" aria-label="지난달" onClick={() => setMonth(shiftMonth(month, -1))}>
            <Icon name="chevronLeft" size={20} />
          </button>
          <button type="button" className="min-h-[44px] px-1 font-extrabold whitespace-nowrap tabular-nums lg:min-h-[36px]" title="이번 달로" onClick={() => setMonth(today.slice(0, 7))}>
            {y !== today.slice(0, 4) && `${y}년 `}
            {Number(m)}월
          </button>
          <button type="button" className="btn btn-ghost min-h-[44px] min-w-[44px] px-1 lg:min-h-[36px] lg:min-w-0" aria-label="다음 달" onClick={() => setMonth(shiftMonth(month, 1))}>
            <Icon name="chevronRight" size={20} />
          </button>
        </div>
      </>
  )

  return (
    <section className="space-y-2 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-2 lg:space-y-0">
      {toolbar && createPortal(toolRow, toolbar)}

      <div className="card max-h-[calc(100dvh-13rem)] overflow-auto p-0 lg:max-h-none lg:min-h-0 lg:flex-1">
        <table className="w-max min-w-full border-collapse text-[0.92rem]">
          <thead>
            <tr className="sticky top-0 z-20 bg-fill text-ink-2">
              <th rowSpan={2} className="sticky left-0 z-30 w-10 border-r border-b border-line bg-fill px-0.5 py-1.5 text-[0.82rem] font-bold whitespace-nowrap">
                번호
              </th>
              <th rowSpan={2} className="sticky left-10 z-30 min-w-[4.5rem] border-r border-b border-line bg-fill px-2 py-1.5 text-left font-bold">
                이름
              </th>
              {spans.map((w, i) => (
                <th key={`${w.week}-${i}`} colSpan={w.span} className="border-r border-b border-line px-1 py-1 text-xs font-extrabold">
                  {w.week}주
                </th>
              ))}
              <th colSpan={3} className="border-b border-line px-2 py-1 text-xs font-extrabold">
                이 달 합계
              </th>
            </tr>
            <tr className="sticky top-[2.05rem] z-20 bg-fill text-ink-2">
              {cols.map((c) => (
                <th key={c.date} className={`min-w-[2.6rem] border-r border-b border-line px-1 py-1 text-xs font-bold ${c.date === today ? 'bg-brand text-white' : ''}`}>
                  {c.day}
                  <span className="block text-[0.65rem] font-semibold opacity-80">{WD[c.weekday]}</span>
                </th>
              ))}
              <th className="border-r border-b border-line px-2 text-xs text-brand">칭찬</th>
              <th className="border-r border-b border-line px-2 text-xs text-danger">지도</th>
              <th className="border-b border-line px-2 text-xs">결석</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={cols.length + 5} className="px-4 py-6 text-center font-bold text-ink-3">
                  {onlyMarked && !find.trim() ? '이 달에 기록이 있는 학생이 없어요' : '찾는 학생이 없어요'}
                </td>
              </tr>
            )}
            {shown.map((s, si) => {
              const t = ledgerTotals(cells, s.id, cols)
              const zebra = si % 2 ? 'bg-fill/40' : 'bg-white'
              return (
                <tr key={s.id} className={zebra}>
                  <td className={`sticky left-0 z-[1] border-r border-b border-line px-2 py-1 text-center font-bold tabular-nums ${zebra === 'bg-white' ? 'bg-white' : 'bg-[#f7f8fa]'}`}>{numberOf(s)}</td>
                  <td className={`sticky left-10 z-[1] border-r border-b border-line px-2 py-1 font-bold whitespace-nowrap ${zebra === 'bg-white' ? 'bg-white' : 'bg-[#f7f8fa]'}`}>
                    {s.name}
                    {(() => {
                      const risk = year ? creditRisk(year.missing.get(s.id) ?? 0, year.held) : 'ok'
                      if (risk === 'ok') return null
                      return (
                        <span
                          className={`ml-1 rounded px-1 text-[0.65rem] font-black ${risk === 'danger' ? 'bg-danger text-white' : 'bg-caution-light text-ink'}`}
                          title={`고교학점제 출석률: 학년도 결석 · 결과 ${year?.missing.get(s.id) ?? 0}번 / 수업 ${year?.held}번 (${year?.note ?? ''}, 인정 결석 제외) — 담임 확인용 참고`}
                        >
                          {risk === 'danger' ? '미달' : '주의'}
                        </span>
                      )
                    })()}
                  </td>
                  {cols.map((c) => {
                    const x = cells.get(`${s.id}|${c.date}`)
                    return (
                      <td key={c.date} className={`border-r border-b border-line p-0 ${c.date === today ? 'bg-brand-light/60' : ''}`}>
                        <button
                          type="button"
                          className={`flex h-11 w-full min-w-[2.6rem] flex-col items-center justify-center gap-0.5 active:bg-brand-light ${tool ? 'cursor-crosshair hover:bg-brand-light' : 'hover:bg-fill'}`}
                          aria-label={`${s.name} ${c.day}일 기록`}
                          onClick={() => tap(s, c.date)}
                        >
                          {x?.attend && <span className={`rounded-md px-1.5 text-[0.8rem] leading-[1.15rem] font-black ${ATT[x.attend].c}`}>{ATT[x.attend].t}</span>}
                          {x?.absence && <span className="rounded-md bg-fill-2 px-1.5 text-[0.8rem] leading-[1.15rem] font-bold text-ink-2">견</span>}
                          {(x?.praise || x?.guide) ? (
                            <span className="text-[0.82rem] leading-4 font-black tabular-nums">
                              {x.praise > 0 && <span className="text-brand">★{x.praise > 1 ? x.praise : ''}</span>}
                              {x.guide > 0 && <span className="text-danger">▲{x.guide > 1 ? x.guide : ''}</span>}
                            </span>
                          ) : null}
                        </button>
                      </td>
                    )
                  })}
                  <td className="border-r border-b border-line px-2 text-center font-black text-brand tabular-nums">{t.praise || ''}</td>
                  <td className="border-r border-b border-line px-2 text-center font-black text-danger tabular-nums">{t.guide || ''}</td>
                  <td className="border-b border-line px-2 text-center font-bold tabular-nums">{t.absent || ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="hidden h-10 lg:block" aria-hidden />
      </div>
      {/* 오른쪽 아래 땅콩이 자리를 비워 둔다 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 lg:pr-20">
        <input type="search" className="field min-w-0 flex-1 py-0 text-sm lg:min-h-[34px] lg:max-w-40" value={find} onChange={(e) => setFind(e.target.value)} placeholder="번호 · 이름 찾기" aria-label="번호 · 이름 찾기" />
        <label className="flex min-h-[44px] shrink-0 items-center gap-2 text-sm font-bold text-ink-2 lg:min-h-[34px]">
          <input type="checkbox" className="h-5 w-5 lg:h-4 lg:w-4" checked={onlyMarked} onChange={(e) => setOnlyMarked(e.target.checked)} />
          기록 있는 학생만{shown.length < students.length ? ` (${students.length}명 가운데 ${shown.length}명)` : ''}
        </label>
        {tool ? (
          <p className="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold text-brand max-lg:basis-full" role="status">
            <span className="min-w-0">‘{tool.kind === 'attend' ? ATT_NAME[tool.status] : tool.item.label}’ 입력 중 — 칸을 누르면 넣고, 다시 누르면 빼요</span>
            <button type="button" className="min-h-[44px] shrink-0 rounded-lg bg-brand-light px-3 lg:min-h-[30px]" onClick={() => setTool(null)}>
              입력 끝
            </button>
          </p>
        ) : (
          <p className="hint min-w-0 flex-1 max-lg:basis-full" title="주의 · 미달 = 고교학점제 출석률 2/3(담임 확인용 참고)">
            {!readOnly && '칸을 누르면 기록 창 · '}
            <span className="font-bold text-brand">★</span> 칭찬 · <span className="font-bold text-danger">▲</span> 지도 · 견 견학 · 결 결석 · 지 지각 · 조 조퇴 · 과 결과 · 이름 옆 <b>주의</b>/<b className="text-danger">미달</b> = 출석률 2/3 참고
          </p>
        )}
      </div>
    </section>
  )
}
