import { useMemo, useState } from 'react'
import BottomSheet from '../../components/BottomSheet'
import Icon from '../../components/Icon'
import Segmented from '../../components/Segmented'
import { GUIDELINE_OX_EXAMPLES, REVIEW_CATEGORY_META, SUBSTITUTE_QUICK_FIXES } from '../../data/seteukGuidelines'

/** 2026 기재요령 O/X 사례 · 유의어 대체표 빠른 검색 사전 */
export default function GuidelineGuideSheet({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'ox' | 'sub'>('ox')
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()

  const oxList = useMemo(
    () =>
      GUIDELINE_OX_EXAMPLES.filter(
        (x) => !query || [x.topic, x.bad, x.good, x.basis, REVIEW_CATEGORY_META[x.category].label].join(' ').toLowerCase().includes(query),
      ),
    [query],
  )

  const subList = useMemo(
    () =>
      SUBSTITUTE_QUICK_FIXES.map((s) => ({
        from: s.re.source
          .replace(/\\s\*/g, ' ')
          .replace(/\\b/g, '')
          .replace(/\(\?!.*?\)/g, '')
          .replace(/\(\?=.*?\)/g, '')
          .replace(/\|/g, ' · '),
        to: s.to,
        note: s.note,
      })).filter((x) => !query || `${x.from} ${x.to} ${x.note}`.toLowerCase().includes(query)),
    [query],
  )

  return (
    <BottomSheet title="2026 기재요령 O/X 사전" sub="교육부훈령 제555호 · 체육 교과 핵심 기준" onClose={onClose}>
      <div className="space-y-3">
        <Segmented
          label="사전 보기"
          value={tab}
          options={[
            { id: 'ox', label: '금지 · 허용 O/X' },
            { id: 'sub', label: '유의어 대체표' },
          ]}
          onChange={setTab}
        />

        <div className="relative flex items-center">
          <Icon name="search" size={16} className="pointer-events-none absolute left-3 text-ink-3" />
          <input
            type="search"
            className="field pl-9 text-sm"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tab === 'ox' ? '예: PAPS, 대회, 유튜브, 학교명, 자격증…' : '예: 유튜브, 챗GPT, 엑셀, 인스타그램…'}
            aria-label="기재요령 검색"
          />
        </div>

        {tab === 'ox' ? (
          <ul className="space-y-2.5">
            {oxList.length === 0 && <li className="py-6 text-center text-sm text-ink-3">검색 결과가 없어요.</li>}
            {oxList.map((x) => (
              <li key={x.id} className="space-y-1.5 rounded-xl border border-line bg-white p-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="badge bg-fill text-ink-2">{REVIEW_CATEGORY_META[x.category].short}</span>
                  <b className="text-ink">{x.topic}</b>
                </div>
                <p className="rounded-lg bg-danger-light px-2.5 py-1.5 text-xs text-danger">
                  <b>X</b> {x.bad}
                </p>
                <p className="rounded-lg bg-ok-light px-2.5 py-1.5 text-xs text-ok">
                  <b>O</b> {x.good}
                </p>
                <p className="text-[0.74rem] text-ink-3">{x.basis}</p>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white text-sm">
            {subList.length === 0 && <li className="py-6 text-center text-sm text-ink-3">검색 결과가 없어요.</li>}
            {subList.map((s) => (
              <li key={`${s.to}-${s.from}`} className="flex flex-col gap-0.5 px-3 py-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-ink-2">{s.from}</span>
                  <span className="shrink-0 font-extrabold text-brand">→ {s.to}</span>
                </div>
                <span className="text-xs text-ink-3">{s.note}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BottomSheet>
  )
}
