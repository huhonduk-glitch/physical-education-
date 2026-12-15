import { useLiveQuery } from 'dexie-react-hooks'
import FirstTip from '../components/FirstTip'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Collapse from '../components/Collapse'
import GroupPicker from '../components/GroupPicker'
import Icon from '../components/Icon'
import PageHeader from '../components/PageHeader'
import { db } from '../db/db'
import { loadGroupBasis } from '../db/seteukLevelRepo'
import { applyAi } from '../db/seteukRepo'
import type { SeteukDraft } from '../db/types'
import { AiError, draftPrompt, runAi } from '../lib/aiPolish'
import { copyText, saveXlsx } from '../lib/download'
import { memberNo, readLastGroup } from '../lib/groups'
import { countText } from '../lib/seteukCheck'
import { assignLevels, frameFor, frameInstruction, levelScores } from '../lib/seteukLevel'
import { runLocalReview, summarizeClassReview, type ReviewIssue } from '../lib/seteukReview'
import { analyzeClassSimilarity } from '../lib/seteukSimilarity'
import { REVIEW_CATEGORY_META, REVIEW_CATEGORY_ORDER } from '../data/seteukGuidelines'
import { useApp } from '../state/AppContext'
import { useGroups } from '../state/useGroups'
import AiSetupCard, { aiSettingsOf } from './seteuk/AiSetupCard'
import GuidelineGuideSheet from './seteuk/GuidelineGuideSheet'
import LevelSheet from './seteuk/LevelSheet'
import SeteukEditor from './seteuk/SeteukEditor'
import ObservePasteSheet from './seteuk/ObservePasteSheet'
import { aiEvidence, basisKeyFor, LEVEL_TONE } from './seteuk/seteukShared'

/**
 * 세특 쓰기 (6-5 ③ + 6-7 수준별): ① 수준 나누기(수행평가 · 칭찬·관찰 · PAPS · 지도) → ② 학생마다 수준 틀로 초안
 * → 선생님이 고침 → (선택) AI 초안 · 다듬기(이름 가림) → 다시 고치고 확인 → 확정 → 복사 · 엑셀.
 * 기재요령(2026 고등학교) 총칙 5-다: AI 생성 글을 그대로 입력 금지, 윤문 보조는 최종 입력 전 확인.
 */
const RULES_SEEN = 'pelog.seteukRulesSeen'
type StatusFilter = 'all' | 'empty' | 'thin' | 'ai' | 'warn' | 'confirmed'

