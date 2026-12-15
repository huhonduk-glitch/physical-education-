import { useMemo, useState } from 'react'
import BottomSheet from '../../components/BottomSheet'
import Icon from '../../components/Icon'
import Segmented from '../../components/Segmented'
import {
  BYTE_LIMITS_2026,
  CLOSING_CHECKLIST_2026,
  GUIDELINE_OX_EXAMPLES,
  REVIEW_CATEGORY_META,
  SUBSTITUTE_QUICK_FIXES,
} from '../../data/seteukGuidelines'

/** 2026 기재요령 O/X 사례 · 유의어 대체표 · 바이트/마감 체크 빠른 검색 사전 */
export default function GuidelineGuideSheet({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'ox' | 'sub' | 'limits'>('ox')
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
    <BottomSheet title="2026 기재요령 O/X 사전" sub="교육부훈령 제555호 · 점검도우미 v1.6 · 통합업무길라잡이" onClose={onClose}>
      <div className="space-y-3">
        <Segmented
          label="사전 보기"
          value={tab}
          options={[
            { id: 'ox', label: '금지 · 허용 O/X' },
            { id: 'sub', label: '유의어 대체표' },
            { id: 'limits', label: '바이트 · 마감' },
          ]}
          onChange={setTab}
        />

        {tab !== 'limits' && (
          <div className="relative flex items-center">
            <Icon name="search" size={16} className="pointer-events-none absolute left-3 text-ink-3" />
            <input
              type="search"
              className="field pl-9 text-sm"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={tab === 'ox' ? '예: PAPS, 대회, 한자, 스포츠클럽, 질병, 학교명…' : '예: 유튜브, 챗GPT, 엑셀, 인스타그램…'}
              aria-label="기재요령 검색"
            />
          </div>
        )}

        {tab === 'ox' && (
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
        )}

        {tab === 'sub' && (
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

        {tab === 'limits' && (
          <div className="space-y-3">
            <section className="overflow-hidden rounded-xl border border-line bg-white">
              <div className="border-b border-line bg-bg px-3.5 py-2">
                <p className="text-xs font-extrabold text-ink">2026 항목별 최대 글자 수 · 나이스 바이트 한도 (고 p.208)</p>
                <p className="text-[0.72rem] text-ink-3">한글 3B · 영문/숫자/공백 1B · 줄바꿈 1~2B (한 문단 권장)</p>
              </div>
              <ul className="divide-y divide-line text-sm">
                {BYTE_LIMITS_2026.map((row) => (
                  <li key={row.area} className="space-y-0.5 px-3.5 py-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <b className="text-ink">{row.area}</b>
                      <span className="shrink-0 font-extrabold text-brand tabular-nums">
                        {row.chars} ({row.bytes})
                      </span>
                    </div>
                    {row.note && <p className="text-xs text-ink-3">{row.note}</p>}
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2 rounded-xl border border-line bg-white p-3.5">
              <p className="text-xs font-extrabold text-ink">학년말 학생부 대조 · 마감 · 정정 핵심 체크</p>
              <ul className="space-y-2 text-sm">
                {CLOSING_CHECKLIST_2026.map((c, idx) => (
                  <li key={c.title} className="flex items-start gap-2">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-light text-xs font-extrabold text-brand">{idx + 1}</span>
                    <div className="min-w-0 flex-1">
                      <b className="block text-[0.88rem] text-ink">{c.title}</b>
                      <p className="text-xs leading-relaxed text-ink-3">{c.desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </BottomSheet>
  )
}
