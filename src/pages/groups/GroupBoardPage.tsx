import { useLiveQuery } from 'dexie-react-hooks'
import FirstTip from '../../components/FirstTip'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DateBar from '../../components/DateBar'
import GroupPicker from '../../components/GroupPicker'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import RecordSheet from '../../components/RecordSheet'
import TeamSendSheet from '../../components/TeamSendSheet'
import UndoToast from '../../components/UndoToast'
import { db } from '../../db/db'
import { cycleAttendance, setAttendDocStatus, setAttendReason, setAttendance } from '../../db/attendanceRepo'
import { addAbsences, addRecords, toggleCheck, undo, type UndoToken } from '../../db/recordsRepo'
import type { Student } from '../../db/types'
import { actionLabel, type SayAction } from '../../lib/quickSay'
import { QuickSay, readOpen, saveQuickSayOpen } from './QuickSay'
import { dayStatus, isMissing } from '../../lib/attendance'
import { cellCounts, checkItems, type CheckItem } from '../../lib/checkBoard'
import { todayStr } from '../../lib/dates'
import { memberNo, saveLastGroup, SEMESTER_LABEL } from '../../lib/groups'
import { holdersOn } from '../../lib/classRoles'
import { pointTally, summarizeDay } from '../../lib/recordStats'
import { classForNow, lessonsOnDate } from '../../lib/timetable'
import { useApp } from '../../state/AppContext'
import { useFillHeight, useIsDesktop } from '../../state/useFillHeight'
import { useGroups } from '../../state/useGroups'
import { AttendView } from './AttendView'
import AttendMonthView from './AttendMonthView'
import Segmented from '../../components/Segmented'
import ClassToolsSheet from './ClassToolsSheet'
import { ItemCheckView, TableCheckView } from './CheckViews'
import LedgerView from './LedgerView'
import StudentView from './StudentView'
import RollCallSheet from './RollCallSheet'

type BoardMode = 'cards' | 'items' | 'table' | 'attend' | 'ledger' | 'students'
/** '다른 입력 방식' 한 묶음 (2026-12-28): 마지막에 쓴 방식으로 바로 연다 */
type AltMode = 'cards' | 'items' | 'table'
const isAlt = (m: string | null): m is AltMode => m === 'cards' || m === 'items' || m === 'table'
const MODE_KEY = 'pe.boardMode'
const ALT_KEY = 'pe.boardAlt'
const readMode = (): BoardMode => {
  try {
    const m = localStorage.getItem(MODE_KEY)
    return isAlt(m) || m === 'attend' || m === 'students' ? m : 'ledger'
  } catch {
    return 'ledger'
  }
}

const readAlt = (): AltMode => {
  try {
    const m = localStorage.getItem(ALT_KEY) ?? localStorage.getItem(MODE_KEY)
    return isAlt(m) ? m : 'cards'
  } catch {
    return 'cards'
  }
}

/**
 * 수업반 누가기록 보드 (CLAUDE.md 4-2, 2026-12-28 다시 짬): 1줄 반 · 날짜 · 요약, 2줄 보기 · 입력, 나머지는 표.
 * PC는 화면 높이에 맞추고 표만 스크롤한다. 점호 · 역할 · 도구는 [더보기].
 */
