import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import Masked from '../../components/Masked'
import { db } from '../../db/db'
import { toggleMark } from '../../db/seteukRepo'
import type { Absence, ClassGroup, ClassRecord, Student } from '../../db/types'
import { shortDateLabel } from '../../lib/dates'
import { memberNo } from '../../lib/groups'
import { buildTimeline, filterTimeline, TIMELINE_KIND_LABEL, type TimelineItem, type TimelineKind } from '../../lib/timeline'

const KIND_BADGE: Record<TimelineKind, string> = {
  exemplary: 'bg-brand-light text-brand',
  unprepared: 'bg-danger-light text-danger',
  observation: 'bg-ok-light text-ok',
  captain: 'bg-brand-light text-brand',
  absence: 'bg-fill-2 text-ink-3',
}

interface Props {
  group: ClassGroup
  students: Student[]
  records: ClassRecord[]
  absences: Absence[]
  range: [string, string]
  readOnly: boolean
  /** 학생별 보기: 이 학생 것만 (찾기 · 학생 고르기 칸 없이) */
  only?: Student
}

/** 수업반 통합 누가기록 타임라인 · 검색: 기간 · 유형 · 학생 · 키워드 · 검색어로 즉시 조회하고 세특 중요(★) 지정 */
export default function GroupTimelineView({ group, students, records, absences, range, readOnly, only }: Props) {
  const keywords = useLiveQuery(() => db.keywords.toArray(), []) ?? []
  const drafts = useLiveQuery(() => db.seteukDrafts.where('groupId').equals(group.id).toArray(), [group.id]) ?? []
  const importantByStudent = useMemo(() => new Map(drafts.map((d) => [d.studentId, new Set(d.important ?? [])])), [drafts])

  const [kind, setKind] = useState<TimelineKind | 'all'>('all')
  const [studentId, setStudentId] = useState('')
  const [keywordId, setKeywordId] = useState('')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(80)
  const [editId, setEditId] = useState<string | null>(null)
  const [editNote, setEditNote] = useState('')

  const allItems = useMemo(
    () => buildTimeline(records, absences, students, keywords, (s) => memberNo(group, s)),
    [records, absences, students, keywords, group],
  )
  const inPeriod = useMemo(() => filterTimeline(allItems, { range }), [allItems, range])
  const filtered = useMemo(
    () => filterTimeline(inPeriod, { kind, studentId: studentId || undefined, keywordId: keywordId || undefined, query }),
    [inPeriod, kind, studentId, keywordId, query],
  )

  const kindCounts = useMemo(() => {
    const c: Record<TimelineKind | 'all', number> = { all: inPeriod.length, exemplary: 0, unprepared: 0, observation: 0, captain: 0, absence: 0 }
    for (const x of inPeriod) c[x.kind]++
    return c
  }, [inPeriod])

  // 기간 내 실제 쓰인 키워드만 선택지에 보여 준다
  const usedKeywords = useMemo(() => {
    const ids = new Set(inPeriod.flatMap((x) => x.keywordIds))
    return keywords.filter((k) => ids.has(k.id)).sort((a, b) => a.sortOrder - b.sortOrder)
  }, [inPeriod, keywords])

  // 날짜별로 묶어 타임라인처럼 표시
  const visible = filtered.slice(0, limit)
  const byDate = useMemo(() => {
    const map = new Map<string, TimelineItem[]>()
    for (const item of visible) {
      const list = map.get(item.date) ?? []
      list.push(item)
      map.set(item.date, list)
    }
    return [...map.entries()]
  }, [visible])

  const saveEdit = async (item: TimelineItem) => {
    await db.records.update(item.rawId, { note: editNote.trim() || undefined, updatedAt: Date.now() })
    setEditId(null)
  }

  const removeItem = async (item: TimelineItem) => {
    if (!confirm(`${shortDateLabel(item.date)} ${item.studentName}의 ${TIMELINE_KIND_LABEL[item.kind]} 기록을 지울까요?`)) return
    if (item.source === 'record') await db.records.delete(item.rawId)
    else await db.absences.delete(item.rawId)
  }

  return (
    <div className="space-y-3">
      <section className={only ? '' : 'card space-y-2.5'}>
        {!only && (
        <div className="relative flex items-center">
          <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 text-ink-3" />
          <input
            type="search"
            className="field pl-10 pr-10 text-sm"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(80)
            }}
            placeholder="이름 · 번호 · 종목 · 관찰 메모 · 키워드 검색"
            aria-label="누가기록 검색"
          />
          {query && (
            <button type="button" className="absolute right-2 grid h-8 w-8 place-items-center text-ink-3" aria-label="검색어 지우기" onClick={() => setQuery('')}>
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
        )}

        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="기록 유형">
          {(['all', 'exemplary', 'unprepared', 'observation', 'captain', 'absence'] as const).filter((k) => !only || k === 'all' || kindCounts[k] > 0 || kind === k).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              className={`chip min-h-[44px] px-2.5 text-xs lg:min-h-[36px] ${kindCounts[k] === 0 && k !== 'all' ? 'opacity-50' : ''}`}
              onClick={() => setKind(k)}
            >
              {k === 'all' ? '전체' : TIMELINE_KIND_LABEL[k]} <span className="tabular-nums">{kindCounts[k]}</span>
            </button>
          ))}
        </div>

        {!only && (
        <>
        <div className="grid grid-cols-2 gap-2">
          <select className="field h-11 min-h-0 py-0 text-sm" aria-label="학생으로 걸러 보기" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">학생 전체 ({students.length}명)</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {memberNo(group, s)} {s.name}
              </option>
            ))}
          </select>
          <select className="field h-11 min-h-0 py-0 text-sm" aria-label="키워드로 걸러 보기" value={keywordId} onChange={(e) => setKeywordId(e.target.value)} disabled={usedKeywords.length === 0}>
            <option value="">{usedKeywords.length ? `키워드 전체 (${usedKeywords.length})` : '키워드 없음'}</option>
            {usedKeywords.map((k) => (
              <option key={k.id} value={k.id}>
                #{k.label}
              </option>
            ))}
          </select>
        </div>

        <p className="hint">
          검색 결과 <b className="tabular-nums">{filtered.length}건</b> · ★를 누르면 [세특 쓰기]에서 중요 근거로 바로 올라가요.
        </p>
        </>
        )}
      </section>

      {byDate.length === 0 ? (
        <section className="card py-10 text-center text-ink-3">
          <p className="font-bold">조건에 맞는 누가기록이 없어요.</p>
          {(query || kind !== 'all' || studentId || keywordId) && (
            <button
              type="button"
              className="btn btn-soft mt-3"
              onClick={() => {
                setQuery('')
                setKind('all')
                setStudentId('')
                setKeywordId('')
              }}
            >
              필터 초기화
            </button>
          )}
        </section>
      ) : (
        <div className="space-y-3">
          {byDate.map(([date, list]) => (
            <section key={date} className="card overflow-hidden p-0">
              <div className="flex items-center justify-between border-b border-line bg-fill/60 px-4 py-2">
                <h3 className="text-sm font-extrabold tabular-nums">{shortDateLabel(date)}</h3>
                <span className="text-xs font-bold text-ink-3 tabular-nums">{list.length}건</span>
              </div>
              <ul className="divide-y divide-line">
                {list.map((item) => {
                  const starred = importantByStudent.get(item.studentId)?.has(item.rawId) ?? false
                  const editing = editId === item.id
                  return (
                    <li key={item.id} className="space-y-1.5 px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!only && (
                          <Link to={`/students/${item.studentId}`} className="font-extrabold hover:underline">
                            <span className="mr-1 tabular-nums">{item.studentNo}</span>
                            {item.studentName}
                          </Link>
                        )}
                        <span className={`badge ${KIND_BADGE[item.kind]}`}>
                          {TIMELINE_KIND_LABEL[item.kind]}
                          {item.category && item.category !== TIMELINE_KIND_LABEL[item.kind] ? ` · ${item.category}` : ''}
                        </span>
                        {item.period && <span className="text-xs font-bold text-ink-3">{item.period}교시</span>}

                        <div className="ml-auto flex items-center gap-1">
                          {item.canStar && !readOnly && (
                            <button
                              type="button"
                              aria-pressed={starred}
                              aria-label={`${item.studentName} 세특 중요 근거`}
                              title={starred ? '세특 중요 근거 해제' : '세특 중요 근거로 지정'}
                              className={`min-h-[44px] rounded-lg lg:min-h-[34px] px-2 text-xs font-extrabold ${starred ? 'bg-brand text-white' : 'bg-fill text-ink-2'}`}
                              onClick={() => void toggleMark(db, { schoolYear: group.schoolYear, groupId: group.id, studentId: item.studentId }, 'important', item.rawId)}
                            >
                              {starred ? '★ 세특 중요' : '☆ 중요'}
                            </button>
                          )}
                          {item.source === 'record' && !readOnly && !editing && (
                            <button
                              type="button"
                              className="min-h-[44px] rounded-lg lg:min-h-[34px] px-2 text-xs font-bold text-ink-3 hover:bg-fill"
                              onClick={() => {
                                setEditId(item.id)
                                setEditNote(item.note ?? '')
                              }}
                            >
                              메모
                            </button>
                          )}
                          {!readOnly && (
                            <button type="button" className="min-h-[44px] rounded-lg lg:min-h-[34px] px-2 text-xs font-bold text-ink-3 hover:bg-fill" onClick={() => void removeItem(item)}>
                              지우기
                            </button>
                          )}
                        </div>
                      </div>

                      {editing ? (
                        <div className="flex gap-1.5 pt-1">
                          <input className="field h-10 min-h-0 flex-1 py-0 text-sm" value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="관찰 메모 입력" autoFocus />
                          <button type="button" className="btn btn-primary min-h-[40px] px-3 text-sm" onClick={() => void saveEdit(item)}>
                            저장
                          </button>
                          <button type="button" className="btn btn-soft min-h-[40px] px-3 text-sm" onClick={() => setEditId(null)}>
                            취소
                          </button>
                        </div>
                      ) : (
                        <>
                          {item.note && <p className="text-sm leading-relaxed text-ink">{item.note}</p>}
                          {item.maskedDetail && (
                            <div className="text-sm">
                              <Masked text={item.maskedDetail} />
                            </div>
                          )}
                        </>
                      )}

                      {item.keywordLabels.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.keywordLabels.map((kw) => (
                            <span key={kw} className="rounded-full bg-fill px-2 py-0.5 text-xs font-bold text-ink-2">
                              #{kw}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          {filtered.length > visible.length && (
            <button type="button" className="btn btn-soft w-full" onClick={() => setLimit((n) => n + 80)}>
              더 보기 ({visible.length}/{filtered.length}건)
            </button>
          )}
        </div>
      )}
    </div>
  )
}
