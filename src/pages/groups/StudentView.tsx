import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import BottomSheet from '../../components/BottomSheet'
import { db } from '../../db/db'
import type { ClassGroup, Student } from '../../db/types'
import type { CheckItem } from '../../lib/checkBoard'
import { shortDateLabel } from '../../lib/dates'
import { memberNo } from '../../lib/groups'
import type { SayAction } from '../../lib/quickSay'
import GroupTimelineView from './GroupTimelineView'

const ATTEND = [
  ['absent', '결석'],
  ['late', '지각'],
  ['early', '조퇴'],
  ['result', '결과'],
] as const

/**
 * 학생별 보기 (2026-12-28, 교사용): 왼쪽 명단(체크하면 여러 명) + 오른쪽 그 학생의 입력 버튼과 누가기록.
 * 명단에는 칭찬(★)만 — 지도 횟수는 학생이 볼 수 있는 자리에 띄우지 않는다. 폰은 명단 → 학생 창.
 */
export default function StudentView({ group, list, items, praise, date, readOnly, wide, onApply, onOpenSheet }: {
  group: ClassGroup
  list: Student[]
  items: CheckItem[]
  praise: (studentId: string) => number
  date: string
  readOnly: boolean
  wide: boolean
  onApply: (studentIds: string[], action: SayAction) => Promise<string>
  onOpenSheet: (students: Student[]) => void
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const [checked, setChecked] = useState<string[]>([])
  const [msg, setMsg] = useState('')
  const all = useLiveQuery(async () => {
    const [records, absences, attendance] = await Promise.all([
      db.records.where('groupId').equals(group.id).toArray(),
      db.absences.where('groupId').equals(group.id).toArray(),
      db.attendance.where('groupId').equals(group.id).toArray(),
    ])
    return { records, absences, attendance }
  }, [group.id])
  const cur = list.find((s) => s.id === picked) ?? (wide ? list[0] : undefined)
  const targets = checked.length ? list.filter((s) => checked.includes(s.id)) : cur ? [cur] : []
  const apply = async (a: SayAction) => setMsg(await onApply(targets.map((s) => s.id), a))
  const mine = <T extends { studentId: string }>(xs: T[] | undefined) => (xs ?? []).filter((x) => x.studentId === cur?.id)
  const n = (xs: unknown[]) => xs.length
  const records = mine(all?.records)
  const absences = mine(all?.absences)
  const attendance = mine(all?.attendance)
  const btn = 'min-h-[44px] rounded-lg px-3 text-sm font-bold lg:min-h-[34px]'

  const input = !readOnly && targets.length > 0 && (
    <div className="space-y-1.5" role="group" aria-label="바로 기록">
      <p className="text-sm font-extrabold">
        {shortDateLabel(date)} · {checked.length ? `체크한 ${checked.length}명에게` : `${cur!.name}에게`} 기록
      </p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => (
          <button key={it.key} type="button" className={`${btn} ${it.type === 'exemplary' ? 'bg-brand-light text-brand' : 'bg-danger-light text-danger'}`} onClick={() => void apply({ kind: 'check', type: it.type, label: it.label })}>
            {it.type === 'exemplary' ? '★' : '▲'} {it.label}
          </button>
        ))}
        {ATTEND.map(([status, label]) => (
          <button key={status} type="button" className={`${btn} bg-fill text-ink`} onClick={() => void apply({ kind: 'attend', status })}>
            {label}
          </button>
        ))}
        <button type="button" className={`${btn} bg-fill text-ink`} onClick={() => onOpenSheet(targets)}>
          견학 · 관찰 메모…
        </button>
      </div>
      {msg && (
        <p className="text-sm font-bold text-ok" role="status">
          {msg}
        </p>
      )}
    </div>
  )

  const detail = cur && (
    <section className="space-y-3" aria-label={`${cur.name} 누가기록`} role="region">
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-bold text-ink-2">
        <span>칭찬 {n(records.filter((r) => r.type === 'exemplary'))}</span>
        <span>지도 {n(records.filter((r) => r.type === 'unprepared'))}</span>
        <span>견학 {n(absences)}</span>
        {ATTEND.map(([st, label]) => {
          const c = n(attendance.filter((a) => a.status === st))
          return c ? <span key={st}>{label} {c}</span> : null
        })}
        <Link to={`/students/${cur.id}`} className="-my-3 inline-flex min-h-[44px] items-center text-brand underline">
          학생 화면
        </Link>
      </p>
      <GroupTimelineView key={cur.id} only={cur} group={group} students={list} records={records} absences={absences} range={['0000-00-00', '9999-99-99']} readOnly={readOnly} />
    </section>
  )

  return (
    <div className="lg:grid lg:h-full lg:grid-cols-[250px_1fr] lg:grid-rows-[minmax(0,1fr)] lg:gap-3">
      <div className="card flex flex-col overflow-hidden p-0">
        <div className="flex items-center gap-2 border-b border-line px-3 py-1.5 text-sm">
          <b className="flex-1">{checked.length ? `${checked.length}명 체크` : `${list.length}명`}</b>
          {!readOnly && (
            <button type="button" className={`${btn} text-brand`} onClick={() => setChecked(checked.length ? [] : list.map((s) => s.id))}>
              {checked.length ? '체크 풀기' : '모두 체크'}
            </button>
          )}
        </div>
        <ul className="min-h-0 flex-1 lg:overflow-y-auto">
          {list.map((s) => {
            const on = wide && s.id === cur?.id
            return (
              <li key={s.id} className={`flex items-center border-b border-line/60 ${on ? 'bg-brand-light' : ''}`}>
                {!readOnly && (
                  <label className="relative grid h-12 w-11 shrink-0 place-items-center lg:h-9 lg:w-9">
                    <input type="checkbox" className="h-5 w-5 lg:h-4 lg:w-4" checked={checked.includes(s.id)} onChange={() => setChecked((c) => (c.includes(s.id) ? c.filter((x) => x !== s.id) : [...c, s.id]))} />
                    <span className="sr-only">{s.name} 함께 기록</span>
                  </label>
                )}
                <button
                  type="button"
                  aria-current={on ? 'true' : undefined}
                  className={`flex min-h-[48px] min-w-0 flex-1 items-center gap-2 pr-3 text-left lg:min-h-[36px] ${readOnly ? 'pl-3' : ''}`}
                  onClick={() => {
                    setMsg('')
                    setPicked(s.id)
                  }}
                >
                  <span className="min-w-6 shrink-0 text-sm font-bold text-ink-3 tabular-nums">{memberNo(group, s)}</span>
                  <b className="min-w-0 flex-1 truncate">{s.name}</b>
                  {praise(s.id) > 0 && <span className="text-xs font-extrabold text-brand tabular-nums">★{praise(s.id)}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      {wide ? (
        <div className="flex min-h-0 flex-col gap-3">
          <div className="card space-y-2 py-3">
            <h2 className="text-lg font-extrabold">
              {cur && memberNo(group, cur)} {cur?.name}
            </h2>
            {input}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto pb-16">{detail}</div>
        </div>
      ) : (
        <>
          {checked.length > 0 && <div className="card sticky bottom-[calc(70px+env(safe-area-inset-bottom))] z-10 mt-2 py-3 shadow-[var(--shadow-float)]">{input}</div>}
          {picked && cur && (
            <BottomSheet title={`${memberNo(group, cur)} ${cur.name}`} sub="학생별 누가기록" onClose={() => setPicked(null)}>
              <div className="space-y-4">
                {input}
                {detail}
              </div>
            </BottomSheet>
          )}
        </>
      )}
    </div>
  )
}
