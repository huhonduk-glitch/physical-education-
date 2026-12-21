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
import { QuickSay } from './QuickSay'
import { dayStatus, isMissing } from '../../lib/attendance'
import { cellCounts, checkItems, type CheckItem } from '../../lib/checkBoard'
import { todayStr } from '../../lib/dates'
import { memberNo, saveLastGroup, SEMESTER_LABEL } from '../../lib/groups'
import { holdersOn } from '../../lib/classRoles'
import { pointTally, summarizeDay } from '../../lib/recordStats'
import { classForNow, lessonsOnDate } from '../../lib/timetable'
import { useApp } from '../../state/AppContext'
import { useGroups } from '../../state/useGroups'
import { AttendView } from './AttendView'
import AttendMonthView from './AttendMonthView'
import Segmented from '../../components/Segmented'
import ClassToolsSheet from './ClassToolsSheet'
import { ItemCheckView, TableCheckView } from './CheckViews'
import LedgerView from './LedgerView'
import RollCallSheet from './RollCallSheet'

type BoardMode = 'cards' | 'items' | 'table' | 'attend' | 'ledger'
const MODE_KEY = 'pe.boardMode'
const readMode = (): BoardMode => {
  try {
    const m = localStorage.getItem(MODE_KEY)
    return m === 'items' || m === 'table' || m === 'attend' || m === 'cards' ? m : 'ledger'
  } catch {
    return 'ledger'
  }
}

