import { useMemo, useState } from 'react'
import BottomSheet from '../../components/BottomSheet'
import Icon from '../../components/Icon'
import { db } from '../../db/db'
import { setAttendance } from '../../db/attendanceRepo'
import { addAbsences, type UndoToken } from '../../db/recordsRepo'
import type { ClassGroup, Student } from '../../db/types'
import { formatMissingRollCallCopy, rollCallStats } from '../../lib/checklist'
import { copyText } from '../../lib/download'
import { memberNo } from '../../lib/groups'
import { useApp } from '../../state/AppContext'

interface Props {
  group: ClassGroup
  students: Student[]
  date: string
  period?: number
  readOnly: boolean
  onClose: () => void
  onRecorded: (token: UndoToken, message: string) => void
}

const storageKey = (groupId: string, date: string) => `pe.rollcall:${groupId}:${date}`

function loadChecked(groupId: string, date: string): string[] {
  try {
    const raw = sessionStorage.getItem(storageKey(groupId, date))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function saveChecked(groupId: string, date: string, ids: string[]) {
  try {
    sessionStorage.setItem(storageKey(groupId, date), JSON.stringify(ids))
  } catch {
    /* 무시 */
  }
}

/**
 * 간편 인원점검 (야외·이동수업 원터치 점호, 스쿨보드 벤치마킹 Phase B).
 * 번호판을 눌러 확인된 학생을 초록색으로 체크하고, 미확인 명단을 복사하거나 바로 결석·견학으로 기록한다.
 */
export default function RollCallSheet({ group, students, date, period, readOnly, onClose, onRecorded }: Props) {
  const { settings } = useApp()
  const [checkedIds, setCheckedIds] = useState<string[]>(() => loadChecked(group.id, date))
  const [copied, setCopied] = useState(false)
  const [confirmKind, setConfirmKind] = useState<'absent' | 'absence' | null>(null)
  const [busy, setBusy] = useState(false)

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds])
  const stats = useMemo(() => rollCallStats(students, checkedIds), [students, checkedIds])
  const numberOf = (s: Student) => memberNo(group, s)

  const update = (next: string[]) => {
    setCheckedIds(next)
    saveChecked(group.id, date, next)
    setConfirmKind(null)
  }

  const toggle = (sid: string) => {
    const next = checkedSet.has(sid) ? checkedIds.filter((x) => x !== sid) : [...checkedIds, sid]
    update(next)
  }

  const copyMissing = async () => {
    const text = formatMissingRollCallCopy(group.name, date, stats.missing, numberOf)
    if (await copyText(text)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const applyMissing = async (kind: 'absent' | 'absence') => {
    if (busy || readOnly || stats.missing.length === 0) return
    setBusy(true)
    try {
      const ids = stats.missing.map((s) => s.id)
      const base = { schoolYear: settings.schoolYear, groupId: group.id, date, period }
      if (kind === 'absent') {
        for (const studentId of ids) {
          await setAttendance(db, { ...base, studentId }, 'absent')
        }
        onClose()
      } else {
        const r = await addAbsences(db, { ...base, studentIds: ids, reason: '기타' })
        onClose()
        onRecorded({ recordIds: [], absenceIds: r.added, absenceBefore: r.updated }, `미확인 ${ids.length}명 견학 기록`)
      }
    } finally {
      setBusy(false)
    }
  }

  const pct = stats.total ? Math.round((stats.checkedCount / stats.total) * 100) : 0

  return (
    <BottomSheet title="간편 인원점검" sub={`${group.name} · 확인한 학생을 눌러 체크하세요`} onClose={onClose}>
      <div className="space-y-3">
        <section className="rounded-2xl bg-fill p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-ink">
              확인 <b className="text-ok tabular-nums">{stats.checkedCount}</b> / {stats.total}명
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${stats.missingCount ? 'bg-danger-light text-danger' : 'bg-ok-light text-ok'}`}>
              {stats.missingCount ? `미확인 ${stats.missingCount}명` : '전원 확인 완료'}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-fill-2" aria-hidden>
            <div className="h-full rounded-full bg-ok transition-[width] duration-200" style={{ width: `${pct}%` }} />
          </div>
          {stats.missingCount > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {stats.missing.slice(0, 10).map((s) => (
                <span key={s.id} className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-ink-2 ring-1 ring-line">
                  {numberOf(s)} {s.name}
                </span>
              ))}
              {stats.missingCount > 10 && <span className="px-1 text-xs font-bold text-ink-3">외 {stats.missingCount - 10}명</span>}
            </div>
          )}
        </section>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-soft min-h-[44px] flex-1 text-sm" onClick={() => update(students.map((s) => s.id))}>
            모두 확인
          </button>
          <button type="button" className="btn btn-soft min-h-[44px] flex-1 text-sm" onClick={() => update([])}>
            초기화
          </button>
          <button type="button" className="btn btn-outline min-h-[44px] flex-[1.4] text-sm" onClick={() => void copyMissing()}>
            <Icon name="copy" size={16} /> {copied ? '복사했어요' : '미확인 복사'}
          </button>
        </div>

        <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-6" aria-label="인원점검 번호판">
          {students.map((s) => {
            const ok = checkedSet.has(s.id)
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={ok}
                  onClick={() => toggle(s.id)}
                  className={`flex min-h-[58px] w-full flex-col items-center justify-center rounded-2xl px-0.5 transition-[transform,background-color] active:scale-95 ${
                    ok ? 'bg-ok text-white' : 'bg-white text-ink ring-1 ring-line'
                  }`}
                >
                  <span className={`leading-none font-extrabold tabular-nums ${group.kind === 'elective' ? 'text-[0.9rem]' : 'text-[1.15rem]'}`}>{numberOf(s)}</span>
                  <span className="mt-1 w-full truncate text-center text-[0.72rem] leading-tight font-semibold">{s.name}</span>
                </button>
              </li>
            )
          })}
        </ul>

        {!readOnly && stats.missingCount > 0 && (
          <section className="space-y-2 border-t border-line pt-3">
            {confirmKind ? (
              <div className="space-y-2 rounded-2xl bg-caution-light p-3">
                <p className="text-sm font-extrabold text-caution">
                  미확인 {stats.missingCount}명을 오늘 {confirmKind === 'absent' ? '결석(출결)' : '견학(기타)'}으로 기록할까요?
                </p>
                <div className="flex gap-2">
                  <button type="button" className="btn btn-soft flex-1 bg-white" onClick={() => setConfirmKind(null)}>
                    취소
                  </button>
                  <button type="button" className="btn btn-primary flex-[1.5]" disabled={busy} onClick={() => void applyMissing(confirmKind)}>
                    네, 기록할게요
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-danger-soft min-h-[48px] text-sm" onClick={() => setConfirmKind('absent')}>
                  미확인 {stats.missingCount}명 결석 기록
                </button>
                <button type="button" className="btn btn-soft min-h-[48px] text-sm" onClick={() => setConfirmKind('absence')}>
                  미확인 {stats.missingCount}명 견학 기록
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </BottomSheet>
  )
}
