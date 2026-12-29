import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import BottomSheet from '../../components/BottomSheet'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import { addDays, shortDateLabel, todayStr } from '../../lib/dates'
import { lessonsOnDate } from '../../lib/timetable'
import { SpaceError, bookMany, bookSlots, bookingAt, bookingClashes, deleteItem, putItem, slotLabel, weekDates, type Booking, type SpaceConn, type SpaceRow } from '../../lib/space'
import { useApp } from '../../state/AppContext'
import { useGroups } from '../../state/useGroups'
import { useSpace } from '../../state/useSpace'

const DAY = ['월', '화', '수', '목', '금', '토', '일']
/** 야간 · 방과후 수업까지 늘 보이는 교시 수 (2026-12-29 교사 요청) */
const PERIODS = 12
const DEFAULT_PLACES = ['체육관', '운동장']
const REPEATS = [1, 2, 4, 8, 16]
/** 서버 한도(공간 하나 3000줄)에 닿기 전에 지난 예약을 지우라고 알린다 */
const MANY_ROWS = 2500
const KEEP_DAYS = 60

type Cell = { place: string; date: string; period: number }

/**
 * 체육관 · 운동장 사용 예약 (학교 공유 공간 6-13, 2026-12-29 교사 요청 '컴시간알리미 · 스쿨보드 예약처럼').
 * 주간 표(장소 하나 × 요일 × 교시)와 하루 현황(모든 장소 × 교시). 빈칸 = 예약 창, 찬 칸 = 누가 · 무엇을.
 */
