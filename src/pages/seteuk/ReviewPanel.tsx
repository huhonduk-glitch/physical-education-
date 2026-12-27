import { useMemo, useState } from 'react'
import Icon from '../../components/Icon'
import { REVIEW_CATEGORY_META, REVIEW_CATEGORY_ORDER, type ReviewCategory } from '../../data/seteukGuidelines'
import { applyIssueFix, fixJosa, type ReviewIssue } from '../../lib/seteukReview'

interface Props {
  text: string
  localIssues: readonly ReviewIssue[]
  aiIssues: readonly ReviewIssue[]
  aiChecked: boolean
  aiFallback?: string | null
  readOnly: boolean
  onApplyText: (nextText: string) => void
  onOpenGuide: () => void
  onClearAi?: () => void
}

const SEV_STYLE = {
  error: 'border-danger/30 bg-danger-light text-danger',
  warn: 'border-caution/30 bg-caution-light text-caution',
  info: 'border-line bg-bg text-ink-2',
} as const

const SEV_LABEL = {
  error: '필수 수정',
  warn: '확인 필요',
  info: '참고',
} as const

/**
 * 스쿨보드풍 8개 영역 세특 정밀 점검 패널:
 * - 1단계(기기 내 즉시) + 2단계(AI 정밀 점검) 결과를 영역별 카드로 통합 표시
 * - 원클릭 [바꾸기] (교사가 직접 눌러 반영) + [확인함] 검토 보관함 지원
 */
