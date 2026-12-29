import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { decksOfSport, deckPath } from '../../data/bodyDecks'
import Collapse from '../../components/Collapse'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import RulePoster, { rulePosterSvg } from '../../components/RulePoster'
import { sportOf, type SportGuide } from '../../data/sports'
import { SPORT_POSTERS } from '../../data/sportPosters'
import { downloadSvgPng } from '../../lib/rulePoster'
import { REF_BOARDS } from '../../data/refCalls'
import { SPORT_KEYS } from '../../data/sportKeys'
import { TACTIC_PRESETS, tacticSectionOf } from '../../data/tacticPresets'
import { tacticPresetLink } from '../../lib/teamExport'
import { useApp } from '../../state/AppContext'
import { teachesOf } from '../../data/sportSkills'
import { TeachPanels } from '../../components/TeachFigure'
import { FigureView, KeyImageGrid, KeyVisual } from './SlideView'

/** 종목 한 개: 공식 규칙서를 줄인 요약. 줄마다 조항, 맨 아래 출처(규칙서 판) */
export default function SportGuidePage() {
  const { sport = '' } = useParams()
  const { settings } = useApp()
  const s = sportOf(sport)
  if (!s) return <Navigate to="/sports" replace />
  return (
    <>
      <PageHeader title={`${s.emoji} ${s.name}`} sub={s.summary} back />
      <div className="page space-y-3 pb-10">
        {/* 슬라이드 · 보조심판: PC에서는 나란히 */}
        <div className="grid gap-3 md:grid-cols-2">
        <Link to={`/sports/${s.id}/slides`} className="flex min-h-[64px] items-center gap-3 rounded-3xl bg-brand px-5 text-white shadow-[var(--shadow-float)] active:scale-[0.99]">
          <Icon name="play" />
          <span className="min-w-0 flex-1">
            <b className="block">슬라이드로 보기 · PPT로 받기</b>
            <span className="text-sm font-semibold text-white/85">빔 화면에 띄워 수업 · 경기장 그림 · 사진 포함</span>
          </span>
          <Icon name="chevronRight" />
        </Link>
        {decksOfSport(s.id).map((d) => (
          <Link key={d.id} to={deckPath(d)} className="flex min-h-[56px] items-center gap-3 rounded-3xl bg-white px-5 shadow-[var(--shadow-card)] active:scale-[0.99]">
            <Icon name="bolt" className="text-brand" />
            <span className="min-w-0 flex-1">
              <b className="block">과학 원리: {d.name}</b>
              <span className="text-sm font-semibold text-ink-3">{d.summary} · PPT</span>
            </span>
            <Icon name="chevronRight" className="text-ink-3" />
          </Link>
        ))}
        {REF_BOARDS[s.id] && (
          <Link to={`/sports/${s.id}/referee`} className="flex min-h-[56px] items-center gap-3 rounded-3xl bg-white px-5 shadow-[var(--shadow-card)] active:scale-[0.99]">
            <Icon name="flag" className="text-brand" />
            <span className="min-w-0 flex-1">
              <b className="block">보조심판</b>
              <span className="text-sm font-semibold text-ink-3">판정 버튼 · 점수 · 팀 파울 · AI에게 묻기</span>
            </span>
            <Icon name="chevronRight" className="text-ink-3" />
          </Link>
        )}
        </div>
        {SPORT_KEYS[s.id] && (
          <section className="space-y-2">
            <p className="card-title px-1">{s.name.replace(/\s*\(.*\)\s*$/, '')}다운 핵심 규칙</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {SPORT_KEYS[s.id].keys.map((k, i) => (
                <li key={k.title} className="overflow-hidden rounded-3xl bg-[#000] text-white shadow-[var(--shadow-card)]">
                  <div className="p-2">
                    <KeyVisual k={k} />
                  </div>
                  <div className="px-4 pb-4">
                    <p className="text-lg font-black">
                      <span className="mr-1.5 text-[#2997ff]">{i + 1}</span>
                      {k.title}
                    </p>
                    <p className="mt-1 leading-relaxed font-semibold text-white/90">{k.line}</p>
                    {k.why && <p className="mt-1 text-sm leading-relaxed text-[#a1a1a6]">{k.why}</p>}
                    <p className="mt-1.5 text-xs font-bold text-[#86868b]">[{k.ref}]</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {/* 같은 핵심 규칙을 한 장 그림으로 (빔 · 인쇄 · 단톡방용) — 카드 다음에 */}
        {SPORT_KEYS[s.id] && <PosterSection s={s} />}
        <p className="hint px-1">공식 규칙서를 직접 읽고 쉬운 말로 줄였어요. 작은 글씨 [ ]가 규칙서 조항이에요. 학교 수업에서는 시간 · 점수를 줄여 써도 돼요.</p>
        {s.sections.map((sec, i) => (
          <Collapse key={sec.title} title={<b className="text-ink">{sec.title}</b>} sub={`${sec.items.length}가지`} defaultOpen={i < 2} className="card px-2 py-1">
            {sec.lead && <p className="mx-2 mb-2 rounded-2xl bg-brand-light p-3 font-bold text-brand-ink">{sec.lead}</p>}
            {sec.specs && sec.specs.length > 0 && (
              <table className="mx-2 mb-2 w-[calc(100%-1rem)] text-left text-sm">
                <tbody>
                  {sec.specs.map((sp) => (
                    <tr key={sp.label} className="border-b border-line">
                      <th className="py-1.5 pr-2 font-bold text-ink-2">{sp.label}</th>
                      <td className="py-1.5 font-extrabold tabular-nums">
                        {sp.value}
                        {sp.ref && <span className="ml-1 text-xs font-bold text-ink-3">[{sp.ref}]</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {sec.figure && (
              <div className="mx-2 mb-2">
                <FigureView figure={sec.figure} compact />
              </div>
            )}
            <ul className="space-y-2 px-2 pb-3">
              {sec.items.map((it) => (
                <li key={it.t} className="flex gap-2 leading-relaxed">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                  <span className="min-w-0 flex-1">
                    {it.t}
                    {it.ref && <span className="ml-1 whitespace-nowrap text-xs font-bold text-ink-3">[{it.ref}]</span>}
                  </span>
                </li>
              ))}
            </ul>
            {teachesOf(s.id, sec.title).map((t) => (
              <Collapse key={t.title + (t.part ?? '')} title={<b className="text-ink">{t.title}{t.part ? ` (${t.part})` : ''}</b>} className="mx-2 mb-2 rounded-2xl bg-fill px-1">
                <div className="space-y-2 px-2 pb-3">
                  <p className="leading-relaxed">{t.line}</p>
                  <TeachPanels fig={t.fig} title={t.title} className={`grid gap-2 overflow-hidden rounded-2xl bg-black p-2 ${'pics' in t.fig ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-3'}`} />
                  {t.tip && <p className="text-sm leading-relaxed font-bold text-ink-2">{t.tip}</p>}
                </div>
              </Collapse>
            ))}
            {sec.title === tacticSectionOf(s.id) && TACTIC_PRESETS[s.id] && (
              <div className="mx-2 mb-3 space-y-1.5">
                <p className="text-sm font-bold text-ink-2">전술보드에서 보기 · 수업용 예시 (▶ 재생으로 움직임을 보여 줘요)</p>
                <div className="flex flex-wrap gap-1.5">
                  {TACTIC_PRESETS[s.id].map((t) => (
                    <a key={t.id} className="btn btn-soft min-h-[44px] px-3 text-sm" href={tacticPresetLink(settings.tacticUrl, t.id)} target="_blank" rel="noopener noreferrer">
                      <Icon name="play" size={16} className="mr-1" />
                      {t.name}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </Collapse>
        ))}

        {s.bracket && (
          <section className="card space-y-3">
            <p className="card-title">
              <Icon name="medal" className="mr-1 inline text-brand" size={20} />
              {s.name} 리그전 · 토너먼트 만들기
            </p>
            <p className="hint">SPORTS BRACKET(팀 편성 · 대진표 앱)에서 만들어요. 아래 순서대로 고르면 돼요.</p>
            <ol className="space-y-2">
              <li className="rounded-2xl bg-fill p-3">
                <b>① 명단 보내기</b>
                <span className="block text-sm text-ink-2">수업반 명단을 복사해 [팀편성] 탭의 일괄 입력에 붙여 넣고 팀을 나눠요.</span>
              </li>
              <li className="rounded-2xl bg-fill p-3">
                <b>② [대회설정] 탭</b>
                <ul className="mt-1 space-y-0.5 text-sm text-ink-2">
                  <li>
                    방식: <b className="text-ink">{s.bracket.formats}</b>
                  </li>
                  <li>
                    스코어 방식: <b className="text-ink">{s.bracket.scoreMode}</b>
                  </li>
                  <li>
                    승점(리그전): 승 <b className="text-ink">{s.bracket.points.win}</b> · 무 <b className="text-ink">{s.bracket.points.draw}</b> · 패 <b className="text-ink">{s.bracket.points.loss}</b>
                    <span className="block text-xs text-ink-3">{s.bracket.pointsNote}</span>
                  </li>
                  <li>
                    득점자 기록: <b className="text-ink">{s.bracket.scorer ? '켜기' : '끄기'}</b>
                  </li>
                </ul>
              </li>
              <li className="rounded-2xl bg-fill p-3">
                <b>③ 알아 둘 것</b>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink-2">
                  {s.bracket.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </li>
            </ol>
            <Link to="/tools/apps" className="btn btn-primary w-full">
              <Icon name="share" /> 반 명단 보내기 · SPORTS BRACKET 열기
            </Link>
          </section>
        )}

        <section className="card space-y-2">
          <p className="card-title">출처</p>
          <ul className="space-y-2">
            {s.sources.map((src) => (
              <li key={src.url} className="text-sm leading-snug">
                <a href={src.url} target="_blank" rel="noreferrer" className="font-bold text-brand underline">
                  {src.label}
                </a>
                <span className="block text-ink-3">{src.edition}</span>
              </li>
            ))}
          </ul>
          <p className="hint">규칙은 바뀔 수 있어요. 대회에 나갈 때는 그 대회 요강과 최신 규칙서를 확인하세요. 링크는 누를 때만 열려요(앱이 미리 불러오지 않음).</p>
        </section>
      </div>
    </>
  )
}

const BASE = import.meta.env.BASE_URL

/** 한 장으로 보는 규칙 (2026-11-03): 선생님이 만든 그림 + 앱이 그린 핵심 규칙 포스터. 빔 · 인쇄 · 단톡방에 그림 파일로 */
function PosterSection({ s }: { s: SportGuide }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const save = async () => {
    setBusy(true)
    setErr('')
    try {
      await downloadSvgPng(rulePosterSvg(s), `${s.name} 핵심 규칙.png`)
    } catch {
      setErr('그림을 만들지 못했어요. 다시 눌러 보세요.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="space-y-2">
      <p className="card-title px-1">한 장으로 보는 규칙</p>
      <div className="grid items-start gap-3 md:grid-cols-2">
      {(SPORT_POSTERS[s.id] ?? []).map((p) => (
        <figure key={p.src} className="overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-card)]">
          <a href={`${BASE}${p.src}`} target="_blank" rel="noreferrer">
            <img src={`${BASE}${p.src}`} alt={p.title} className="w-full" loading="lazy" />
          </a>
          <figcaption className="space-y-1.5 p-3 text-sm">
            <p className="flex items-center gap-2">
              <b className="min-w-0 flex-1">{p.title}</b>
              <span className="text-ink-3">{p.credit}</span>
              <a href={`${BASE}${p.src}`} download className="font-bold text-brand underline">
                받기
              </a>
            </p>
            {p.note && <p className="rounded-2xl bg-[#fff6d6] p-2.5 leading-relaxed font-semibold text-[#6b4e00]">바로잡기 — {p.note}</p>}
          </figcaption>
        </figure>
      ))}
      {KeyImageGrid({ sportId: s.id, className: 'rounded-3xl bg-white p-2 shadow-[var(--shadow-card)]' }) ?? (
      <figure className="overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-card)]">
        <div className="[&>svg]:h-auto [&>svg]:w-full">
          <RulePoster sport={s} />
        </div>
        <figcaption className="flex items-center gap-2 p-3 text-sm">
          <span className="min-w-0 flex-1 text-ink-3">위 핵심 규칙을 PE LOG가 한 장으로 그렸어요. 빔 · 인쇄 · 단톡방에 그림으로 쓰세요.</span>
          <button type="button" onClick={save} disabled={busy} className="btn btn-primary shrink-0 px-4">
            <Icon name="download" /> {busy ? '만드는 중…' : '그림 받기'}
          </button>
        </figcaption>
        {err && <p className="px-3 pb-3 text-sm font-bold text-danger">{err}</p>}
      </figure>
      )}
      </div>
    </section>
  )
}