function useIsDesktop(): boolean {
  const [desktop, setDesktop] = useState(() => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1024px)').matches : false))
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => setDesktop(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return desktop
}

export default function SeteukWritePage() {
  const { settings, standards, readOnly } = useApp()
  // 기재요령 AI 규정: 처음 한 번만 펼쳐 보여 주고, 다음부터는 접어 둔다(눌러서 다시 볼 수 있음)
  const [rulesFirst] = useState(() => {
    try {
      return !localStorage.getItem(RULES_SEEN)
    } catch {
      return true
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(RULES_SEEN, '1')
    } catch {
      /* 무시 */
    }
  }, [])
  const [sp, setSp] = useSearchParams()
  const { groups, membersOf } = useGroups()
  const want = sp.get('g') ?? readLastGroup()
  const group = groups?.find((g) => g.id === want) ?? groups?.[0] ?? null
  const members = useMemo(() => (group ? membersOf(group).filter((s) => s.status === '재학') : []), [group, membersOf])
  const drafts = useLiveQuery(() => (group ? db.seteukDrafts.where('groupId').equals(group.id).toArray() : []), [group?.id])
  const byStudent = useMemo(() => new Map((drafts ?? []).map((d) => [d.studentId, d])), [drafts])
  const basis = useLiveQuery(
    () => (group ? loadGroupBasis(db, group, members, { schoolYear: settings.schoolYear, standards, schoolLevel: settings.schoolLevel, flexMode: settings.papsFlexMode }) : []),
    [group?.id, members, settings.schoolYear, standards, settings.schoolLevel, settings.papsFlexMode],
  )
  const count = settings.seteukLevelCount
  const scoreList = useMemo(() => levelScores((basis ?? []).map((b) => b.signals), settings.seteukWeights), [basis, settings.seteukWeights])
  const scores = useMemo(() => new Map(scoreList.map((s) => [s.studentId, s])), [scoreList])
  const auto = useMemo(() => assignLevels(scoreList, count), [scoreList, count])
  const levelOf = (id: string) => Math.min(count, byStudent.get(id)?.level ?? auto.get(id) ?? 1)
  const names = useMemo(() => members.map((s) => s.name), [members])

  const [openId, setOpenId] = useState<string | null>(null)
  const [levelSheet, setLevelSheet] = useState(false)
  const [pasteObs, setPasteObs] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [filter, setFilter] = useState<number | 0>(0)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [msg, setMsg] = useState('')
  const isDesktop = useIsDesktop()

  const similarity = useMemo(
    () =>
      group
        ? analyzeClassSimilarity(
            members.map((s) => ({
              id: s.id,
              label: `${memberNo(group, s)} ${s.name}`,
              text: byStudent.get(s.id)?.text ?? '',
            })),
          )
        : { pairs: [], byStudent: new Map(), repeated: [] },
    [group, members, byStudent],
  )

  // 학생별 8개 영역 오프라인 정밀 점검 (기재 금지 · 유의어 · 맞춤법 · 문체 · 형식 · 분량 · 중복 · 유사도)
  const issuesByStudent = useMemo(() => {
    const map = new Map<string, ReviewIssue[]>()
    for (const s of members) {
      const t = byStudent.get(s.id)?.text ?? ''
      if (!t.trim()) continue
      const f = frameFor(levelOf(s.id), count, settings.seteukFrames)
      map.set(
        s.id,
        runLocalReview(t, {
          schoolName: settings.schoolName,
          subject: group?.subject || undefined,
          minBytes: f.minBytes,
          maxBytes: f.maxBytes,
          similarMatches: similarity.byStudent.get(s.id),
          studentName: s.name,
          classNames: names,
        }),
      )
    }
    return map
  }, [members, byStudent, settings.schoolName, settings.seteukFrames, group?.subject, count, similarity, auto, names])

  const writtenIds = useMemo(() => members.filter((s) => !!(byStudent.get(s.id)?.text ?? '').trim()).map((s) => s.id), [members, byStudent])
  const classReview = useMemo(() => summarizeClassReview(issuesByStudent, writtenIds), [issuesByStudent, writtenIds])

  const hasWarn = (id: string) => {
    const list = issuesByStudent.get(id) ?? []
    return list.some((i) => i.severity === 'error' || i.severity === 'warn')
  }

  const matchesStatus = (id: string, st: StatusFilter) => {
    const d = byStudent.get(id)
    if (st === 'all') return true
    if (st === 'empty') return !d?.text.trim()
    if (st === 'thin') return !!scores.get(id)?.thin
    if (st === 'ai') return !!(d?.aiUsed && d.status !== 'confirmed')
    if (st === 'warn') return hasWarn(id)
    if (st === 'confirmed') return d?.status === 'confirmed'
    return true
  }

  const confirmed = members.filter((s) => byStudent.get(s.id)?.status === 'confirmed')
  const levelMembers = members.filter((s) => !filter || levelOf(s.id) === filter)
  const shown = levelMembers.filter((s) => matchesStatus(s.id, statusFilter))
  const statusCounts: Record<StatusFilter, number> = {
    all: levelMembers.length,
    empty: levelMembers.filter((s) => matchesStatus(s.id, 'empty')).length,
    thin: levelMembers.filter((s) => matchesStatus(s.id, 'thin')).length,
    ai: levelMembers.filter((s) => matchesStatus(s.id, 'ai')).length,
    warn: levelMembers.filter((s) => matchesStatus(s.id, 'warn')).length,
    confirmed: levelMembers.filter((s) => matchesStatus(s.id, 'confirmed')).length,
  }
  const dist = Array.from({ length: count }, (_, i) => count - i).map((k) => ({ k, n: members.filter((s) => levelOf(s.id) === k).length }))
  const thin = scoreList.filter((s) => s.thin).length

  // PC 2단 모드에서 선택된 학생(없으면 현재 목록 첫 학생), 이전/다음 이동 및 Alt+↑/↓ 단축키
  const activeId = openId && members.some((s) => s.id === openId) ? openId : isDesktop ? (shown[0]?.id ?? null) : null
  const activeIdx = activeId ? shown.findIndex((s) => s.id === activeId) : -1
  const goPrev = activeIdx > 0 ? () => setOpenId(shown[activeIdx - 1].id) : undefined
  const goNext = activeIdx >= 0 && activeIdx < shown.length - 1 ? () => setOpenId(shown[activeIdx + 1].id) : undefined
  const posLabel = activeIdx >= 0 ? `${activeIdx + 1} / ${shown.length}` : undefined

  useEffect(() => {
    if (!activeId) return
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === 'ArrowUp' && goPrev) {
        e.preventDefault()
        goPrev()
      } else if (e.key === 'ArrowDown' && goNext) {
        e.preventDefault()
        goNext()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeId, goPrev, goNext])

  // 여러 명 AI 초안 (살핌의 '여러 학생 한 번에 + 공통 요청'을 참고): 빈칸 · 초안 학생만, 한 명씩 차례로
  const ai$ = aiSettingsOf(settings)
  const aiReady = ai$.provider === 'claude' ? !!ai$.claudeApiKey : ai$.provider === 'openrouter' ? !!(ai$.openrouterApiKey && ai$.openrouterModel) : false
  const [pick, setPick] = useState<Set<string>>(new Set())
  const [batchReq, setBatchReq] = useState('')
  const [batch, setBatch] = useState<{ done: number; total: number; fail: number } | null>(null)
  const stop = useRef(false)
  const runBatch = async () => {
    if (!group || !basis) return
    const list = basis.filter((b) => pick.has(b.student.id))
    stop.current = false
    let fail = 0
    setBatch({ done: 0, total: list.length, fail })
    for (const [i, b] of list.entries()) {
      if (stop.current) break
      const d = byStudent.get(b.student.id)
      const ev = aiEvidence(b, { important: d?.important ?? [], excluded: d?.excluded ?? [], names })
      if (ev.length) {
        try {
          const r = await runAi(ai$, draftPrompt({ evidence: ev, subject: group.subject || undefined, styleExamples: ai$.styleExamples, frame: frameInstruction(frameFor(levelOf(b.student.id), count, settings.seteukFrames)), request: batchReq }))
          await applyAi(db, { schoolYear: settings.schoolYear, groupId: group.id, studentId: b.student.id }, r.text, basisKeyFor(b, d?.excluded ?? []))
        } catch (e) {
          fail++
          if (e instanceof AiError && /키|크레딧|권한/.test(e.message)) {
            setMsg(e.message)
            break
          }
        }
      } else fail++
      setBatch({ done: i + 1, total: list.length, fail })
    }
    setPick(new Set())
    setBatch(null)
    setMsg((m) => m || `AI 초안을 넣었어요${fail ? ` (못 한 학생 ${fail}명 — 근거가 없거나 요청이 실패했어요)` : ''}. 학생마다 열어 선생님 문장으로 고친 뒤 확정해 주세요.`)
  }

  const exportXlsx = async () => {
    if (!group) return
    await saveXlsx(`세특_${group.name.replace(/\s+/g, '')}_${settings.schoolYear}.xlsx`, [
      {
        name: '세특',
        rows: [
          ['번호', '학번', '이름', '세부능력 및 특기사항', '글자 수', '바이트'],
          ...confirmed.map((s) => {
            const t = byStudent.get(s.id)!.confirmedText ?? ''
            const c = countText(t)
            return [memberNo(group, s), s.studentCode, s.name, t, c.chars, c.bytes]
          }),
        ],
        widths: [5, 8, 8, 90, 7, 7],
      },
    ])
  }
  const copyAll = async () => {
    if (!group) return
    const ok = await copyText(confirmed.map((s) => `${memberNo(group, s)} ${s.name}\n${byStudent.get(s.id)!.confirmedText ?? ''}`).join('\n\n'))
    setMsg(ok ? `확정한 ${confirmed.length}명의 글을 복사했어요.` : '복사하지 못했어요. 엑셀로 받아 주세요.')
  }

  const activeBasis = basis?.find((b) => b.student.id === activeId)
  const statusChips: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: '전체' },
    { id: 'empty', label: '빈칸' },
    { id: 'thin', label: '근거 부족' },
    { id: 'ai', label: 'AI 고쳐쓰기' },
    { id: 'warn', label: '경고·유사' },
    { id: 'confirmed', label: '확정' },
  ]

  return (
    <>
      <PageHeader
        wide="xl"
        title="세특 쓰기"
        sub={group?.name}
        back
        right={
          <div className="flex items-center gap-1.5">
            <button type="button" className="btn btn-soft text-sm" onClick={() => setGuideOpen(true)}>
              <Icon name="book" size={18} /> 기재요령 사전
            </button>
            <button type="button" className="btn btn-soft" onClick={exportXlsx} disabled={!confirmed.length} aria-label="확정한 글 엑셀로 받기">
              <Icon name="download" />
            </button>
          </div>
        }
      />
      <div className="page lg:max-w-[72rem] space-y-4 pb-8">
        <FirstTip id="seteuk" manual="seteuk">
          ① [수준 정하기]로 학생을 나누고 → ② 학생을 눌러 기록으로 틀 초안을 넣고 → ③ 선생님 문장으로 고친 뒤 확인 4개를 체크하면 확정돼요. AI 글을 고치지 않고 그대로 두면 확정되지 않아요(기재요령 5-다).
        </FirstTip>
        {groups && groups.length > 1 && <GroupPicker groups={groups} value={group?.id ?? null} onChange={(g) => setSp({ g }, { replace: true })} />}

        <Collapse title="기재요령 AI 규정 (꼭 읽어 주세요)" sub="AI 글을 그대로 입력하면 안 돼요" defaultOpen={rulesFirst && !settings.claudeApiKey && !settings.openrouterApiKey}>
          <div className="space-y-2 text-sm text-ink-2">
            <p>
              <b>2026학년도 학교생활기록부 기재요령(고등학교) 총칙 5-다</b>: &ldquo;AI를 활용하여 생성한 자료를 학교생활기록부의 서술형 항목에 그대로 입력하는 행위&rdquo;는 금지돼요. 윤문 등 보조로 쓸 때는 최종 입력 전에 허위·과장 여부와 기재요령 유의사항을 꼭 확인해야 해요.
            </p>
            <p>그래서 이 화면은 ① 수준 나누기 → ② 선생님 기록으로 수준 틀 초안 → ③ 선생님이 고쳐 씀 → ④ (선택) AI 초안 · 다듬기 → ⑤ 다시 선생님이 고치고 확인 4개 체크 → 확정 순서로만 확정돼요. AI 글을 한 글자도 안 고치면 확정할 수 없어요.</p>
            <p>[AI 초안] · [AI로 다듬기]를 누르면 그 학생의 <b>과목 · 근거 기록 또는 초안</b>이 고른 AI 회사로 보내져요. 학생 이름은 &lsquo;학생&rsquo;으로 가리고, 수준 · 점수는 보내지 않아요. 학교·교육청 개인정보 지침을 먼저 확인해 주세요.</p>
            <p className="font-bold text-danger">AI 도움을 받아 쓴 생기부의 책임은 작성한 선생님 본인에게 있어요.</p>
            <Link to="/seteuk/ai-guide" className="btn btn-soft w-full">
              <Icon name="info" /> AI 연결 방법 · 주의사항 자세히 보기
            </Link>
          </div>
        </Collapse>

        <AiSetupCard readOnly={readOnly} />

        {group && members.length > 0 && (
          <section className="card space-y-3">
            <div className="flex items-center gap-2">
              <p className="card-title flex-1">① 수준 나누기 · {count}수준</p>
              <button type="button" className="btn btn-primary" onClick={() => setLevelSheet(true)} disabled={!basis}>
                수준 정하기
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="수준으로 보기">
              <button type="button" role="radio" aria-checked={filter === 0} className="chip" onClick={() => setFilter(0)}>
                전체 {members.length}
              </button>
              {dist.map(({ k, n }) => (
                <button key={k} type="button" role="radio" aria-checked={filter === k} className="chip" onClick={() => setFilter(k)}>
                  <b className={LEVEL_TONE(k, count)}>{k}</b> {frameFor(k, count, settings.seteukFrames).name} {n}
                </button>
              ))}
            </div>
            <p className="hint">
              수행평가 · 칭찬·관찰 · PAPS · 지도 기록으로 반 안에서 나눈 <b>제안</b>이에요. 수준마다 글 분량과 짜임이 달라요.
              {thin > 0 && <b className="text-caution"> 근거가 적은 학생 {thin}명 — 수업 중 관찰 메모를 더 남겨 주세요.</b>}
            </p>
          </section>
        )}

        {group && classReview.checkedStudents > 0 && (
          <section className="card space-y-2.5" aria-label="반 전체 정밀 점검 요약">
            <div className="flex flex-wrap items-center gap-2">
              <p className="card-title flex-1">2026 기재요령 · 맞춤법 반 전체 점검 ({classReview.checkedStudents}명)</p>
              <button type="button" className="btn btn-soft min-h-[34px] px-2.5 text-xs" onClick={() => setStatusFilter('warn')}>
                점검 필요 학생만 보기
              </button>
            </div>
            <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line bg-bg text-center">
              <div className="py-2">
                <p className={`text-lg font-black tabular-nums ${classReview.errorStudents > 0 ? 'text-danger' : 'text-ink-3'}`}>{classReview.errorStudents}명</p>
                <p className="text-xs font-bold text-ink-3">필수 수정 (오류)</p>
              </div>
              <div className="py-2">
                <p className={`text-lg font-black tabular-nums ${classReview.warnStudents > 0 ? 'text-caution' : 'text-ink-3'}`}>{classReview.warnStudents}명</p>
                <p className="text-xs font-bold text-ink-3">확인 필요 (주의)</p>
              </div>
              <div className="py-2">
                <p className="text-lg font-black text-ok tabular-nums">{classReview.cleanStudents}명</p>
                <p className="text-xs font-bold text-ink-3">로컬 점검 통과</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {REVIEW_CATEGORY_ORDER.filter((c) => classReview.byCategory[c] > 0).map((c) => (
                <span key={c} className={`badge ${c === 'prohibited' ? 'bg-danger-light text-danger' : 'bg-fill text-ink-2'}`}>
                  {REVIEW_CATEGORY_META[c].label} {classReview.byCategory[c]}건
                </span>
              ))}
              {REVIEW_CATEGORY_ORDER.every((c) => classReview.byCategory[c] === 0) && (
                <span className="text-xs font-bold text-ok">작성된 글에서 금지어 · 유의어 · 맞춤법 · 유사도 이상이 발견되지 않았어요.</span>
              )}
            </div>
          </section>
        )}

        {group && (similarity.pairs.length > 0 || similarity.repeated.length > 0) && (
          <Collapse
            title={`반 전체 유사도 · 중복 표현 점검 (유사 ${similarity.pairs.length}쌍 · 반복 문장 ${similarity.repeated.length}건)`}
            sub="기기 안에서만 검사해요 — 학생을 누르면 바로 편집 화면이 열려요"
          >
            <div className="space-y-3 text-sm">
              {similarity.pairs.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-extrabold text-caution">비슷한 글 (45% 이상 겹침)</p>
                  <ul className="space-y-1.5">
                    {similarity.pairs.slice(0, 12).map((p) => (
                      <li key={`${p.aId}-${p.bId}`} className="rounded-xl bg-caution-light px-3 py-2 text-caution">
                        <div className="flex flex-wrap items-center gap-1.5 font-bold">
                          <button type="button" className="underline" onClick={() => setOpenId(p.aId)}>
                            {p.aLabel}
                          </button>
                          <span>↔</span>
                          <button type="button" className="underline" onClick={() => setOpenId(p.bId)}>
                            {p.bLabel}
                          </button>
                          <span className="ml-auto tabular-nums">{Math.round(p.score * 100)}%</span>
                        </div>
                        {p.shared[0] && <p className="mt-0.5 truncate text-xs opacity-85">겹친 문장: &ldquo;{p.shared[0]}&rdquo;</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {similarity.repeated.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-extrabold text-ink-2">3명 이상에게 반복된 문장</p>
                  <ul className="space-y-1">
                    {similarity.repeated.map((r) => (
                      <li key={r.phrase} className="flex items-start gap-2 rounded-xl bg-fill px-3 py-2">
                        <span className="badge shrink-0 bg-caution-light text-caution">{r.count}명</span>
                        <span className="min-w-0 flex-1 text-ink-2">&ldquo;{r.phrase}&rdquo;</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Collapse>
        )}

        {group && (
          <div className="space-y-4 lg:grid lg:grid-cols-[minmax(330px,410px)_1fr] lg:items-start lg:gap-4 lg:space-y-0">
            <section className="card overflow-hidden p-0 lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100vh-6rem)] lg:flex-col">
              <div className="flex items-center gap-2 px-5 pt-4 pb-2">
                <p className="card-title flex-1">
                  ② 쓰기 · 확정 {confirmed.length}/{members.length}명
                </p>
                <button type="button" className="btn btn-soft text-sm" onClick={copyAll} disabled={!confirmed.length}>
                  <Icon name="copy" size={18} /> 확정 글 복사
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 px-5 pb-3" role="radiogroup" aria-label="상태로 걸러 보기">
                {statusChips.map((c) => {
                  const n = statusCounts[c.id]
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={statusFilter === c.id}
                      className={`chip min-h-[36px] px-2.5 text-xs ${n === 0 && c.id !== 'all' ? 'opacity-50' : ''}`}
                      onClick={() => setStatusFilter(c.id)}
                    >
                      {c.label} <span className="tabular-nums">{n}</span>
                    </button>
                  )
                })}
              </div>
              {msg && <p className="px-5 pb-2 font-bold text-ok">{msg}</p>}
              <ul className="lg:overflow-y-auto">
                {shown.length === 0 && <li className="px-5 py-8 text-center text-sm text-ink-3">이 조건에 맞는 학생이 없어요.</li>}
                {shown.map((s) => {
                  const d = byStudent.get(s.id)
                  const t = d?.text ?? ''
                  const lv = levelOf(s.id)
                  const canPick = aiReady && !readOnly && d?.status !== 'confirmed'
                  const selectedRow = isDesktop && activeId === s.id
                  const rowIssues = issuesByStudent.get(s.id) ?? []
                  const errCnt = rowIssues.filter((i) => i.severity === 'error').length
                  const warnCnt = rowIssues.filter((i) => i.severity === 'warn').length
                  const topSim = similarity.byStudent.get(s.id)?.[0]
                  return (
                    <li key={s.id} className={`flex items-center ${selectedRow ? 'bg-brand-light/70' : ''}`}>
                      {aiReady && !readOnly && (
                        <label className="grid h-12 w-11 shrink-0 place-items-center pl-3">
                          <input
                            type="checkbox"
                            className="h-5 w-5"
                            aria-label={`${s.name} 여러 명 AI 초안에 넣기`}
                            disabled={!canPick || !!batch}
                            checked={pick.has(s.id)}
                            onChange={() => setPick((p) => (p.has(s.id) ? new Set([...p].filter((x) => x !== s.id)) : new Set([...p, s.id])))}
                          />
                        </label>
                      )}
                      <button
                        type="button"
                        aria-current={selectedRow ? 'true' : undefined}
                        className={`list-row min-w-0 flex-1 text-left ${selectedRow ? 'bg-brand-light/60' : 'hover:bg-fill'}`}
                        onClick={() => setOpenId(s.id)}
                      >
                        <span className="w-9 shrink-0 font-extrabold tabular-nums">{memberNo(group, s)}</span>
                        <span className="mr-1.5 shrink-0 rounded-lg bg-fill px-1.5 py-0.5 text-center leading-tight" title="수준 (제안 또는 선생님이 정한 수준)">
                          <b className={`text-base font-black ${LEVEL_TONE(lv, count)}`}>{lv}</b>
                          <span className="ml-0.5 text-xs font-bold text-ink-2">{frameFor(lv, count, settings.seteukFrames).name}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <b className="flex flex-wrap items-center gap-1">
                            <span>{s.name}</span>
                            {scores.get(s.id)?.thin && <span className="badge bg-caution-light text-caution">근거 부족</span>}
                            {errCnt > 0 && <span className="badge bg-danger-light text-danger">오류 {errCnt}</span>}
                            {errCnt === 0 && warnCnt > 0 && <span className="badge bg-caution-light text-caution">확인 {warnCnt}</span>}
                            {topSim && <span className="badge bg-caution-light text-caution">유사 {Math.round(topSim.score * 100)}%</span>}
                          </b>
                          <span className="hint block truncate">{t || '아직 안 씀'}</span>
                        </span>
                        <StatusBadge d={d} stale={!!(d?.basisKey && openBasisKey(basis, s.id, d) !== d.basisKey)} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>

            {/* PC 2단 분할 오른쪽 상시 편집기 */}
            {isDesktop && (
              <div className="min-w-0">
                {activeBasis ? (
                  <SeteukEditor
                    key={activeBasis.student.id}
                    inline
                    group={group}
                    basis={activeBasis}
                    draft={byStudent.get(activeBasis.student.id)}
                    level={levelOf(activeBasis.student.id)}
                    autoLevel={auto.get(activeBasis.student.id) ?? 1}
                    levelCount={count}
                    frame={frameFor(levelOf(activeBasis.student.id), count, settings.seteukFrames)}
                    names={names}
                    onPrev={goPrev}
                    onNext={goNext}
                    positionLabel={posLabel}
                    similarMatches={similarity.byStudent.get(activeBasis.student.id)}
                    onSelectStudent={(sid) => setOpenId(sid)}
                    onClose={() => setOpenId(null)}
                  />
                ) : (
                  <section className="card py-12 text-center text-ink-3">
                    <p className="font-bold">왼쪽 목록에서 학생을 고르면 여기에서 바로 세특을 쓸 수 있어요.</p>
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        {aiReady && !readOnly && group && (
          <section className="card space-y-2">
            <p className="card-title">여러 명 AI 초안</p>
            <p className="hint">위 목록에서 학생을 체크하면 학생마다 그 수준의 분량 · 짜임으로 AI 초안을 넣어요(이름 가림). 넣은 뒤 학생마다 열어 선생님 문장으로 고쳐야 확정할 수 있어요.</p>
            <input className="field text-sm" value={batchReq} onChange={(e) => setBatchReq(e.target.value)} placeholder="(선택) 모두에게 줄 요청 — 예: 협력한 장면을 앞에" aria-label="공통 요청" />
            {batch ? (
              <div className="space-y-1" role="status">
                <div className="h-2 overflow-hidden rounded-full bg-fill-2">
                  <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(batch.done / Math.max(1, batch.total)) * 100}%` }} />
                </div>
                <div className="flex items-center gap-2">
                  <p className="hint flex-1 tabular-nums">
                    {batch.done}/{batch.total}명 쓰는 중…
                  </p>
                  <button type="button" className="btn btn-soft text-sm" onClick={() => (stop.current = true)}>
                    멈추기
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => setPick(new Set(shown.filter((s) => !byStudent.get(s.id)?.text.trim()).map((s) => s.id)))}
                >
                  빈칸 학생 모두
                </button>
                <button type="button" className="btn btn-primary" disabled={!pick.size} onClick={runBatch}>
                  {pick.size}명 AI 초안
                </button>
              </div>
            )}
          </section>
        )}
        {!readOnly && group && (
          <button type="button" className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl bg-white px-4 text-left shadow-[var(--shadow-card)]" onClick={() => setPasteObs(true)}>
            <Icon name="note" className="text-brand" />
            <span className="min-w-0 flex-1">
              <b className="block">관찰 메모 한꺼번에 넣기</b>
              <span className="hint">엑셀 · 시트의 [학번 · 이름 · 내용]을 붙여 넣으면 학생마다 관찰 기록으로 → 세특 근거</span>
            </span>
            <Icon name="chevronRight" className="text-ink-3" />
          </button>
        )}
        <p className="hint px-1">나이스에는 확정한 글을 학생마다 [복사]해서 붙여 넣거나, 엑셀로 받아 옮겨 주세요. 나이스 화면에 자동으로 입력하지 않아요.</p>
      </div>

      {pasteObs && group && <ObservePasteSheet group={group} members={members} onClose={() => setPasteObs(false)} />}
      {levelSheet && group && basis && <LevelSheet group={group} basis={basis} scores={scores} auto={auto} drafts={byStudent} onClose={() => setLevelSheet(false)} />}
      {guideOpen && <GuidelineGuideSheet onClose={() => setGuideOpen(false)} />}
      {!isDesktop && openId && activeBasis && group && (
        <SeteukEditor
          key={activeBasis.student.id}
          group={group}
          basis={activeBasis}
          draft={byStudent.get(activeBasis.student.id)}
          level={levelOf(activeBasis.student.id)}
          autoLevel={auto.get(activeBasis.student.id) ?? 1}
          levelCount={count}
          frame={frameFor(levelOf(activeBasis.student.id), count, settings.seteukFrames)}
          names={names}
          onPrev={goPrev}
          onNext={goNext}
          positionLabel={posLabel}
          similarMatches={similarity.byStudent.get(activeBasis.student.id)}
          onSelectStudent={(sid) => setOpenId(sid)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  )
}

function openBasisKey(basis: Awaited<ReturnType<typeof loadGroupBasis>> | undefined, id: string, d: SeteukDraft): string | undefined {
  const b = basis?.find((x) => x.student.id === id)
  return b ? basisKeyFor(b, d.excluded ?? []) : d.basisKey
}

function StatusBadge({ d, stale }: { d?: SeteukDraft; stale: boolean }) {
  if (!d || !d.text.trim()) return <span className="badge bg-fill text-ink-3">빈칸</span>
  if (d.status === 'confirmed') return <span className="badge bg-ok-light text-ok">확정</span>
  if (stale) return <span className="badge bg-caution-light text-caution">근거 바뀜</span>
  if (d.aiUsed) return <span className="badge bg-caution-light text-caution">AI · 고쳐 쓰기</span>
  return <span className="badge bg-brand-light text-brand">초안</span>
}
