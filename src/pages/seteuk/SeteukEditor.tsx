import { useEffect, useMemo, useRef, useState } from 'react'
import BottomSheet from '../../components/BottomSheet'
import Collapse from '../../components/Collapse'
import Icon from '../../components/Icon'
import { db } from '../../db/db'
import type { StudentBasis } from '../../db/seteukLevelRepo'
import { addExtra, applyAi, canConfirm, confirmDraft, removeExtra, saveDraftFromBasis, saveText, setAiConfirm, setBytes, setLevel, toggleMark, unconfirm } from '../../db/seteukRepo'
import type { ClassGroup, SeteukDraft } from '../../db/types'
import { AiError, draftPrompt, manualPromptText, maskFree, maskNames, polishPrompt, reviewPrompt, runAi, runFitted } from '../../lib/aiPolish'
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
import SourceChips from './SourceChips'
import { aiEvidence, aiStandards, basisKeyFor, LEVEL_TONE } from './seteukShared'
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
  /** 이 기기 명렬의 모든 학생 이름 (문체 예시 · 추가 요청 속 이름 가리기) */
  allNames?: string[]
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
 * 학생 한 명 세특 쓰기 (6-5 ③ + 6-7, 2026-12-28 다시 짬): 왼쪽 = 활동 자료(근거 #번호 · 중요 · 빼기, AI 요청),
 * 오른쪽 = 초안(기록 또는 AI가 만든 글, 읽기만) → [최종안으로 옮기기] → 최종안(선생님이 고친 글) → 점검 → 확정.
 * 저장은 그대로: 최종안 = text, AI 초안 = aiText. 기록 초안은 저장하지 않고 그때그때 만든다.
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
  allNames = [],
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
  const [from, setFrom] = useState<'record' | 'ai' | null>(null)
  const [tab, setTab] = useState<'basis' | 'draft' | 'final'>(draft?.text.trim() ? 'final' : 'draft')
  const [ai, setAi] = useState<string | null>(null)
  const [request, setRequest] = useState('')
  const [reasons, setReasons] = useState<string[]>([])
  const [pasteBox, setPasteBox] = useState<string | null>(null)
  const [goal, setGoal] = useState<{ min: string; max: string } | null>(null)
  const goalOk = !!goal && Number(goal.max) > Number(goal.min) && Number(goal.max) <= SETEUK_MAX_BYTES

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
  const extra = settings.seteukOff.includes('student') ? [] : (draft?.extra ?? [])
  // 근거 목록: 기록 · 수행평가 메모 + 받은 등급 기준 문장 + 수업 역할 (#번호는 이 순서)
  const items = [...basis.evidence.map((e) => ({ id: e.id, text: e.text })), ...basis.parts.filter((p) => p.kind === 'assess' || p.kind === 'inquiry' || p.kind === 'role').map((p) => ({ id: p.id, text: p.text })), ...extra.map((x) => ({ id: x.id, text: `${x.kind} (확인함) — ${x.text}` }))]
  const used = items.filter((i) => !excluded.includes(i.id))
  const curKey = basisKeyFor(basis, excluded, extra)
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
  // 초안 칸: 새로 받은 AI 글 → 저장된 AI 글 → 기록으로 만든 글
  const recordDraft = draftText(picked)
  const savedAi = draft?.aiUsed ? draft.aiText : undefined
  const aiDraft = ai ?? savedAi
  const source = aiDraft === undefined ? 'record' : (from ?? 'ai')
  const shownDraft = source === 'ai' ? (aiDraft ?? '') : recordDraft
  const moveDraft = async () => {
    // 방금 받은 AI 글은 예전 [받아 쓰기]처럼 바로 바꾸고, 나머지는 쓴 글이 있으면 먼저 묻는다
    if (!(source === 'ai' && ai !== null) && text.trim() && text !== shownDraft && !confirm('지금 최종안에 쓴 글을 지우고 이 초안으로 바꿀까요?')) return
    if (source === 'ai') {
      await applyAi(db, key, shownDraft, curKey)
      setAi(null)
      setRequest('')
    } else await saveDraftFromBasis(db, key, shownDraft, curKey)
    setText(shownDraft)
    setTab('final')
  }
  const ai$ = aiSettingsOf(settings)
  const manual = ai$.provider === 'manual'
  const ready = ai$.provider === 'claude' ? !!ai$.claudeApiKey : ai$.provider === 'openrouter' ? !!(ai$.openrouterApiKey && ai$.openrouterModel) : true
  const evidenceForAi = aiEvidence(basis, { important, excluded, names, extra })
  const style = maskFree(ai$.styleExamples, names, allNames)
  const ask = maskFree(request, names, allNames)
  const stds = aiStandards(basis, excluded)
  const promptFor = (kind: 'draft' | 'polish') =>
    kind === 'draft'
      ? draftPrompt({ evidence: evidenceForAi, standards: stds, subject: group.subject || undefined, styleExamples: style, frame: frameInstruction(frame), request: ask })
      : polishPrompt({ text: maskNames(text, names), evidence: request.trim() ? evidenceForAi : undefined, standards: stds, subject: group.subject || undefined, styleExamples: style, frame: frameInstruction(frame), request: ask })
  const showAi = (t: string) => {
    setAi(t)
    setFrom('ai')
    setTab('draft')
  }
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
      showAi((await runFitted(ai$, p, frame)).text)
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
  const checkOpts = { schoolName: settings.schoolName, subject: group.subject || undefined, studentName: student.name, classNames: names }
  const doConfirm = async () => {
    await save()
    const c = await confirmDraft(db, key, checkOpts)
    setReasons(c.reasons)
  }
  // 학생이 써 낸 글은 참고만 — 선생님이 [근거로 쓰기]로 확인한 내용만 근거가 된다 (2026-12-29)
  const said = settings.seteukOff.includes('student')
    ? []
    : [...answersOf(settings.surveys?.[student.schoolYear] ?? [], student.id).map((x) => ({ kind: x.kind as string, from: `${x.survey} · ${x.question}`, text: x.answer })), ...basis.studentTexts.map((x) => ({ kind: x.kind, from: `${x.title} · ${x.name}`, text: x.text }))]
  const [adding, setAdding] = useState<{ kind: string; text: string } | null>(null)
  const preview = canConfirm({ text, aiUsed: draft?.aiUsed, aiText: draft?.aiText, aiConfirm: draft?.aiConfirm }, checkOpts)
  const navBar = (onPrev || onNext) && (
    <div className="flex items-center gap-1">
      <button type="button" className="btn btn-soft px-2.5 lg:min-h-[34px]" aria-label="이전 학생 (Alt+↑)" disabled={!onPrev} onClick={() => { void save(); onPrev?.() }}>
        <Icon name="chevronLeft" size={18} />
      </button>
      {positionLabel && <span className="px-1 text-sm font-bold text-ink-3 tabular-nums">{positionLabel}</span>}
      <button type="button" className="btn btn-soft px-2.5 lg:min-h-[34px]" aria-label="다음 학생 (Alt+↓)" disabled={!onNext} onClick={() => { void save(); onNext?.() }}>
        <Icon name="chevronRight" size={18} />
      </button>
    </div>
  )

  const levelBar = (
    <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="수준" title={frame.guide}>
      <span className="mr-0.5 text-sm font-bold text-ink-3">수준</span>
      {Array.from({ length: levelCount }, (_, i) => levelCount - i).map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={level === k}
          aria-label={`수준 ${k}${k === autoLevel ? ' (제안)' : ''}`}
          className={`h-11 min-w-11 rounded-lg px-2 text-sm font-bold lg:h-8 lg:min-w-8 ${level === k ? 'bg-brand text-white' : 'bg-fill text-ink-2 hover:bg-fill-2'}`}
          disabled={readOnly}
          onClick={() => setLevel(db, key, k === autoLevel ? undefined : k)}
        >
          {k}
          {k === autoLevel ? '·제안' : ''}
        </button>
      ))}
      <b className={`ml-1 text-sm ${LEVEL_TONE(level, levelCount)}`}>{frame.name}</b>
    </div>
  )
  const paneTitle = 'text-sm font-extrabold text-ink'

  const basisPane = (
    <div className="space-y-3" aria-label="활동 자료" role="group">
      <p className={paneTitle}>
        활동 자료 <span className="font-bold text-ink-3">{used.length}개</span>
      </p>
      {stale && <p className="rounded-lg bg-caution-light px-3 py-2 text-sm font-bold text-caution">초안을 만든 뒤 근거가 바뀌었어요. 다시 옮기거나 새 근거를 글에 더해 주세요.</p>}
      <Collapse title="반영할 것 고르기" sub={settings.seteukOff.length ? `${settings.seteukOff.length}가지 끔` : '모두 반영'}>
        <SourceChips />
        <p className="hint mt-1.5">모든 학생에 같이 적용돼요. 이 학생만 뺄 것은 아래 [빼기]를 누르세요.</p>
      </Collapse>
      {items.length ? (
        <ol className="space-y-1.5 text-sm">
          {items.map((e, i) => {
            const imp = important.includes(e.id)
            const ex = excluded.includes(e.id)
            return (
              <li key={e.id} className={`flex items-start gap-1.5 rounded-lg py-1 pr-1 pl-2 ${ex ? 'bg-fill text-ink-3 line-through' : imp ? 'bg-brand-light' : 'bg-fill'}`}>
                <b className="mt-0.5 shrink-0 rounded bg-brand px-1.5 text-xs text-white">#{i + 1}</b>
                <span className="min-w-0 flex-1 leading-snug">{e.text}</span>
                <button type="button" className="h-11 w-11 shrink-0 text-base lg:h-7 lg:w-6" aria-pressed={imp} aria-label={`#${i + 1} 중요`} title="중요 — 초안에 먼저 넣기" disabled={readOnly} onClick={() => toggleMark(db, key, 'important', e.id)}>
                  {imp ? '★' : '☆'}
                </button>
                <button type="button" className="h-11 min-w-11 shrink-0 text-xs font-bold text-ink-3 underline lg:h-7 lg:min-w-8" aria-pressed={ex} disabled={readOnly} onClick={() => toggleMark(db, key, 'excluded', e.id)}>
                  {ex ? '되살리기' : '빼기'}
                </button>
                {extra.some((x) => x.id === e.id) && (
                  <button type="button" className="h-11 min-w-11 shrink-0 text-xs font-bold text-danger underline lg:h-7 lg:min-w-8" aria-label={`#${i + 1} 지우기`} disabled={readOnly} onClick={() => removeExtra(db, key, e.id)}>
                    지우기
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="hint">근거 기록이 없어요. 수업 중 칭찬 · 관찰 메모를 남겨 두면 여기에 나와요.</p>
      )}
      {basis.standards.length > 0 && (
        <div className="space-y-1.5">
          <p className={paneTitle}>
            성취기준 <span className="font-bold text-ink-3">AI에 맥락으로만</span>
          </p>
          <ul className="space-y-1.5 text-sm">
            {basis.standards.map((x) => {
              const ex = excluded.includes(x.id)
              return (
                <li key={x.id} className={`flex items-start gap-1.5 rounded-lg bg-fill py-1 pr-1 pl-2 ${ex ? 'text-ink-3 line-through' : ''}`}>
                  <span className="min-w-0 flex-1 leading-snug">{x.text}</span>
                  <button type="button" className="h-11 min-w-11 shrink-0 text-xs font-bold text-ink-3 underline lg:h-7 lg:min-w-8" aria-label={`${x.text.slice(0, 14)} ${ex ? '되살리기' : '빼기'}`} disabled={readOnly} onClick={() => toggleMark(db, key, 'excluded', x.id)}>
                    {ex ? '되살리기' : '빼기'}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {said.length > 0 && (
        <div className="space-y-1.5">
          <p className={paneTitle}>
            학생이 쓴 글 <span className="font-bold text-ink-3">{said.length}개 · 참고만</span>
          </p>
          <p className="hint">그대로는 반영하지 않아요. 수업에서 본 것과 맞으면 [근거로 쓰기]로 확인해 넣으세요.</p>
          <ul className="space-y-1.5 text-sm">
            {said.map((x, i) => (
              <li key={i} className="rounded-lg border border-dashed border-line px-2 py-1.5">
                <span className="text-xs font-bold text-ink-3">
                  {x.kind} · {x.from}
                </span>
                <span className="block">{x.text}</span>
                {!readOnly && (
                  <button type="button" className="min-h-[44px] text-xs font-bold text-brand underline lg:min-h-[28px]" onClick={() => setAdding({ kind: x.kind, text: x.text })}>
                    근거로 쓰기
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {!readOnly && !settings.seteukOff.includes('student') && (
        <div className="space-y-2">
          {adding ? (
            <section className="space-y-2 rounded-xl bg-fill p-3">
              <p className="text-sm font-bold">{adding.kind}에서 확인한 내용</p>
              <textarea className="field min-h-[110px] py-2.5 text-sm" aria-label="확인한 내용" value={adding.text} onChange={(e) => setAdding({ ...adding, text: e.target.value })} placeholder="예: 부상 예방을 주제로 준비운동 3가지를 비교해 정리함" />
              <p className="hint">학생 문장은 그대로 두지 말고, 수업에서 확인한 사실만 선생님 말로 고쳐 주세요. 이름은 AI로 보낼 때 가려요.</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-soft text-sm" onClick={() => setAdding(null)}>
                  취소
                </button>
                <button
                  type="button"
                  className="btn btn-primary text-sm"
                  disabled={!adding.text.trim()}
                  onClick={async () => {
                    await addExtra(db, key, adding.kind, adding.text)
                    setAdding(null)
                  }}
                >
                  확인했어요 · 넣기
                </button>
              </div>
            </section>
          ) : (
            <button type="button" className="btn btn-soft w-full text-sm" onClick={() => setAdding({ kind: '탐구 보고서', text: '' })}>
              탐구 보고서 내용 더하기
            </button>
          )}
        </div>
      )}
      {!readOnly && (
        <div className="space-y-2 border-t border-line pt-3">
          <p className={paneTitle}>
            AI에게 부탁하기 <span className="font-bold text-ink-3">선택</span>
          </p>
          <p className="hint">{ready ? '이름은 가리고 근거나 글만 보내요.' : 'AI 연결이 아직 없어요 — 위 [공통설정]에서 연결해요.'}</p>
          <input className="field text-sm" value={request} onChange={(e) => setRequest(e.target.value)} placeholder="추가 요청 — 예: #2 강조, 조금 더 짧게" aria-label="AI 추가 요청" />
          {/* 다듬기 빠른 요청 (2026-11-26, 슈퍼스쿨 '대화형 수정' 참고): 누르면 요청 칸에 이어 붙임 */}
          <div className="flex flex-wrap gap-1.5" aria-label="빠른 요청">
            {QUICK_ASKS.map((q) => (
              <button
                key={q}
                type="button"
                className={`min-h-[44px] rounded-full px-3 text-[0.8rem] font-bold lg:min-h-[30px] ${request.includes(q) ? 'bg-brand text-white' : 'bg-fill text-ink-2'}`}
                onClick={() => setRequest((r) => (r.includes(q) ? r.replace(q, '').replace(/^[,\s]+|[,\s]+$/g, '').replace(/,\s*,/g, ',') : r.trim() ? `${r.trim()}, ${q}` : q))}
              >
                {q}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-soft px-2 text-sm" onClick={() => askAi('draft')} disabled={busy || reviewBusy || !ready || !used.length}>
              {manual ? '초안 요청문 복사' : 'AI 초안'}
            </button>
            <button type="button" className="btn btn-soft px-2 text-sm" onClick={() => askAi('polish')} disabled={busy || reviewBusy || !ready || !text.trim()}>
              {busy ? '쓰는 중…' : manual ? '다듬기 요청문 복사' : request.trim() ? '요청대로 고치기' : 'AI로 다듬기'}
            </button>
          </div>
          <button type="button" className="btn btn-soft w-full px-2 text-sm" onClick={askReview} disabled={busy || reviewBusy || !ready || !text.trim()}>
            {reviewBusy ? '점검하는 중…' : manual ? '점검 요청문 복사' : 'AI로 맞춤법 · 기재요령 점검'}
          </button>
          {pasteBox !== null && (
            <section className="space-y-2 rounded-xl bg-fill p-3">
              <p className="text-sm font-bold">요청문을 복사했어요. 무료 챗봇에 붙여 넣고, 받은 답을 여기에 붙여 넣으세요.</p>
              <textarea className="field min-h-[100px] py-3 text-sm" value={pasteBox} onChange={(e) => setPasteBox(e.target.value)} placeholder="챗봇의 답 붙여 넣기" />
              <button
                type="button"
                className="btn btn-primary w-full"
                disabled={!pasteBox.trim()}
                onClick={() => {
                  showAi(pasteBox.trim())
                  setPasteBox(null)
                }}
              >
                초안 칸에 넣기
              </button>
            </section>
          )}
          {reviewPasteBox !== null && (
            <section className="space-y-2 rounded-xl bg-fill p-3">
              <p className="text-sm font-bold">점검 요청문을 복사했어요. 무료 챗봇의 답을 붙여 넣으면 최종안 아래 점검에 정리돼요.</p>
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
                    setTab('final')
                  }}
                >
                  점검에 넣기
                </button>
              </div>
            </section>
          )}
          {err && <p className="text-sm font-bold text-danger">{err}</p>}
        </div>
      )}
    </div>
  )

  const draftPane = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={paneTitle}>초안</span>
        {aiDraft !== undefined && (
          <span className="flex gap-1" role="radiogroup" aria-label="초안 고르기">
            {(['ai', 'record'] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={source === k} className={`h-11 rounded-lg px-2.5 text-xs font-bold lg:h-7 ${source === k ? 'bg-brand-light text-brand' : 'bg-fill text-ink-3'}`} onClick={() => setFrom(k)}>
                {k === 'ai' ? 'AI 글' : '기록으로 만든 글'}
              </button>
            ))}
          </span>
        )}
        {shownDraft && <span className="text-xs text-ink-3 tabular-nums">{countText(shownDraft).bytes}바이트</span>}
        {!readOnly && (
          <span className="ml-auto flex gap-1.5">
            {source === 'ai' && ai !== null && (
              <button type="button" className="btn btn-soft text-sm lg:min-h-[34px]" onClick={() => setAi(null)}>
                버리기
              </button>
            )}
            <button type="button" className={`btn text-sm lg:min-h-[34px] ${!text.trim() || stale || ai !== null ? 'btn-primary' : 'btn-soft'}`} onClick={moveDraft} disabled={!shownDraft || shownDraft === text}>
              최종안으로 옮기기
            </button>
          </span>
        )}
      </div>
      <p className="text-[0.93rem] leading-relaxed whitespace-pre-wrap text-ink-2" role="group" aria-label="초안">
        {shownDraft || <span className="text-ink-3">초안으로 만들 기록이 아직 없어요. 최종안에 바로 쓰셔도 돼요.</span>}
      </p>
      {source === 'ai' && <p className="text-xs font-bold text-caution">AI 글은 그대로 넣을 수 없어요. 옮긴 뒤 선생님 문장으로 고쳐 주세요.</p>}
    </div>
  )

  const over = cnt.bytes > SETEUK_MAX_BYTES
  const finalPane = (
    <div className="flex min-h-full flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={paneTitle}>최종안</span>
        <button type="button" className="min-h-[44px] text-xs text-ink-3 tabular-nums underline lg:min-h-[28px]" aria-expanded={!!goal} disabled={readOnly} onClick={() => setGoal(goal ? null : { min: String(frame.minBytes), max: String(frame.maxBytes) })}>
          목표 {frame.minBytes.toLocaleString()}~{frame.maxBytes.toLocaleString()}
          {draft?.bytes ? ' · 이 학생만' : ''}
        </button>
        <span className={`ml-auto text-sm tabular-nums ${over ? 'font-extrabold text-danger' : inRange ? 'font-bold text-ok' : 'text-ink-3'}`}>
          {cnt.bytes}/{SETEUK_MAX_BYTES}바이트 · {cnt.chars}자
        </span>
      </div>
      {goal && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-fill p-2 text-sm">
          <b>이 학생 목표</b>
          <input className="field h-11 w-20 px-2 lg:h-9" inputMode="numeric" aria-label="최소 바이트" value={goal.min} onChange={(e) => setGoal({ ...goal, min: e.target.value.replace(/\D/g, '') })} />~
          <input className="field h-11 w-20 px-2 lg:h-9" inputMode="numeric" aria-label="최대 바이트" value={goal.max} onChange={(e) => setGoal({ ...goal, max: e.target.value.replace(/\D/g, '') })} />
          바이트
          <button
            type="button"
            className="btn btn-primary text-sm lg:min-h-[34px]"
            disabled={!goalOk}
            onClick={async () => {
              await setBytes(db, key, { min: Number(goal.min), max: Number(goal.max) })
              setGoal(null)
            }}
          >
            정하기
          </button>
          {draft?.bytes && (
            <button
              type="button"
              className="btn btn-soft text-sm lg:min-h-[34px]"
              onClick={async () => {
                await setBytes(db, key, undefined)
                setGoal(null)
              }}
            >
              수준대로
            </button>
          )}
          {!goalOk && <span className="text-xs font-bold text-danger">최소보다 최대가 크고, {SETEUK_MAX_BYTES.toLocaleString()} 이하여야 해요.</span>}
        </div>
      )}
      <div className="h-1 shrink-0 overflow-hidden rounded-full bg-fill-2" aria-hidden>
        <div className={`h-full rounded-full ${over ? 'bg-danger' : inRange ? 'bg-ok' : 'bg-brand'}`} style={{ width: `${Math.min(100, (cnt.bytes / SETEUK_MAX_BYTES) * 100)}%` }} />
      </div>
      <textarea
        className={`field shrink-0 grow py-2.5 leading-relaxed ${inline ? 'min-h-[220px]' : 'min-h-[240px]'}`}
        aria-label="최종안"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        disabled={readOnly}
        placeholder="학생이 실제로 한 활동을 선생님이 관찰한 대로 적어 주세요."
      />
      {text.trim() && (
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
      )}
      {similarMatches && similarMatches.length > 0 && onSelectStudent && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs font-bold text-caution">
          <span>비슷한 글:</span>
          {similarMatches.slice(0, 3).map((m) => (
            <button
              key={m.otherId}
              type="button"
              className="min-h-[44px] rounded-md bg-caution-light px-2 underline lg:min-h-[26px]"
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
      {draft?.aiUsed && (
        <section className="space-y-1 rounded-xl bg-fill px-3 py-2">
          <p className="text-sm font-extrabold">AI 도움을 받았어요 — 최종 입력 전 확인 (기재요령 총칙 5-다)</p>
          {AI_CONFIRM_ITEMS.map((label, i) => (
            <label key={label} className="flex min-h-[44px] items-center gap-2 text-sm lg:min-h-[26px]">
              <input
                type="checkbox"
                className="h-5 w-5 shrink-0"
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
        <ul className="space-y-0.5 text-sm font-bold text-danger">
          {(reasons.length ? reasons : preview.reasons).map((r) => (
            <li key={r}>· {r}</li>
          ))}
        </ul>
      )}
    </div>
  )

  const foot = !readOnly && (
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
  )
  const guide = guideOpen && <GuidelineGuideSheet onClose={() => setGuideOpen(false)} />

  if (inline) {
    return (
      <>
        <section className="flex h-full min-w-0 flex-col" aria-label={`${memberNo(group, student)} ${student.name} 세특 편집`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-1.5">
            <h2 className="text-lg font-extrabold">
              {memberNo(group, student)} {student.name}
              {confirmedNow && <span className="badge ml-2 bg-ok-light align-middle text-ok">확정됨</span>}
            </h2>
            {levelBar}
            <div className="ml-auto">{navBar}</div>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(230px,2fr)_3fr] grid-rows-[minmax(0,1fr)]">
            <div className="overflow-y-auto border-r border-line p-3">{basisPane}</div>
            <div className="flex min-h-0 flex-col">
              <div className="max-h-[36%] shrink-0 overflow-y-auto border-b border-line bg-bg p-3">{draftPane}</div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3">{finalPane}</div>
              {/* 오른쪽 아래 땅콩이 단추 자리를 비워 둔다 */}
              {foot && <div className="border-t border-line py-3 pr-20 pl-3">{foot}</div>}
            </div>
          </div>
        </section>
        {guide}
      </>
    )
  }

  return (
    <>
      <BottomSheet title={`${memberNo(group, student)} ${student.name}`} sub={confirmedNow ? '확정됨' : '세특 쓰기'} onClose={() => (save(), onClose())}>
        <div className="min-h-[66dvh] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {levelBar}
            {navBar}
          </div>
          <div className="segment [&_button]:min-h-[44px]" role="tablist">
            {(
              [
                ['basis', `자료 ${used.length}`],
                ['draft', '초안'],
                ['final', '최종안'],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                {l}
              </button>
            ))}
          </div>
          {tab === 'basis' ? basisPane : tab === 'draft' ? draftPane : finalPane}
          {tab === 'final' && foot}
        </div>
      </BottomSheet>
      {guide}
    </>
  )
}