export default function BookPage() {
  const { settings, readOnly } = useApp()
  const { groups } = useGroups()
  const book = useSpace<Booking>('book')
  const conn = book.conn
  const today = todayStr()
  const [view, setView] = useState<'week' | 'day'>('week')
  const [anchor, setAnchor] = useState(today)
  const [place, setPlace] = useState(DEFAULT_PLACES[0])
  const [newPlace, setNewPlace] = useState('')
  const [open, setOpen] = useState<Cell | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const rows = useMemo(() => book.rows ?? [], [book.rows])
  const places = useMemo(() => [...new Set([...DEFAULT_PLACES, ...rows.map((r) => r.data.place), place])], [rows, place])
  const clashes = useMemo(() => new Set(bookingClashes(rows)), [rows])
  const slots = bookSlots(Math.max(PERIODS, settings.periodStarts?.length ?? 0))
  const days = weekDates(anchor)

  if (!conn)
    return (
      <>
        <PageHeader title="체육관 예약" back />
        <div className="page">
          <Link to="/work/space" className="card flex items-center gap-3">
            <Icon name="share" className="text-brand" />
            <span className="flex-1 font-bold">먼저 학교 공유 공간에 연결해 주세요</span>
            <Icon name="chevronRight" className="text-ink-3" />
          </Link>
        </div>
      </>
    )

  const lessonAt = (date: string, period: number) => {
    const l = lessonsOnDate(date, settings.timetable, settings.timetableChanges).find((t) => t.period === period)
    return l && { name: groups?.find((g) => g.id === l.groupId)?.name ?? '' }
  }

  const run = async (fn: () => Promise<string>) => {
    setErr('')
    setMsg('')
    setBusy(true)
    try {
      setMsg(await fn())
      setOpen(null)
    } catch (e) {
      setErr(e instanceof SpaceError ? e.message : '저장하지 못했어요.')
    } finally {
      await book.reload()
      setBusy(false)
    }
  }
  const reserve = (wanted: Booking[]) =>
    run(async () => {
      const { done, taken } = await bookMany(conn, wanted)
      const full = taken.map((t) => `${shortDateLabel(t.date)} ${slotLabel(t.period)}`)
      return [done.length ? `${done.length}칸을 예약했어요.` : '예약한 칸이 없어요.', full.length ? `이미 차 있던 칸: ${full.join(', ')}` : ''].filter(Boolean).join(' ')
    })
  const remove = (list: SpaceRow<Booking>[]) =>
    run(async () => {
      for (const r of list) await deleteItem(conn, 'book', r.id)
      return `${list.length}칸을 취소했어요.`
    })

  const myWeek = days.flatMap((date) =>
    date < today
      ? []
      : lessonsOnDate(date, settings.timetable, settings.timetableChanges)
          .filter((l) => !bookingAt(rows, place, date, l.period))
          .map((l): Booking => ({ place, date, period: l.period, teacher: conn.me, purpose: groups?.find((g) => g.id === l.groupId)?.name.slice(0, 40) })),
  )
  const old = rows.filter((r) => r.data.teacher === conn.me && r.data.date < addDays(today, -KEEP_DAYS))

  const cell = (c: Cell, label: string) => {
    const b = bookingAt(rows, c.place, c.date, c.period)
    const mine = b?.data.teacher === conn.me
    const lesson = lessonAt(c.date, c.period)
    const clash = clashes.has(`${c.place}|${c.date}|${c.period}`)
    return (
      <button
        type="button"
        className={`flex h-full min-h-12 w-full flex-col items-center justify-center rounded-md px-0.5 text-xs leading-tight font-bold max-sm:px-0 max-sm:text-[11px] max-sm:tracking-tighter ${
          clash ? 'bg-danger text-white' : b ? (mine ? 'bg-brand text-white' : 'bg-fill-2 text-ink') : lesson ? 'bg-brand-light/60 text-brand hover:bg-brand-light' : 'hover:bg-fill'
        }`}
        aria-label={`${label} ${slotLabel(c.period)} ${b ? `${b.data.teacher} 예약${b.data.purpose ? ` ${b.data.purpose}` : ''}` : '비어 있음'}`}
        onClick={() => {
          setErr('')
          setMsg('')
          setOpen(c)
        }}
      >
        {b ? (
          <>
            <span className="max-w-full break-keep">{b.data.teacher}</span>
            {b.data.purpose && <span className="line-clamp-2 max-w-full text-[0.68rem] font-semibold break-all opacity-90">{b.data.purpose}</span>}
          </>
        ) : (
          lesson && '내 수업'
        )}
        {clash && <span className="text-[0.6rem]">겹침</span>}
      </button>
    )
  }

  const move = (n: number) => setAnchor(view === 'week' ? addDays(days[0], n * 7) : addDays(anchor, n))
  const heads = view === 'week' ? days : places

  return (
    <>
      <PageHeader
        title="체육관 · 운동장 예약"
        sub={`${conn.name} · 같이 보는 예약표`}
        back
        right={
          <button type="button" className="btn btn-soft" aria-label="새로 받기" onClick={() => void book.reload()}>
            <Icon name="reset" />
          </button>
        }
      />
      <div className="page space-y-3 pb-10">
        <div className="segment" role="tablist" aria-label="보기">
          <button type="button" role="tab" aria-selected={view === 'week'} onClick={() => setView('week')}>
            주간 표
          </button>
          <button type="button" role="tab" aria-selected={view === 'day'} onClick={() => setView('day')}>
            하루 현황
          </button>
        </div>
        {view === 'week' && (
          <div className="flex flex-wrap items-center gap-2">
            {places.map((p) => (
              <button key={p} type="button" className="chip" aria-pressed={place === p} onClick={() => setPlace(p)}>
                {p}
              </button>
            ))}
            <input className="field h-12 w-32" placeholder="+ 장소" aria-label="장소 더하기" maxLength={20} value={newPlace} onChange={(e) => setNewPlace(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && newPlace.trim() && (setPlace(newPlace.trim()), setNewPlace(''))} />
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="btn btn-soft h-12 min-h-0 px-3" aria-label={view === 'week' ? '지난주' : '전날'} onClick={() => move(-1)}>
            ◀
          </button>
          <button type="button" className="font-extrabold" aria-label="오늘로" onClick={() => setAnchor(today)}>
            {view === 'week' ? `${days[0].slice(5).replace('-', '/')} ~ ${days[6].slice(5).replace('-', '/')} · ${place}` : `${shortDateLabel(anchor)}${anchor === today ? ' · 오늘' : ''}`}
          </button>
          <button type="button" className="btn btn-soft h-12 min-h-0 px-3" aria-label={view === 'week' ? '다음 주' : '다음 날'} onClick={() => move(1)}>
            ▶
          </button>
        </div>
        {(book.err || (!open && err)) && (
          <p role="alert" className="rounded-2xl bg-danger-light px-4 py-3 font-bold text-danger">
            {book.err || err}
          </p>
        )}
        {msg && (
          <p role="status" className="rounded-2xl bg-brand-light px-4 py-3 font-bold text-brand">
            {msg}
          </p>
        )}
        <div className="card overflow-x-auto p-0">
          <table className="w-full table-fixed border-collapse text-sm" style={{ minWidth: view === 'day' && heads.length > 5 ? `${heads.length * 4.5}rem` : undefined }}>
            <thead>
              <tr className="bg-fill text-ink-2">
                <th className="w-11 border-b border-line py-2" />
                {heads.map((h, i) => (
                  <th key={h} className={`border-b border-l border-line py-2 font-bold ${h === today ? 'bg-brand text-white' : ''}`}>
                    {view === 'week' ? (
                      <>
                        {DAY[i]} <span className="text-xs font-semibold opacity-80">{h.slice(8)}</span>
                      </>
                    ) : (
                      h
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.map((p) => (
                <tr key={p}>
                  <th className="border-b border-line text-center text-xs font-bold text-ink-3">{Number.isInteger(p) && p > 0 && p < 20 ? p : slotLabel(p)}</th>
                  {heads.map((h, i) => (
                    <td key={h} className="h-13 border-b border-l border-line p-0.5">
                      {view === 'week' ? cell({ place, date: h, period: p }, `${DAY[i]}요일`) : cell({ place: h, date: anchor, period: p }, h)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {view === 'week' && myWeek.length > 0 && (
          <button type="button" className="btn btn-outline w-full" disabled={busy || readOnly} onClick={() => confirm(`이번 표의 내 수업 ${myWeek.length}칸을 모두 ${place}(으)로 예약할까요?`) && void reserve(myWeek)}>
            <Icon name="calendar" size={18} /> {busy ? '예약하는 중…' : `내 수업 ${myWeek.length}칸 한 번에 예약 (${place})`}
          </button>
        )}
        {rows.length >= MANY_ROWS && old.length > 0 && (
          <button type="button" className="btn btn-outline w-full text-danger" disabled={busy || readOnly} onClick={() => confirm(`두 달 지난 내 예약 ${old.length}칸을 지울까요? 되돌릴 수 없어요.`) && void remove(old)}>
            예약 공간이 거의 찼어요 · 두 달 지난 내 예약 {old.length}칸 지우기
          </button>
        )}
        <p className="hint px-1">빈칸을 누르면 예약, 찬 칸을 누르면 내용이 보여요. 파랑 = 내 예약 · 회색 = 다른 선생님 · 옅은 파랑 = 내 시간표 수업(아직 예약 안 함)</p>
      </div>
      {open && (
        <CellSheet
          key={`${open.place}|${open.date}|${open.period}`}
          cell={open}
          rows={rows}
          slots={slots}
          conn={conn}
          classNames={(groups ?? []).map((g) => g.name)}
          initial={lessonAt(open.date, open.period)?.name ?? ''}
          busy={busy}
          readOnly={readOnly}
          err={err}
          onClose={() => setOpen(null)}
          onReserve={(w) => void reserve(w)}
          onRemove={(l) => void remove(l)}
          onEdit={(r, purpose) =>
            void run(async () => {
              await putItem<Booking>(conn, 'book', r.id, { ...r.data, purpose })
              return '내용을 고쳤어요.'
            })
          }
        />
      )}
    </>
  )
}

function CellSheet({ cell, rows, slots, conn, classNames, initial, busy, readOnly, err, onClose, onReserve, onRemove, onEdit }: { cell: Cell; rows: SpaceRow<Booking>[]; slots: number[]; conn: SpaceConn; classNames: string[]; initial: string; busy: boolean; readOnly: boolean; err: string; onClose: () => void; onReserve: (w: Booking[]) => void; onRemove: (l: SpaceRow<Booking>[]) => void; onEdit: (r: SpaceRow<Booking>, purpose: string) => void }) {
  const { place, date, period } = cell
  const here = rows.filter((r) => r.data.place === place && r.data.date === date && r.data.period === period)
  const mine = here.find((r) => r.data.teacher === conn.me)
  const [purpose, setPurpose] = useState((mine?.data.purpose ?? initial).slice(0, 40))
  const [picked, setPicked] = useState([period])
  const [weeks, setWeeks] = useState(1)
  const later = mine ? rows.filter((r) => r.data.teacher === conn.me && r.data.place === place && r.data.period === period && r.data.date >= date && new Date(r.data.date).getUTCDay() === new Date(date).getUTCDay()) : []
  const title = `${place} · ${shortDateLabel(date)} ${slotLabel(period)}`
  const alert = err && (
    <p role="alert" className="font-bold text-danger">
      {err}
    </p>
  )
  const input = (
    <label className="block">
      <span className="mb-1 block text-sm font-bold text-ink-2">반 · 내용</span>
      <input className="field w-full" placeholder="예: 3-2 배구" maxLength={40} value={purpose} onChange={(e) => setPurpose(e.target.value)} />
      <span className="hint mt-1 block">같은 학교 선생님께 보여요. 학생 이름은 적지 마세요.</span>
    </label>
  )

  if (here.length > 0)
    return (
      <BottomSheet title={title} onClose={onClose}>
        <div className="space-y-4">
          {here.map((r) => (
            <div key={r.id} className="rounded-2xl bg-fill px-4 py-3">
              <b className="block text-lg">{r.data.teacher}</b>
              <span className="text-ink-2">{r.data.purpose || '적은 내용 없음'}</span>
            </div>
          ))}
          {mine ? (
            <>
              {input}
              {alert}
              <button type="button" className="btn btn-primary w-full" disabled={busy || readOnly} onClick={() => onEdit(mine, purpose.trim())}>
                내용 고치기
              </button>
              <button type="button" className="btn btn-outline w-full text-danger" disabled={busy || readOnly} onClick={() => onRemove([mine])}>
                이 예약 취소
              </button>
              {later.length > 1 && (
                <button type="button" className="btn btn-ghost w-full text-danger" disabled={busy || readOnly} onClick={() => confirm(`이날부터 같은 요일 · 같은 시간 내 예약 ${later.length}칸을 모두 취소할까요?`) && onRemove(later)}>
                  매주 같은 시간 {later.length}칸 모두 취소
                </button>
              )}
            </>
          ) : (
            <p className="hint">바꾸고 싶으면 예약한 선생님과 이야기해 주세요. 취소는 예약한 선생님만 할 수 있어요.</p>
          )}
        </div>
      </BottomSheet>
    )

  return (
    <BottomSheet title={title} sub={`${conn.me} 이름으로 예약해요`} onClose={onClose}>
      <div className="space-y-4">
        {input}
        {classNames.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="내 수업반 넣기">
            {classNames.map((n) => (
              <button key={n} type="button" className="chip" onClick={() => setPurpose(`${n} `.slice(0, 40))}>
                {n}
              </button>
            ))}
          </div>
        )}
        <div role="group" aria-label="시간">
          <span className="mb-1 block text-sm font-bold text-ink-2">시간 (여러 개 고를 수 있어요)</span>
          <div className="flex flex-wrap gap-2">
            {slots.map((p) => {
              const taken = !!bookingAt(rows, place, date, p)
              return (
                <button key={p} type="button" className="chip disabled:opacity-40" aria-pressed={picked.includes(p)} disabled={taken} onClick={() => setPicked((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p]))}>
                  {slotLabel(p)}
                </button>
              )
            })}
          </div>
        </div>
        <div role="group" aria-label="반복">
          <span className="mb-1 block text-sm font-bold text-ink-2">매주 반복</span>
          <div className="flex flex-wrap gap-2">
            {REPEATS.map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={weeks === n} onClick={() => setWeeks(n)}>
                {n === 1 ? '이번만' : `${n}주`}
              </button>
            ))}
          </div>
          {weeks > 1 && <p className="hint mt-1">{shortDateLabel(addDays(date, 7 * (weeks - 1)))}까지. 이미 찬 칸은 건너뛰어요. 쉬는 날은 나중에 취소해 주세요.</p>}
        </div>
        {alert}
        <button
          type="button"
          className="btn btn-primary w-full"
          disabled={busy || readOnly || picked.length === 0}
          onClick={() => onReserve(Array.from({ length: weeks }, (_, w) => picked.map((p): Booking => ({ place, date: addDays(date, w * 7), period: p, teacher: conn.me, purpose: purpose.trim() }))).flat())}
        >
          {busy ? '예약하는 중…' : `${picked.length * weeks}칸 예약하기`}
        </button>
      </div>
    </BottomSheet>
  )
}