export default function ReviewPanel({
  text,
  localIssues,
  aiIssues,
  aiChecked,
  aiFallback,
  readOnly,
  onApplyText,
  onOpenGuide,
  onClearAi,
}: Props) {
  const [cat, setCat] = useState<ReviewCategory | 'all'>('all')
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set())
  const [showDismissed, setShowDismissed] = useState(false)

  const all = useMemo(() => [...localIssues, ...aiIssues], [localIssues, aiIssues])
  const active = useMemo(() => all.filter((i) => !dismissed.has(i.id)), [all, dismissed])
  const hidden = useMemo(() => all.filter((i) => dismissed.has(i.id)), [all, dismissed])

  const counts = useMemo(() => {
    let err = 0
    let warn = 0
    let info = 0
    const byCat = new Map<ReviewCategory, number>()
    for (const i of active) {
      if (i.severity === 'error') err++
      else if (i.severity === 'warn') warn++
      else info++
      byCat.set(i.category, (byCat.get(i.category) ?? 0) + 1)
    }
    return { err, warn, info, byCat }
  }, [active])

  const shown = cat === 'all' ? active : active.filter((i) => i.category === cat)
  const presentCats = REVIEW_CATEGORY_ORDER.filter((c) => (counts.byCat.get(c) ?? 0) > 0)

  const toggleDismiss = (id: string) => {
    setDismissed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <section className="space-y-2.5 rounded-2xl border border-line bg-white p-3.5" aria-label="2026 기재요령 정밀 점검">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-extrabold text-ink">생기부 정밀 점검</span>
        {text.trim() ? (
          active.length === 0 ? (
            <span className="badge bg-ok-light text-ok">
              {aiChecked ? '1·2단계 점검 통과' : '로컬 점검 통과'}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-1">
              {counts.err > 0 && <span className="badge bg-danger-light text-danger">필수 수정 {counts.err}</span>}
              {counts.warn > 0 && <span className="badge bg-caution-light text-caution">확인 {counts.warn}</span>}
              {counts.info > 0 && <span className="badge bg-fill text-ink-2">참고 {counts.info}</span>}
            </div>
          )
        ) : (
          <span className="text-xs font-semibold text-ink-3">글을 쓰면 8개 영역을 자동 점검해요</span>
        )}
        <button type="button" className="ml-auto inline-flex items-center gap-1 rounded-lg bg-fill px-2.5 py-1 text-xs font-bold text-ink-2 hover:bg-fill-2 hover:text-ink" onClick={onOpenGuide}>
          <Icon name="book" size={14} /> 기재요령 O/X 사전
        </button>
      </div>

      {presentCats.length > 1 && (
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="점검 영역 필터">
          <button
            type="button"
            role="radio"
            aria-checked={cat === 'all'}
            className={`rounded-full px-2.5 py-1 text-xs font-bold ${cat === 'all' ? 'bg-ink text-white' : 'bg-fill text-ink-2 hover:bg-fill-2'}`}
            onClick={() => setCat('all')}
          >
            전체 {active.length}
          </button>
          {presentCats.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={cat === c}
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${cat === c ? 'bg-ink text-white' : 'bg-fill text-ink-2 hover:bg-fill-2'}`}
              onClick={() => setCat(c)}
            >
              {REVIEW_CATEGORY_META[c].short} {counts.byCat.get(c)}
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 && (
        <ul className="space-y-2">
          {shown.map((issue) => {
            const canFix = !readOnly && !!issue.quote && issue.suggestion !== undefined && text.includes(issue.quote)
            return (
              <li key={issue.id} className={`space-y-1.5 rounded-xl border px-3 py-2.5 text-sm ${SEV_STYLE[issue.severity]}`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[0.7rem] font-extrabold text-ink">
                    {REVIEW_CATEGORY_META[issue.category].short}
                  </span>
                  <span className="text-[0.72rem] font-extrabold opacity-80">{SEV_LABEL[issue.severity]}</span>
                  {issue.source === 'ai' && <span className="rounded-md bg-brand px-1.5 py-0.5 text-[0.68rem] font-extrabold text-white">AI 2단계</span>}
                  <b className="min-w-0 flex-1">{issue.title}</b>
                </div>

                {issue.quote && (
                  <p className="rounded-lg bg-white/75 px-2.5 py-1 text-xs text-ink">
                    <span className="font-bold">&ldquo;{issue.quote}&rdquo;</span>
                    {issue.suggestion && (
                      <>
                        <span className="mx-1.5 text-ink-3">→</span>
                        <span className="font-extrabold text-brand">&ldquo;{issue.suggestion}&rdquo;</span>
                      </>
                    )}
                  </p>
                )}

                <p className="text-[0.82rem] leading-snug opacity-95">{issue.reason}</p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="flex-1 text-[0.74rem] opacity-75">{issue.basis}</span>
                  {canFix && (
                    <button
                      type="button"
                      className="rounded-lg bg-brand px-2.5 py-1 text-xs font-extrabold text-white hover:bg-brand-dark"
                      onClick={() => {
                        const next = applyIssueFix(text, issue)
                        if (next !== null) onApplyText(next)
                      }}
                    >
                      &lsquo;{issue.suggestion}&rsquo;{fixJosa(issue.suggestion ?? '', '로')} 바꾸기
                    </button>
                  )}
                  {issue.severity !== 'error' && (
                    <button
                      type="button"
                      className="rounded-lg bg-white/80 px-2 py-1 text-xs font-bold text-ink-2 hover:bg-white"
                      onClick={() => toggleDismiss(issue.id)}
                    >
                      확인함
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {aiFallback && (
        <div className="space-y-1 rounded-xl border border-caution/30 bg-caution-light p-3 text-sm text-caution">
          <div className="flex items-center justify-between">
            <b>2단계 AI 정밀 점검 결과</b>
            {onClearAi && (
              <button type="button" className="text-xs font-bold underline" onClick={onClearAi}>
                닫기
              </button>
            )}
          </div>
          <p className="leading-relaxed whitespace-pre-wrap">{aiFallback}</p>
        </div>
      )}

      {aiChecked && aiIssues.length === 0 && !aiFallback && (
        <p className="flex items-center justify-between rounded-xl bg-ok-light px-3 py-2 text-xs font-bold text-ok">
          <span>2단계 AI 정밀 점검에서도 추가 지적 사항이 없어요.</span>
          {onClearAi && (
            <button type="button" className="underline" onClick={onClearAi}>
              닫기
            </button>
          )}
        </p>
      )}

      {hidden.length > 0 && (
        <div className="pt-0.5">
          <button type="button" className="text-xs font-bold text-ink-3 hover:text-ink" onClick={() => setShowDismissed((v) => !v)}>
            {showDismissed ? '확인 완료 항목 접기' : `확인 완료(보관함) ${hidden.length}건 보기`}
          </button>
          {showDismissed && (
            <ul className="mt-1.5 space-y-1">
              {hidden.map((h) => (
                <li key={h.id} className="flex items-center gap-2 rounded-lg bg-fill px-2.5 py-1.5 text-xs text-ink-3">
                  <span className="font-bold">{REVIEW_CATEGORY_META[h.category].short}</span>
                  <span className="min-w-0 flex-1 truncate line-through">{h.title}</span>
                  <button type="button" className="font-bold text-brand underline" onClick={() => toggleDismiss(h.id)}>
                    되돌리기
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