export default function GroupBoardPage() {
  const { settings, readOnly } = useApp()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [date, setDate] = useState(todayStr())
  const isToday = date === todayStr()
  const { groups, membersOf } = useGroups()
  const group = groups?.find((g) => g.id === id)
  const now = isToday ? classForNow(new Date(), settings.timetable, settings.periodStarts, settings.periodMinutes, settings.timetableChanges) : null
  const nowHere = now && now.groupId === id ? now : null

  const list: Student[] = useMemo(() => (group ? membersOf(group) : []), [group, membersOf])

  const dayData = useLiveQuery(async () => {
    const [records, absences, lesson, attendance] = await Promise.all([
      db.records.where('[groupId+date]').equals([id, date]).toArray(),
      db.absences.where('[groupId+date]').equals([id, date]).toArray(),
      db.lessons.where('[groupId+date]').equals([id, date]).first(),
      db.attendance.where('[groupId+date]').equals([id, date]).toArray(),
    ])
    return { summary: summarizeDay(records, absences), counts: cellCounts(records), absentIds: new Set(absences.map((a) => a.studentId)), lesson, attendance }
  }, [date, id])
  const attend = useMemo(() => dayStatus(dayData?.attendance ?? [], nowHere?.period), [dayData?.attendance, nowHere?.period])
  const day = dayData?.summary
  const items = useMemo(() => checkItems(settings.recordButtons), [settings.recordButtons])
  const [mode, setModeState] = useState<BoardMode>(readMode)
  // 출결 보기: 일간(카드) · 월간(표) — 2026-11-12
  const [sayOpen, setSayOpenState] = useState(readOpen)
  const setSayOpen = (v: boolean) => {
    setSayOpenState(v)
    saveQuickSayOpen(v)
  }
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const isDesktop = useIsDesktop()
  const fill = useFillHeight(isDesktop)
  const [attendSpan, setAttendSpan] = useState<'day' | 'month'>('day')
  const setMode = (m: BoardMode) => {
    setModeState(m)
    setMulti(false)
    setSelected([])
    try {
      localStorage.setItem(MODE_KEY, m)
      if (isAlt(m)) localStorage.setItem(ALT_KEY, m)
    } catch {
      /* 무시 */
    }
  }
  const attendKey = (s: Student) => ({ schoolYear: settings.schoolYear, groupId: id, studentId: s.id, date, period: nowHere?.period })
  const onToggle = (s: Student, item: CheckItem) => {
    void toggleCheck(db, { schoolYear: settings.schoolYear, groupId: id, studentId: s.id, date, period: nowHere?.period, type: item.type, category: item.label })
  }

  // 이 수업반의 모든 기록: 달력에 점 찍을 날짜 + 학생별 누적 칭찬·지도(포인트)
  const history = useLiveQuery(async () => {
    const [r, a] = await Promise.all([db.records.where('groupId').equals(id).toArray(), db.absences.where('groupId').equals(id).toArray()])
    return { marked: new Set([...r.map((x) => x.date), ...a.map((x) => x.date)]), points: pointTally(r) }
  }, [id])
  const marked = history?.marked

  const choose = (gid: string) => {
    setSelected([])
    saveLastGroup(gid)
    navigate(`/groups/${gid}`, { replace: true })
  }

  const [multi, setMulti] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [sheet, setSheet] = useState<Student[] | null>(null)
  // 기록표에서 칸을 누르면 그 날짜로 기록 (없으면 보드 날짜)
  const [sheetDate, setSheetDate] = useState<string | null>(null)
  const [teamSend, setTeamSend] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [rollCallOpen, setRollCallOpen] = useState(false)
  useEffect(() => {
    if (group) saveLastGroup(group.id)
  }, [group])
  const [toast, setToast] = useState<{ token: UndoToken; message: string; key: number } | null>(null)
  const clearToast = useCallback(() => setToast(null), [])

  const tapCard = (s: Student) => {
    if (multi) setSelected((sel) => (sel.includes(s.id) ? sel.filter((x) => x !== s.id) : [...sel, s.id]))
    else setSheet([s])
  }

  const onRecorded = (token: UndoToken, message: string) => {
    setSheet(null)
    setSelected([])
    setMulti(false)
    setToast({ token, message, key: Date.now() })
  }

  // 빠른 입력: 읽은 내용을 교사가 확인한 뒤 저장. 이미 같은 항목이 있는 학생은 건너뛴다(두 번 세지 않게)
  const applySay = async (studentIds: string[], action: SayAction): Promise<string> => {
    const base = { schoolYear: settings.schoolYear, groupId: id, date, period: nowHere?.period }
    if (action.kind === 'attend') {
      for (const studentId of studentIds) await setAttendance(db, { ...base, studentId }, action.status)
      return `${studentIds.length}명 ${actionLabel(action)} — 기록했어요. 고치려면 [출결]에서 눌러요.`
    }
    if (action.kind === 'absence') {
      const r = await addAbsences(db, { ...base, studentIds, reason: action.reason })
      setToast({ token: { recordIds: [], absenceIds: r.added, absenceBefore: r.updated }, message: `${studentIds.length}명 ${actionLabel(action)}`, key: Date.now() })
      return `${studentIds.length}명 ${actionLabel(action)} — 기록했어요.`
    }
    if (action.kind === 'observation') {
      const kws = action.tags.length ? await db.keywords.toArray() : []
      const norm = (v: string) => v.replace(/\s+/g, '').toLowerCase()
      const tagSet = new Set(action.tags.map(norm))
      const keywordIds = kws.filter((k) => tagSet.has(norm(k.label))).map((k) => k.id)
      const recordIds = await addRecords(db, {
        ...base,
        studentIds,
        type: 'observation',
        category: '관찰',
        note: action.note,
        keywordIds: keywordIds.length ? keywordIds : undefined,
      })
      setToast({ token: { recordIds, absenceIds: [], absenceBefore: [] }, message: `${studentIds.length}명 관찰 메모`, key: Date.now() })
      const kwMsg = keywordIds.length ? ` (키워드 ${keywordIds.length}개 연결)` : ''
      return `${studentIds.length}명 관찰 메모 — 기록했어요.${kwMsg}`
    }
    const key = `${action.type}|${action.label}`
    const fresh = studentIds.filter((sid) => !dayData?.counts.get(sid)?.get(key))
    const skipped = studentIds.length - fresh.length
    if (fresh.length) {
      const recordIds = await addRecords(db, { ...base, studentIds: fresh, type: action.type, category: action.label })
      setToast({ token: { recordIds, absenceIds: [], absenceBefore: [] }, message: `${fresh.length}명 ${actionLabel(action)}`, key: Date.now() })
    }
    return `${fresh.length}명 ${actionLabel(action)} — 기록했어요.${skipped ? ` 이미 있는 ${skipped}명은 건너뛰었어요.` : ''}`
  }

  const stats = useMemo(() => {
    let absent = 0
    let unprepared = 0
    let exemplary = 0
    let missing = 0
    for (const s of list) {
      if (isMissing(attend.get(s.id)?.status)) {
        missing++
        continue
      }
      const d = day?.get(s.id)
      if (!d) continue
      if (d.absent) absent++
      if (d.unprepared) unprepared++
      if (d.exemplary) exemplary++
    }
    return { absent, unprepared, exemplary, missing, present: list.length - absent - missing }
  }, [list, day, attend])

  if (groups && !group) {
    return (
      <>
        <PageHeader title="수업반" back />
        <div className="page pt-2">
          <div className="card space-y-3 text-center">
            <p className="text-lg font-extrabold">이 수업반을 찾을 수 없어요</p>
            <Link to="/groups" className="btn btn-primary w-full">
              수업반 목록으로
            </Link>
          </div>
        </div>
      </>
    )
  }

  // 그날 내 수업 교시 (2026-12-22): 반 이름 앞에 붙여 바로 옮겨 간다
  const periods = new Map<string, number>()
  for (const l of lessonsOnDate(date, settings.timetable, settings.timetableChanges)) if (l.groupId && !periods.has(l.groupId)) periods.set(l.groupId, l.period)
  const prefix = (gid: string) => (periods.has(gid) ? `${periods.get(gid)}교시 ` : '')
  const holders = (group?.roles ?? [])
    .map((r) => {
      const who = holdersOn(group!.roleTerms ?? [], r.id, date)
        .map((sid) => list.find((s) => s.id === sid)?.name)
        .filter(Boolean)
      return `${r.name} ${who.length ? who.join(', ') : '없음'}`
    })
    .join(' · ')
  const dateBar = <DateBar compact value={date} onChange={setDate} marked={marked} />
  const summary = (
    <p className="flex shrink-0 items-center gap-3 text-sm font-bold whitespace-nowrap text-ink-3" aria-label="이 반 요약">
      {[
        { label: '참여', n: stats.present, cls: 'text-ink' },
        ...(stats.missing ? [{ label: '결석·결과', n: stats.missing, cls: 'text-danger' }] : []),
        { label: '견학', n: stats.absent, cls: 'text-ink-2' },
        { label: '지도', n: stats.unprepared, cls: 'text-danger' },
        { label: '칭찬', n: stats.exemplary, cls: 'text-brand' },
      ].map((x) => (
        <span key={x.label}>
          {x.label} <b className={`text-base font-black tabular-nums ${x.cls}`}>{x.n}</b>
        </span>
      ))}
    </p>
  )
  const journal = (
    <Link to={`/groups/${id}/journal?d=${date}`} className="btn btn-soft shrink-0 px-3 text-sm" title={dayData?.lesson ? `${dayData.lesson.unit} ${dayData.lesson.activity}` : '수업 일지 쓰기'}>
      <Icon name="book" size={18} /> 일지{dayData?.lesson && <Icon name="check" size={16} className="text-ok" />}
    </Link>
  )
  const views = (
    <div className="segment max-lg:w-full max-lg:[&_button]:min-h-[44px] lg:shrink-0 lg:[&_button]:px-2.5 [&_button]:flex-auto [&_button]:whitespace-nowrap" role="tablist" aria-label="기록 방법">
      {(
        [
          ['ledger', '기록표'],
          ['attend', '출결'],
          ['students', '학생별'],
          ['alt', '다른 입력 방식'],
        ] as const
      ).map(([m, label]) => (
        <button key={m} type="button" role="tab" aria-selected={m === 'alt' ? isAlt(mode) : mode === m} onClick={() => setMode(m === 'alt' ? readAlt() : m)}>
          {label}
        </button>
      ))}
    </div>
  )
  const ledger = mode === 'ledger' && !!group && list.length > 0

  return (
    <>
      <div ref={fill.ref} style={fill.style} className="lg:flex lg:flex-col lg:overflow-hidden">
      <PageHeader
        wide="full"
        title={group?.name ?? ''}
        sub={[group?.subject, group && group.semester ? SEMESTER_LABEL[group.semester] : '', nowHere ? `지금 ${nowHere.period}교시` : ''].filter(Boolean).join(' · ')}
        back
        right={
          <>
            {isDesktop && summary}
            {isDesktop && dateBar}
            {isDesktop && journal}
            {!isDesktop && group && list.length > 0 && (
              <button type="button" className="btn btn-soft px-3" aria-label="간편 인원점검 (점호)" onClick={() => setRollCallOpen(true)}>
                <Icon name="clipboard" size={20} />
              </button>
            )}
            <button type="button" className="btn btn-soft px-3 text-sm" aria-label="더보기" onClick={() => setToolsOpen(true)}>
              <Icon name="dots" strokeWidth={3.5} />
            </button>
          </>
        }
      />
      <div className="page space-y-2 pb-4 lg:flex lg:min-h-0 lg:max-w-none lg:flex-1 lg:flex-col lg:gap-2 lg:space-y-0 lg:px-4 lg:py-2">
        <FirstTip id="board" manual="class">
          항목(결석 · 칭찬 · 지도…)을 고르고 표의 칸을 누르면 바로 기록돼요. 다시 누르면 지워져요.
        </FirstTip>
        {/* PC는 왼쪽 메뉴에 반 이름이 있어 폰에서만 */}
        {!isDesktop && (
          <>
            {groups && groups.length > 1 && <div className="[&_.chip]:min-h-[44px]"><GroupPicker groups={groups} value={id} onChange={choose} prefix={prefix} /></div>}
            <div className="flex items-center justify-between gap-2">
              {dateBar}
              {journal}
            </div>
            {summary}
          </>
        )}
          <div className={`flex flex-wrap items-center gap-2 ${ledger ? 'lg:flex-nowrap' : ''}`}>
            {views}
            <div ref={setSlot} className="contents" />
            {mode === 'attend' && (
              <Segmented
                label="출결 보기"
                value={attendSpan}
                options={[
                  { id: 'day', label: '일간' },
                  { id: 'month', label: '월간' },
                ]}
                onChange={setAttendSpan}
              />
            )}
            {isAlt(mode) && (
              <>
                <Segmented
                  label="입력 방식"
                  value={mode}
                  options={[
                    { id: 'cards', label: '카드' },
                    { id: 'items', label: '항목' },
                    { id: 'table', label: '체크표' },
                  ]}
                  onChange={setMode}
                />
                {mode === 'cards' && (
                  <button
                    type="button"
                    aria-pressed={multi}
                    className={`btn ${multi ? 'btn-primary' : 'btn-soft'}`}
                    disabled={readOnly}
                    onClick={() => {
                      setMulti((m) => !m)
                      setSelected([])
                    }}
                  >
                    <Icon name="check" size={20} />
                    {multi ? '선택 끝' : '여러 명'}
                  </button>
                )}
              </>
            )}
          </div>
        {sayOpen && group && list.length > 0 && <QuickSay group={group} list={list} items={items} readOnly={readOnly} onApply={applySay} onClose={() => setSayOpen(false)} />}
        {multi && (
          <p className="anim-pop rounded-2xl bg-brand-light px-4 py-2.5 font-bold text-brand">기록할 학생을 모두 누른 뒤 아래 [기록하기]를 누르세요.</p>
        )}
        {readOnly && <p className="rounded-2xl bg-caution-light px-4 py-2.5 font-bold text-caution">지난 학년도는 읽기 전용이에요.</p>}
        {group && list.length === 0 && (
          <div className="card space-y-2 text-center">
            <p className="font-extrabold">이 수업반에 학생이 없어요</p>
            <Link to={`/groups/${id}/edit`} className="btn btn-primary w-full">
              학생 넣기
            </Link>
          </div>
        )}

        {ledger && (
          <LedgerView
            key={id}
            toolbar={slot}
            groupId={id}
            group={group}
            students={list}
            numberOf={(s) => memberNo(group, s)}
            readOnly={readOnly}
            onCell={(s, d) => {
              if (readOnly) return
              setSheetDate(d)
              setSheet([s])
            }}
          />
        )}
        {group && list.length > 0 && mode === 'students' && (
          <div className="lg:min-h-0 lg:flex-1">
            <StudentView key={id} group={group} list={list} items={items} praise={(sid) => history?.points.get(sid)?.praise ?? 0} date={date} readOnly={readOnly} wide={isDesktop} onApply={applySay} onOpenSheet={setSheet} />
          </div>
        )}
        {!ledger && mode !== 'students' && (
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <div className="space-y-3 lg:max-w-[72rem] lg:pb-16">
        {group && list.length > 0 && mode === 'attend' && attendSpan === 'month' && <AttendMonthView groupId={id} students={list} numberOf={(s) => memberNo(group, s)} readOnly={readOnly} />}
        {group && list.length > 0 && mode === 'attend' && attendSpan === 'day' && (
          <AttendView
            group={group}
            list={list}
            status={attend}
            absentIds={dayData?.absentIds ?? new Set()}
            period={nowHere?.period}
            readOnly={readOnly}
            onCycle={(s) => void cycleAttendance(db, attendKey(s))}
            onSet={(s, st) => void setAttendance(db, attendKey(s), st)}
            onReason={(row, reason) => void setAttendReason(db, row.id, reason)}
            onDocStatus={(row, docStatus) => void setAttendDocStatus(db, row.id, docStatus)}
          />
        )}
        {group && list.length > 0 && (mode === 'items' || mode === 'table') && (
          <>
            {mode === 'items' ? (
              <ItemCheckView group={group} list={list} items={items} counts={dayData?.counts ?? new Map()} absentIds={dayData?.absentIds ?? new Set()} readOnly={readOnly} onToggle={onToggle} />
            ) : (
              <TableCheckView group={group} list={list} items={items} counts={dayData?.counts ?? new Map()} absentIds={dayData?.absentIds ?? new Set()} readOnly={readOnly} onToggle={onToggle} />
            )}
            <p className="hint px-1">
              항목은{' '}
              <Link to="/more/settings/buttons" className="font-bold text-brand underline">
                체크 항목 편집
              </Link>
              에서 바꿔요. 견학·관찰 메모는 [학생 카드]에서 남겨요.
            </p>
          </>
        )}
        {mode === 'cards' && (<>
        <ul className="grid grid-cols-5 gap-1.5 sm:gap-2 md:grid-cols-7" aria-label="번호 카드">
          {list.map((s) => {
            const d = day?.get(s.id)
            const on = selected.includes(s.id)
            const gray = d?.absent || s.status === '휴학'
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={multi ? on : undefined}
                  aria-label={`${group ? memberNo(group, s) : s.number}번 ${s.name}${d?.absent ? ' 견학' : ''}`}
                  onClick={() => tapCard(s)}
                  disabled={readOnly}
                  className={`relative flex min-h-[66px] w-full flex-col items-center justify-center rounded-2xl px-0.5 pt-1.5 pb-1 transition-[transform,background-color] active:scale-95 ${
                    on
                      ? 'bg-brand text-white shadow-[0_4px_12px_rgb(27_100_218/0.35)]'
                      : gray
                        ? 'bg-fill-2 text-ink-3'
                        : 'bg-white text-ink shadow-[var(--shadow-card)]'
                  }`}
                >
                  <span className={`leading-none font-extrabold tabular-nums ${group?.kind === 'elective' ? 'text-[0.95rem]' : 'text-[1.3rem]'}`}>{group ? memberNo(group, s) : s.number}</span>
                  <span className="mt-1 w-full truncate text-center text-[0.74rem] leading-tight font-semibold">{s.name}</span>
                  {/* 이 수업반 누적 칭찬 (포인트). 지도 횟수는 학생들이 볼 수 있는 화면이라 카드에 띄우지 않는다 */}
                  {(history?.points.get(s.id)?.praise ?? 0) > 0 && (
                    <span className={`mt-0.5 text-[0.7rem] leading-none font-extrabold tabular-nums ${on ? 'text-white' : 'text-brand'}`}>
                      ★{history?.points.get(s.id)?.praise}
                    </span>
                  )}
                  <span className="mt-1 flex h-2 items-center gap-1" aria-hidden>
                    {d?.absent && <span className={`h-2 w-2 rounded-full ${on ? 'bg-white' : 'bg-ink-3'}`} />}
                    {d && d.unprepared > 0 && <span className={`h-2 w-2 rounded-full ${on ? 'bg-white' : 'bg-danger'}`} />}
                    {d && d.exemplary > 0 && <span className={`h-2 w-2 rounded-full ${on ? 'bg-white' : 'bg-brand'}`} />}
                    {d && (d.observation > 0 || d.captain > 0) && <span className={`h-2 w-2 rounded-full ${on ? 'bg-white' : 'bg-ok'}`} />}
                  </span>
                  {d && d.unprepared > 1 && (
                    <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[0.7rem] font-bold text-white">{d.unprepared}</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[0.8rem] font-semibold text-ink-3">
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-danger" /> 지도
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-brand" /> 칭찬
          </span>
          <span className="flex items-center gap-1.5">
            <b className="text-brand">★</b> 이 반 누적 칭찬
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-ok" /> 관찰·부장
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2 w-2 rounded-full bg-ink-3" /> 견학(회색 카드)
          </span>
        </div>
        </>)}
            </div>
          </div>
        )}
      </div>
      </div>

      {multi && (
        <div className="anim-pop fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] z-30 p-3 lg:bottom-0 lg:left-56">
          <div className="page flex gap-2 rounded-2xl bg-white p-2 shadow-[var(--shadow-float)]">
            <button type="button" className="btn btn-soft" onClick={() => setSelected(selected.length === list.length ? [] : list.map((s) => s.id))}>
              {selected.length === list.length ? '모두 해제' : '전체'}
            </button>
            <button type="button" className="btn btn-primary flex-1 text-lg" disabled={selected.length === 0} onClick={() => setSheet(list.filter((s) => selected.includes(s.id)))}>
              {selected.length}명 기록하기
            </button>
          </div>
        </div>
      )}

      {sheet && (
        <RecordSheet
          students={sheet}
          date={sheetDate ?? date}
          period={nowHere?.period}
          groupId={id}
          numberOf={(s) => (group ? memberNo(group, s) : String(s.number))}
          points={sheet.length === 1 ? history?.points.get(sheet[0].id) ?? { praise: 0, guide: 0 } : undefined}
          onClose={() => {
            setSheet(null)
            setSheetDate(null)
          }}
          onRecorded={(t, msg) => {
            setSheetDate(null)
            onRecorded(t, msg)
          }}
        />
      )}
      {toolsOpen && group && (
        <ClassToolsSheet
          group={group}
          onClose={() => setToolsOpen(false)}
          holders={holders}
          onQuickSay={
            readOnly || !list.length
              ? undefined
              : () => {
                  setToolsOpen(false)
                  setSayOpen(true)
                }
          }
          onRollCall={() => {
            setToolsOpen(false)
            setRollCallOpen(true)
          }}
          onTeamSend={() => {
            setToolsOpen(false)
            setTeamSend(true)
          }}
        />
      )}
      {rollCallOpen && group && (
        <RollCallSheet
          group={group}
          students={list}
          date={date}
          period={nowHere?.period}
          readOnly={readOnly}
          onClose={() => setRollCallOpen(false)}
          onRecorded={onRecorded}
        />
      )}
      {teamSend && group && <TeamSendSheet students={list} date={date} groupName={group.name} numberOf={(s) => memberNo(group, s)} onClose={() => setTeamSend(false)} />}

      {toast && (
        <UndoToast
          key={toast.key}
          message={toast.message}
          onDone={clearToast}
          onUndo={() => {
            void undo(db, toast.token)
            setToast(null)
          }}
        />
      )}
    </>
  )
}
