import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import { db } from '../../db/db'
import { CHECKLIST_PRESETS, formatUnfinishedCopy, unfinishedStudents, type ClassChecklist } from '../../lib/checklist'
import { copyText } from '../../lib/download'
import { shortDateLabel } from '../../lib/dates'
import { memberNo } from '../../lib/groups'
import { useApp } from '../../state/AppContext'
import { useGroups } from '../../state/useGroups'

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `ck-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`)

/**
 * 수업 체크리스트 (Phase B: 수행평가 제출 · 동의서 · 교구 반납 등 마감/미제출 관리 + 미완료 명단 원클릭 복사).
 * ClassGroup.checklists에 저장한다.
 */
export default function ChecklistPage() {
  const { id = '' } = useParams()
  const { readOnly } = useApp()
  const { groups, membersOf } = useGroups(true)
  const group = groups?.find((g) => g.id === id)
  const members = useMemo(() => (group ? membersOf(group) : []), [group, membersOf])

  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  if (!group) return <PageHeader title="수업 체크리스트" back />

  const checklists = group.checklists ?? []
  const current = checklists.find((c) => c.id === activeId) ?? checklists[0] ?? null
  const numberOf = (s: (typeof members)[number]) => memberNo(group, s)

  const save = async (next: ClassChecklist[]) => {
    await db.groups.update(group.id, { checklists: next })
  }

  const createItem = async (itemTitle: string, itemDue?: string) => {
    const clean = itemTitle.trim()
    if (!clean || readOnly) return
    const item: ClassChecklist = {
      id: newId(),
      title: clean,
      dueDate: itemDue?.trim() || undefined,
      doneIds: [],
      createdAt: Date.now(),
    }
    await save([item, ...checklists])
    setActiveId(item.id)
    setTitle('')
    setDueDate('')
  }

  const toggleStudent = async (ck: ClassChecklist, sid: string) => {
    if (readOnly) return
    const exists = ck.doneIds.includes(sid)
    const doneIds = exists ? ck.doneIds.filter((x) => x !== sid) : [...ck.doneIds, sid]
    await save(checklists.map((c) => (c.id === ck.id ? { ...c, doneIds } : c)))
  }

  const setAll = async (ck: ClassChecklist, doneIds: string[]) => {
    if (readOnly) return
    await save(checklists.map((c) => (c.id === ck.id ? { ...c, doneIds } : c)))
  }

  const removeItem = async (ckId: string) => {
    if (readOnly) return
    const next = checklists.filter((c) => c.id !== ckId)
    await save(next)
    setConfirmDeleteId(null)
    if (activeId === ckId) setActiveId(next[0]?.id ?? null)
  }

  const copyUnfinished = async (ck: ClassChecklist) => {
    const un = unfinishedStudents(members, ck.doneIds)
    const text = formatUnfinishedCopy(group.name, ck.title, un, numberOf)
    if (await copyText(text)) {
      setCopiedId(ck.id)
      setTimeout(() => setCopiedId((prev) => (prev === ck.id ? null : prev)), 2000)
    }
  }

  const unCurrent = current ? unfinishedStudents(members, current.doneIds) : []
  const doneCount = current ? members.length - unCurrent.length : 0

  return (
    <>
      <PageHeader title="수업 체크리스트" sub={group.name} back />
      <div className="page space-y-4 pb-10">
        <p className="hint px-1">수행평가 제출 · 동의서 · 교구 반납 여부를 학생별로 체크하고, 미완료 학생 명단을 한 번에 복사해 안내하세요.</p>

        {!readOnly && (
          <section className="card space-y-3">
            <b className="block">새 체크리스트 만들기</b>
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault()
                void createItem(title, dueDate)
              }}
            >
              <input
                className="field min-h-[48px] flex-1"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 배구 수행평가 영상 제출"
                aria-label="체크리스트 제목"
              />
              <input
                type="date"
                className="field min-h-[48px] sm:w-44"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                aria-label="마감일 (선택)"
              />
              <button type="submit" className="btn btn-primary min-h-[48px] px-5" disabled={!title.trim()}>
                추가
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {CHECKLIST_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="min-h-[38px] rounded-full bg-fill px-3.5 text-sm font-bold text-ink-2 active:bg-fill-2"
                  onClick={() => void createItem(preset)}
                >
                  + {preset}
                </button>
              ))}
            </div>
          </section>
        )}

        {checklists.length === 0 ? (
          <section className="card space-y-2 text-center">
            <p className="font-extrabold">아직 체크리스트가 없어요</p>
            <p className="hint">위에서 항목을 추가하거나 자주 쓰는 항목을 눌러 바로 시작하세요.</p>
          </section>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="체크리스트 목록">
              {checklists.map((ck) => {
                const un = unfinishedStudents(members, ck.doneIds).length
                const selected = current?.id === ck.id
                return (
                  <button
                    key={ck.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setActiveId(ck.id)
                      setConfirmDeleteId(null)
                    }}
                    className={`min-h-[44px] rounded-2xl px-3.5 py-2 text-left text-sm font-bold transition-colors ${
                      selected ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-line'
                    }`}
                  >
                    <span>{ck.title}</span>
                    <span className={`ml-1.5 text-xs tabular-nums ${selected ? 'opacity-90' : un === 0 ? 'text-ok' : 'text-ink-3'}`}>
                      {members.length - un}/{members.length}
                    </span>
                  </button>
                )
              })}
            </div>

            {current && (
              <section className="card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold">{current.title}</h2>
                    <p className="hint">
                      완료 <b className="text-ok tabular-nums">{doneCount}</b> / {members.length}명
                      {' · '}
                      <b className={unCurrent.length ? 'text-danger' : 'text-ok'}>
                        {unCurrent.length ? `미완료 ${unCurrent.length}명` : '전원 완료'}
                      </b>
                      {current.dueDate ? ` · 마감 ${shortDateLabel(current.dueDate)}` : ''}
                    </p>
                  </div>
                  {!readOnly && (
                    <button
                      type="button"
                      className={`btn min-h-[40px] px-3 text-sm ${confirmDeleteId === current.id ? 'btn-danger' : 'btn-ghost text-ink-3'}`}
                      onClick={() => (confirmDeleteId === current.id ? void removeItem(current.id) : setConfirmDeleteId(current.id))}
                    >
                      <Icon name="trash" size={16} /> {confirmDeleteId === current.id ? '정말 삭제' : '삭제'}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary min-h-[46px] flex-[1.6] text-sm" onClick={() => void copyUnfinished(current)}>
                    <Icon name="copy" size={16} /> {copiedId === current.id ? '미완료 명단 복사했어요' : `미완료 ${unCurrent.length}명 명단 복사`}
                  </button>
                  {!readOnly && (
                    <>
                      <button type="button" className="btn btn-soft min-h-[46px] flex-1 text-sm" onClick={() => void setAll(current, members.map((m) => m.id))}>
                        모두 완료
                      </button>
                      <button type="button" className="btn btn-soft min-h-[46px] flex-1 text-sm" onClick={() => void setAll(current, [])}>
                        초기화
                      </button>
                    </>
                  )}
                </div>

                <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-6 md:grid-cols-7" aria-label={`${current.title} 학생별 체크`}>
                  {members.map((s) => {
                    const done = current.doneIds.includes(s.id)
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          disabled={readOnly}
                          aria-pressed={done}
                          onClick={() => void toggleStudent(current, s.id)}
                          className={`flex min-h-[60px] w-full flex-col items-center justify-center rounded-2xl px-0.5 transition-[transform,background-color] active:scale-95 ${
                            done ? 'bg-brand text-white' : 'bg-fill text-ink'
                          }`}
                        >
                          <span className={`leading-none font-extrabold tabular-nums ${group.kind === 'elective' ? 'text-[0.9rem]' : 'text-[1.15rem]'}`}>
                            {numberOf(s)}
                          </span>
                          <span className="mt-1 w-full truncate text-center text-[0.74rem] leading-tight font-semibold">{s.name}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </>
  )
}