/** 수업반 누가기록 보드: 학생 카드를 눌러 바로 기록한다 (CLAUDE.md 4-2) */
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
  const [attendSpan, setAttendSpan] = useState<'day' | 'month'>('day')
  const setMode = (m: BoardMode) => {
    setModeState(m)
    setMulti(false)
    setSelected([])
    try {
      localStorage.setItem(MODE_KEY, m)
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

  return (
    <>
      <PageHeader
        wide={mode === 'ledger' ? 'xl' : undefined}
        title={group?.name ?? ''}
        sub={[group?.subject, group ? SEMESTER_LABEL[group.semester] : '', nowHere ? `지금 ${nowHere.period}교시` : ''].filter(Boolean).join(' · ')}
        back
        right={
          <>
            {group && list.length > 0 && (
              <button
                type="button"
                className="btn btn-soft px-3"
                aria-label="간편 인원점검 (점호)"
                title="간편 인원점검 (점호)"
                onClick={() => setRollCallOpen(true)}
              >
                <Icon name="clipboard" size={20} />
              </button>
            )}
            <Link to={`/groups/${id}/stats?tab=timeline`} className="btn btn-soft px-3" aria-label="누가기록 타임라인 · 검색" title="누가기록 타임라인 · 검색">
              <Icon name="search" size={20} />
            </Link>
            {/* 아이콘 두 개(뜻을 알기 어려움)를 ⋯ 하나로: 누적 기록 · 수업 도구가 그 안에 */}
            <button type="button" className="btn btn-soft px-3" aria-label="누적 기록 · 수업 도구" onClick={() => setToolsOpen(true)}>
              <Icon name="dots" strokeWidth={3.5} />
            </button>
            <button
              type="button"
              aria-pressed={multi}
              className={`btn ${multi ? 'btn-primary' : 'btn-soft'} ${mode === 'cards' ? '' : 'hidden'}`}
              disabled={readOnly}
              onClick={() => {
                setMulti((m) => !m)
                setSelected([])
              }}
            >
              <Icon name="check" size={20} />
              {multi ? '선택 끝' : '여러 명'}
            </button>
          </>
        }
      />
      <div className={`page space-y-3 pb-4 ${mode === 'ledger' ? 'lg:max-w-[72rem]' : ''}`}>
        <FirstTip id="board" manual="class">
          항목(결석 · 칭찬 · 지도…)을 고르고 표의 칸을 누르면 바로 기록돼요. 다시 누르면 지워져요.
        </FirstTip>
        {/* PC는 왼쪽 메뉴에 반 이름이 있어 폰에서만 */}
        {groups && groups.length > 1 && <div className="lg:hidden"><GroupPicker groups={groups} value={id} onChange={choose} /></div>}
        {/* 그날 내 수업을 교시 칩으로 — 누르면 그 반으로 (2026-12-22, schoolpe 출석 화면의 '오늘 내 시간표' 참고) */}
        {(() => {
          const day = lessonsOnDate(date, settings.timetable, settings.timetableChanges).filter((l) => groups?.some((g) => g.id === l.groupId))
          if (new Set(day.map((l) => l.groupId)).size < 2) return null
          return (
            <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] md:flex-wrap md:overflow-visible" role="group" aria-label="이날 내 수업">
              {day.map((l) => {
                const on = l.groupId === id
                return (
                  <button key={`${l.period}-${l.groupId}`} type="button" className={`btn min-h-[44px] shrink-0 px-3 text-[0.92rem] ${on ? 'btn-primary' : 'btn-soft'}`} onClick={() => !on && choose(l.groupId)} aria-pressed={on}>
                    <b className="mr-1 tabular-nums">{l.period}교시</b>
                    {groups!.find((g) => g.id === l.groupId)!.name}
                  </button>
                )
              })}
            </div>
          )
        })()}
        {/* 넓은 화면: 날짜 · 수업 일지를 한 줄로 (표가 더 위로 올라오게, 2026-11-12) */}
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
        <DateBar value={date} onChange={setDate} marked={marked} />
        <Link to={`/groups/${id}/journal?d=${date}`} className="flex min-h-[56px] items-center gap-3 rounded-2xl bg-white px-4 shadow-[var(--shadow-card)]">
          <Icon name="book" className="text-brand" />
          <span className="min-w-0 flex-1 truncate">
            {dayData?.lesson ? (
              <>
                <b>{dayData.lesson.unit || '수업 일지'}</b>
                <span className="hint ml-2">{dayData.lesson.activity}</span>
              </>
            ) : (
              <span className="font-bold text-ink-2">수업 일지 쓰기</span>
            )}
          </span>
          <Icon name="chevronRight" className="text-ink-3" />
        </Link>
        </div>
        {/* 수업 역할 (2026-11-25): 이 날짜에 누가 무엇을 맡았는지 한 줄 */}
        {group && (group.roles?.length ?? 0) > 0 && (
          <Link to={`/groups/${id}/roles`} className="flex min-h-[48px] items-center gap-2 rounded-2xl bg-white px-4 py-2 shadow-[var(--shadow-card)]">
            <Icon name="team" size={18} className="shrink-0 text-brand" />
            <span className="min-w-0 flex-1 truncate text-[0.92rem]">
              {group.roles!.map((r) => {
                const who = holdersOn(group.roleTerms ?? [], r.id, date)
                  .map((sid) => list.find((s) => s.id === sid))
                  .filter((s): s is Student => !!s)
                  .map((s) => `${memberNo(group, s)} ${s.name}`)
                return (
                  <span key={r.id} className="mr-3 whitespace-nowrap">
                    <b>{r.name}</b> <span className={who.length ? 'text-ink-2' : 'text-ink-3'}>{who.length ? who.join(', ') : '없음'}</span>
                  </span>
                )
              })}
            </span>
            <Icon name="chevronRight" size={18} className="shrink-0 text-ink-3" />
          </Link>
        )}
        {/* 넓은 화면: 보기 고르기와 요약 숫자를 한 줄로 */}
        <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-3 lg:space-y-0">
        <div className="segment" role="tablist" aria-label="기록 방법">
          {(
            [
              ['ledger', '기록표'],
              ['cards', '카드'],
              ['items', '항목'],
              ['table', '체크표'],
              ['attend', '출결'],
            ] as const
          ).map(([m, label]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}>
              {label}
            </button>
          ))}
        </div>

        <div className={`grid ${stats.missing ? 'grid-cols-5' : 'grid-cols-4'} gap-2 text-center`} aria-label="이 반 요약">
          {[
            { label: '참여', n: stats.present, cls: 'text-ink' },
            ...(stats.missing ? [{ label: '결석·결과', n: stats.missing, cls: 'text-danger' }] : []),
            { label: '견학', n: stats.absent, cls: 'text-ink-3' },
            { label: '지도', n: stats.unprepared, cls: 'text-danger' },
            { label: '칭찬', n: stats.exemplary, cls: 'text-brand' },
          ].map((x) => (
            <div key={x.label} className="flex flex-col items-center justify-center rounded-2xl bg-white py-2 shadow-[var(--shadow-card)] sm:flex-row sm:items-baseline sm:gap-1.5 sm:py-2.5 lg:px-4">
              <p className="order-2 text-[0.78rem] font-bold text-ink-3 sm:order-1 sm:text-[0.9rem]">{x.label}</p>
              <p className={`order-1 text-xl leading-tight font-black tabular-nums sm:order-2 ${x.cls}`}>{x.n}</p>
            </div>
          ))}
        </div>
        </div>

        {group && list.length > 0 && <QuickSay group={group} list={list} items={items} readOnly={readOnly} onApply={applySay} />}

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

        {group && list.length > 0 && mode === 'ledger' && (
          <LedgerView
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
        {group && list.length > 0 && mode === 'attend' && (
          <div className="flex items-center gap-2">
            <Segmented
              label="출결 보기"
              value={attendSpan}
              options={[
                { id: 'day', label: '일간' },
                { id: 'month', label: '월간' },
              ]}
              onChange={setAttendSpan}
            />
            <span className="hint">{attendSpan === 'day' ? '오늘 한 시간' : '한 달 표'}</span>
          </div>
        )}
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
