import { useEffect, useMemo, useRef, useState } from 'react'
import BottomSheet from '../../components/BottomSheet'
import Collapse from '../../components/Collapse'
import Icon from '../../components/Icon'
import { db } from '../../db/db'
import type { StudentBasis } from '../../db/seteukLevelRepo'
import { applyAi, canConfirm, confirmDraft, saveDraftFromBasis, saveText, setAiConfirm, setLevel, toggleMark, unconfirm } from '../../db/seteukRepo'
import type { ClassGroup, SeteukDraft } from '../../db/types'
import { AiError, draftPrompt, manualPromptText, maskNames, polishPrompt, reviewPrompt, runAi } from '../../lib/aiPolish'
import { copyText } from '../../lib/download'
import { memberNo } from '../../lib/groups'
import { AI_CONFIRM_ITEMS, countText, SETEUK_MAX_BYTES } from '../../lib/seteukCheck'
import { draftText, partsForLevel } from '../../lib/seteukDraft'
import { frameInstruction, type LevelFrame } from '../../lib/seteukLevel'
import { parseAiReview, runLocalReview, type ReviewIssue } from '../../lib/seteukReview'
import type { SimilarMatch } from '../../lib/seteukSimilarity'
import { useApp } from '../../state/AppContext'
import { aiSettingsOf } from './AiSetupCard'
import GuidelineGuideSheet from './GuidelineGuideSheet'
import ReviewPanel from './ReviewPanel'
import { aiEvidence, basisKeyFor, LEVEL_TONE } from './seteukShared'
import { answersOf } from '../../lib/survey'

interface Props {
  group: ClassGroup
  basis: StudentBasis
  draft?: SeteukDraft
  /** 지금 쓰는 수준 (교사가 정한 것 또는 앱 제안) */
  level: number
  autoLevel: number
  levelCount: number
  frame: LevelFrame
  /** 이 반 학생 이름 전부 (AI로 보낼 때 가린다) */
  names: string[]
  /** PC 2단 분할 오른쪽 패널로 상시 표시할 때 true */
  inline?: boolean
  /** 이전 · 다음 학생 이동 (목록 순) */
  onPrev?: () => void
  onNext?: () => void
  positionLabel?: string
  /** 같은 반에서 유사도 높은 학생 목록 (오프라인 검사) */
  similarMatches?: SimilarMatch[]
  onSelectStudent?: (studentId: string) => void
  onClose: () => void
}

/**
 * 학생 한 명 세특 쓰기 (6-5 ③ + 6-7): 수준 → 근거(#번호 · 중요 · 빼기) → 수준 틀 초안 → 선생님이 고침 →
 * (선택) AI 초안 · 다듬기 · 추가 요청 → 다시 고치고 확인 4개 → 확정. 살핌의 학생별 완성 화면을 참고했다.
 */
/** 다듬기 빠른 요청: 교사 기록에 없는 내용을 더하라는 말은 넣지 않는다 (부풀리기 금지) */
const QUICK_ASKS = ['조금 더 짧게', '조금 더 길게', '구체적인 장면을 살려', '성장 과정이 보이게', '같은 말 반복 줄이기']

export default function SeteukEditor({
  group,
  basis,
  draft,
  level,
  autoLevel,
  levelCount,
  frame,
  names,
  inline,
  onPrev,
  onNext,
  positionLabel,
  similarMatches,
  onSelectStudent,
  onClose,
}: Props) {
  const { settings, readOnly } = useApp()
  const student = basis.student
  const key = { schoolYear: settings.schoolYear, groupId: group.id, studentId: student.id }
  const [text, setText] = useState(draft?.text ?? '')
  const [busy, setBusy] = useState(false)
  const [reviewBusy, setReviewBusy] = useState(false)
  const [aiReviewIssues, setAiReviewIssues] = useState<ReviewIssue[]>([])
  const [aiReviewChecked, setAiReviewChecked] = useState(false)
  const [aiReviewFallback, setAiReviewFallback] = useState<string | null>(null)
  const [reviewPasteBox, setReviewPasteBox] = useState<string | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [err, setErr] = useState('')
  const [ai, setAi] = useState<string | null>(null)
  const [request, setRequest] = useState('')
  const [reasons, setReasons] = useState<string[]>([])
  const [pasteBox, setPasteBox] = useState<string | null>(null)

  // 학생 전환 · 창 닫기 시 아직 저장되지 않은 글 자동 저장
  const textRef = useRef(text)
  textRef.current = text
  const savedRef = useRef(draft?.text ?? '')
  savedRef.current = draft?.text ?? ''
  const keyRef = useRef(key)
  keyRef.current = key
  useEffect(() => {
    return () => {
      if (!readOnly && textRef.current !== savedRef.current) {
        void saveText(db, keyRef.current, textRef.current)
      }
    }
  }, [readOnly])

  const important = draft?.important ?? []
  const excluded = draft?.excluded ?? []
  // 근거 목록: 기록 · 수행평가 메모 + 받은 등급 기준 문장 + 수업 역할 (#번호는 이 순서)
  const items = [...basis.evidence.map((e) => ({ id: e.id, text: e.text })), ...basis.parts.filter((p) => p.kind === 'assess' || p.kind === 'role').map((p) => ({ id: p.id, text: p.text }))]
  const used = items.filter((i) => !excluded.includes(i.id))
  const curKey = basisKeyFor(basis, excluded)
  const stale = !!draft?.basisKey && draft.basisKey !== curKey && draft.status !== 'confirmed'
  const picked = partsForLevel(basis.parts, { maxParts: frame.maxParts, important, excluded })

  const localIssues = useMemo(
    () =>
      runLocalReview(text, {
        schoolName: settings.schoolName,
        subject: group.subject || undefined,
        minBytes: frame.minBytes,
        maxBytes: frame.maxBytes,
        similarMatches,
        studentName: student.name,
        classNames: names,
      }),
    [text, settings.schoolName, group.subject, frame.minBytes, frame.maxBytes, similarMatches, student.name, names],
  )
  const cnt = countText(text)
  const inRange = cnt.bytes >= frame.minBytes && cnt.bytes <= frame.maxBytes
  const confirmedNow = draft?.status === 'confirmed' && draft.confirmedText === text.trim()
  const save = async () => {
    if (text !== (draft?.text ?? '')) await saveText(db, key, text)
  }
  const fillDraft = async () => {
    if (text.trim() && !confirm('지금 쓴 글을 지우고 수준 틀 초안으로 바꿀까요?')) return
    const t = draftText(picked)
    setText(t)
    await saveDraftFromBasis(db, key, t, curKey)
  }
  const ai$ = aiSettingsOf(settings)
  const manual = ai$.provider === 'manual'
  const ready = ai$.provider === 'claude' ? !!ai$.claudeApiKey : ai$.provider === 'openrouter' ? !!(ai$.openrouterApiKey && ai$.openrouterModel) : true
  const evidenceForAi = aiEvidence(basis, { important, excluded, names })
  const promptFor = (kind: 'draft' | 'polish') =>
    kind === 'draft'
      ? draftPrompt({ evidence: evidenceForAi, subject: group.subject || undefined, styleExamples: ai$.styleExamples, frame: frameInstruction(frame), request })
      : polishPrompt({ text: maskNames(text, names), evidence: request.trim() ? evidenceForAi : undefined, subject: group.subject || undefined, styleExamples: ai$.styleExamples, frame: frameInstruction(frame), request })
  const askAi = async (kind: 'draft' | 'polish') => {
    setErr('')
    await save()
    const p = promptFor(kind)
    if (manual) {
      const ok = await copyText(manualPromptText(p))
      setPasteBox('')
      if (!ok) setErr('복사하지 못했어요.')
      return
    }
    setBusy(true)
    try {
      setAi((await runAi(ai$, p)).text)
    } catch (e) {
      setErr(e instanceof AiError ? e.message : 'AI 요청 중 문제가 생겼어요.')
    } finally {
      setBusy(false)
    }
  }
  const askReview = async () => {
    setErr('')
    await save()
    const p = reviewPrompt({ text: maskNames(text, names), subject: group.subject || undefined })
    if (manual) {
      const ok = await copyText(manualPromptText(p))
      setReviewPasteBox('')
      if (!ok) setErr('점검 요청문을 복사하지 못했어요.')
      return
    }
    setReviewBusy(true)
    try {
      const r = await runAi(ai$, p)
      const parsed = parseAiReview(r.text)
      setAiReviewIssues(parsed.issues)
      setAiReviewFallback(parsed.rawFallback ?? null)
      setAiReviewChecked(true)
    } catch (e) {
      setErr(e instanceof AiError ? e.message : 'AI 정밀 점검 중 문제가 생겼어요.')
    } finally {
      setReviewBusy(false)
    }
  }
  const useAi = async () => {
    if (ai === null) return
    await applyAi(db, key, ai, curKey)
    setText(ai)
    setAi(null)
    setRequest('')
  }
  const doConfirm = async () => {
    await save()
    const c = await confirmDraft(db, key, { schoolName: settings.schoolName })
    setReasons(c.reasons)
  }
  const preview = canConfirm({ text, aiUsed: draft?.aiUsed, aiText: draft?.aiText, aiConfirm: draft?.aiConfirm }, { schoolName: settings.schoolName })
  const navBar = (onPrev || onNext) && (
    <div className="flex items-center gap-2">
      <button type="button" className="btn btn-soft min-h-[42px] px-3 text-sm" disabled={!onPrev} onClick={() => { void save(); onPrev?.() }}>
        <Icon name="chevronLeft" size={18} /> 이전
      </button>
      {positionLabel && <span className="flex-1 text-center text-sm font-bold text-ink-3 tabular-nums">{positionLabel}</span>}
      <button type="button" className="btn btn-soft min-h-[42px] px-3 text-sm" disabled={!onNext} onClick={() => { void save(); onNext?.() }}>
        다음 <Icon name="chevronRight" size={18} />
      </button>
    </div>
  )

  const body = (
    <div className="space-y-3">
      {navBar}
      <section className="space-y-2 rounded-2xl bg-fill p-3">
          <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="수준">
            <span className="mr-1 text-sm font-bold text-ink-3">수준</span>
            {Array.from({ length: levelCount }, (_, i) => levelCount - i).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={level === k} className="chip" disabled={readOnly} onClick={() => setLevel(db, key, k === autoLevel ? undefined : k)}>
                {k}
                {k === autoLevel ? ' · 제안' : ''}
              </button>
            ))}
          </div>
          <p className="text-sm">
            <b className={LEVEL_TONE(level, levelCount)}>{frame.name}</b> 틀 · 목표 {frame.minBytes.toLocaleString()}~{frame.maxBytes.toLocaleString()}바이트 · 초안 문장 {frame.maxParts}개까지
          </p>
          <p className="hint">{frame.guide}</p>
        </section>

        <Collapse title={`근거 ${used.length}/${items.length}개`} sub="#번호 · ☆중요 · 빼기 — AI에 '#2 강조'처럼 요청할 수 있어요" defaultOpen={!text.trim()}>
          {items.length ? (
            <ol className="space-y-1.5 text-sm">
              {items.map((e, i) => {
                const imp = important.includes(e.id)
                const ex = excluded.includes(e.id)
                return (
                  <li key={e.id} className={`flex items-start gap-2 rounded-lg px-2 py-1.5 ${ex ? 'bg-fill text-ink-3 line-through' : imp ? 'bg-brand-light' : 'bg-fill'}`}>
                    <b className="shrink-0 rounded bg-brand px-1.5 text-xs text-white">#{i + 1}</b>
                    <span className="min-w-0 flex-1">{e.text}</span>
                    <button type="button" className="shrink-0 px-1 text-base" aria-pressed={imp} aria-label={`#${i + 1} 중요`} disabled={readOnly} onClick={() => toggleMark(db, key, 'important', e.id)}>
                      {imp ? '★' : '☆'}
                    </button>
                    <button type="button" className="shrink-0 text-xs font-bold text-ink-3 underline" aria-pressed={ex} disabled={readOnly} onClick={() => toggleMark(db, key, 'excluded', e.id)}>
                      {ex ? '되살리기' : '빼기'}
                    </button>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="hint">근거 기록이 없어요. 수업 중 칭찬 · 관찰 메모를 남겨 두면 초안에 들어가요.</p>
          )}
        </Collapse>

        {(() => {
          // 설문 · 자기평가 답 (2026-11-10): 학생이 써 낸 글은 참고만 — 초안 · AI에는 넣지 않는다
          const said = answersOf(settings.surveys?.[student.schoolYear] ?? [], student.id)
          if (!said.length) return null
          return (
            <Collapse title={`학생이 쓴 글 ${said.length}개 (참고만)`} sub="설문 · 자기평가 — 그대로 옮기지 말고 선생님이 관찰한 내용으로 확인해 쓰세요">
              <ul className="space-y-1.5 text-sm">
                {said.map((x, i) => (
                  <li key={i} className="rounded-lg bg-fill px-2 py-1.5">
                    <span className="text-xs font-bold text-ink-3">
                      {x.kind} · {x.survey} · {x.question}
                    </span>
                    <span className="block">{x.answer}</span>
                  </li>
                ))}
              </ul>
            </Collapse>
          )
        })()}

        {stale && <p className="rounded-xl bg-caution-light px-3 py-2 text-sm font-bold text-caution">초안을 만든 뒤 근거가 바뀌었어요. 다시 만들거나 새 근거를 글에 더해 주세요.</p>}

        {!readOnly && (
          <button type="button" className={`btn w-full ${stale ? 'btn-primary' : 'btn-soft'}`} onClick={fillDraft} disabled={!picked.length}>
            <Icon name="note" /> 수준 틀로 초안 넣기 {picked.length ? `(${picked.length}문장 · 기기 안에서)` : '(기록 없음)'}
          </button>
        )}

        <label className="block">
          <span className="label flex items-baseline justify-between">
            <span>세부능력 및 특기사항 (선생님 문장으로)</span>
            <span className={`tabular-nums ${cnt.bytes > SETEUK_MAX_BYTES ? 'font-extrabold text-danger' : inRange ? 'font-bold text-ok' : 'text-ink-3'}`}>
              {cnt.bytes}/{SETEUK_MAX_BYTES}바이트 · {cnt.chars}자
            </span>
          </span>
          <div className="mb-1 h-1.5 overflow-hidden rounded-full bg-fill-2" aria-hidden>
            <div className={`h-full rounded-full ${cnt.bytes > SETEUK_MAX_BYTES ? 'bg-danger' : inRange ? 'bg-ok' : 'bg-brand'}`} style={{ width: `${Math.min(100, (cnt.bytes / SETEUK_MAX_BYTES) * 100)}%` }} />
          </div>
          <textarea className="field min-h-[180px] py-3 leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} onBlur={save} disabled={readOnly} placeholder="학생이 실제로 한 활동을 선생님이 관찰한 대로 적어 주세요." />
        </label>

        <ReviewPanel
          text={text}
          localIssues={localIssues}
          aiIssues={aiReviewIssues}
          aiChecked={aiReviewChecked}
          aiFallback={aiReviewFallback}
          readOnly={readOnly}
          onApplyText={(next) => {
            setText(next)
            void saveText(db, key, next)
          }}
          onOpenGuide={() => setGuideOpen(true)}
          onClearAi={() => {
            setAiReviewIssues([])
            setAiReviewFallback(null)
            setAiReviewChecked(false)
          }}
        />

        {similarMatches && similarMatches.length > 0 && onSelectStudent && (
          <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs font-bold text-caution">
            <span>유사 학생 바로 열기:</span>
            {similarMatches.slice(0, 3).map((m) => (
              <button
                key={m.otherId}
                type="button"
                className="rounded-md bg-caution-light px-2 py-0.5 underline"
                onClick={() => {
                  void save()
                  onSelectStudent(m.otherId)
                }}
              >
                {m.otherLabel} ({Math.round(m.score * 100)}%)
              </button>
            ))}
          </div>
        )}

        {!readOnly && (
          <>
            <input
              className="field text-sm"
              value={request}
              onChange={(e) => setRequest(e.target.value)}
              placeholder="(선택) AI에 추가 요청 — 예: #2 강조, 조금 더 짧게"
              aria-label="AI 추가 요청"
            />
            {/* 다듬기 빠른 요청 (2026-11-26, 슈퍼스쿨 '대화형 수정' 참고): 누르면 요청 칸에 이어 붙임 */}
            <div className="flex flex-wrap gap-1.5" aria-label="빠른 요청">
              {QUICK_ASKS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className={`min-h-[36px] rounded-full px-3 text-[0.84rem] font-bold ${request.includes(q) ? 'bg-brand text-white' : 'bg-fill text-ink-2'}`}
                  onClick={() => setRequest((r) => (r.includes(q) ? r.replace(q, '').replace(/^[,\s]+|[,\s]+$/g, '').replace(/,\s*,/g, ',') : r.trim() ? `${r.trim()}, ${q}` : q))}
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-soft" onClick={() => askAi('draft')} disabled={busy || reviewBusy || !ready || !used.length}>
                <Icon name="bolt" /> {manual ? 'AI 초안 요청문 복사' : 'AI 초안'}
              </button>
              <button type="button" className="btn btn-soft" onClick={() => askAi('polish')} disabled={busy || reviewBusy || !ready || !text.trim()}>
                <Icon name="bolt" /> {busy ? 'AI가 쓰는 중…' : manual ? '다듬기 요청문 복사' : request.trim() ? '요청대로 고치기' : 'AI로 다듬기'}
              </button>
            </div>
            <button type="button" className="btn btn-outline w-full text-sm" onClick={askReview} disabled={busy || reviewBusy || !ready || !text.trim()}>
              <Icon name="search" size={18} /> {reviewBusy ? '2단계 기재요령 · 맞춤법 정밀 점검 중…' : manual ? '2단계 정밀 점검 요청문 복사 (무료 챗봇용)' : '2단계 AI 정밀 점검 (8개 영역 카드 · 글 안 바꿈)'}
            </button>
            <p className="hint">AI에는 이름을 가린 근거와 분량 지시만 보내요. 학생 이름 · 수준은 보내지 않아요.</p>
          </>
        )}
        {reviewPasteBox !== null && (
          <section className="space-y-2 rounded-2xl border border-line bg-bg p-3">
            <p className="text-sm font-bold">2단계 정밀 점검 요청문을 복사했어요. 무료 챗봇의 답을 붙여 넣으면 위 점검 카드로 정리돼요.</p>
            <textarea className="field min-h-[96px] py-2.5 text-sm" value={reviewPasteBox} onChange={(e) => setReviewPasteBox(e.target.value)} placeholder="챗봇의 JSON 답 붙여 넣기" />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-soft" onClick={() => setReviewPasteBox(null)}>
                닫기
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!reviewPasteBox.trim()}
                onClick={() => {
                  const parsed = parseAiReview(reviewPasteBox)
                  setAiReviewIssues(parsed.issues)
                  setAiReviewFallback(parsed.rawFallback ?? null)
                  setAiReviewChecked(true)
                  setReviewPasteBox(null)
                }}
              >
                점검 카드로 보기
              </button>
            </div>
          </section>
        )}
        {!ready && <p className="hint">AI를 쓰려면 위 [AI 연결]에서 키(와 모델)를 넣어 주세요.</p>}
        {pasteBox !== null && ai === null && (
          <section className="space-y-2 rounded-2xl bg-fill p-3">
            <p className="text-sm font-bold">요청문을 복사했어요. 무료 챗봇에 붙여 넣고, 받은 답을 여기에 붙여 넣으세요.</p>
            <textarea className="field min-h-[100px] py-3 text-sm" value={pasteBox} onChange={(e) => setPasteBox(e.target.value)} placeholder="챗봇의 답 붙여 넣기" />
            <button
              type="button"
              className="btn btn-primary w-full"
              disabled={!pasteBox.trim()}
              onClick={() => {
                setAi(pasteBox.trim())
                setPasteBox(null)
              }}
            >
              확인
            </button>
          </section>
        )}
        {err && <p className="font-bold text-danger">{err}</p>}
        {ai !== null && (
          <section className="space-y-2 rounded-2xl bg-brand-light p-3">
            <p className="text-sm font-extrabold text-brand">AI가 쓴 글 (그대로 입력 금지 — 받아 쓴 뒤 선생님이 고쳐 주세요)</p>
            <p className="text-[0.95rem] leading-relaxed whitespace-pre-wrap">{ai}</p>
            <p className="hint tabular-nums">{countText(ai).bytes}바이트 · 목표 {frame.minBytes}~{frame.maxBytes}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-soft" onClick={() => setAi(null)}>
                버리기
              </button>
              <button type="button" className="btn btn-primary" onClick={useAi}>
                받아 쓰기
              </button>
            </div>
          </section>
        )}

        {draft?.aiUsed && (
          <section className="space-y-1.5 rounded-2xl bg-fill p-3">
            <p className="text-sm font-extrabold">AI 도움을 받았어요 — 최종 입력 전 확인 (기재요령 총칙 5-다)</p>
            {AI_CONFIRM_ITEMS.map((label, i) => (
              <label key={label} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 shrink-0"
                  checked={!!draft.aiConfirm?.[i]}
                  disabled={readOnly}
                  onChange={(e) => {
                    const next = AI_CONFIRM_ITEMS.map((_, k) => (k === i ? e.target.checked : !!draft.aiConfirm?.[k]))
                    setAiConfirm(db, key, next)
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </section>
        )}

        {(reasons.length > 0 || (!preview.ok && text.trim())) && (
          <ul className="space-y-1 text-sm font-bold text-danger">
            {(reasons.length ? reasons : preview.reasons).map((r) => (
              <li key={r}>· {r}</li>
            ))}
          </ul>
        )}

        {!readOnly && (
          <div className="grid grid-cols-2 gap-2">
            {confirmedNow ? (
              <button type="button" className="btn btn-soft" onClick={() => unconfirm(db, key)}>
                확정 풀기
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={doConfirm} disabled={!preview.ok}>
                <Icon name="check" /> 확정
              </button>
            )}
            <button type="button" className="btn btn-soft" disabled={!confirmedNow} onClick={() => copyText(draft?.confirmedText ?? '')}>
              <Icon name="copy" /> 나이스용 복사
            </button>
          </div>
        )}
      </div>
  )

  if (inline) {
    return (
      <>
        <section className="card space-y-3" aria-label={`${memberNo(group, student)} ${student.name} 세특 편집`}>
          <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
            <div>
              <h2 className="text-lg font-extrabold">
                {memberNo(group, student)} {student.name}
              </h2>
              <p className="hint">세특 쓰기 · PC 단축키 Alt+↑/↓로 이전·다음 학생 이동</p>
            </div>
            {confirmedNow && <span className="badge bg-ok-light text-ok">확정됨</span>}
          </div>
          {body}
        </section>
        {guideOpen && <GuidelineGuideSheet onClose={() => setGuideOpen(false)} />}
      </>
    )
  }

  return (
    <>
      <BottomSheet title={`${memberNo(group, student)} ${student.name}`} sub="세특 쓰기" onClose={() => (save(), onClose())}>
        {body}
      </BottomSheet>
      {guideOpen && <GuidelineGuideSheet onClose={() => setGuideOpen(false)} />}
    </>
  )
}
