import { useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import BodyFigure from '../../components/BodyFigure'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import standards from '../../data/achievement-standards.json'
import { BODY_DECKS, bodyDeckOf, deckPath } from '../../data/bodyDecks'
import { buildBodySlides, MODEL_SOURCE } from '../../lib/bodySlides'
import { STANDALONE } from '../../lib/standalone'
import PoseHeader from '../tools/pose/PoseHeader'
import { SlideShow } from '../sports/SlidesPage'
import ProjectileLab from './ProjectileLab'

/** 따로 연 페이지(/motion/)는 학생 자료를 읽는 앱 메뉴 없이 간단한 머리만 */
function Header({ title, sub, home }: { title: string; sub: string; home?: string }) {
  return STANDALONE ? <PoseHeader title={title} sub={sub} home={home} /> : <PageHeader title={title} sub={sub} />
}

/** 운동생리학 · 운동역학 수업자료 고르기 */
export default function BodyPage({ field }: { field?: '운동역학' }) {
  return (
    <>
      <Header title={field ?? '운동생리학'} sub="그림 슬라이드 · PPT" />
      <div className="page space-y-3 pb-10">
        {[false, true].map((sport) => {
          const decks = BODY_DECKS.filter((d) => d.field === field && !!d.sport === sport)
          return decks.length > 0 && (
        <section key={String(sport)} className="space-y-2">
        {sport && <h2 className="card-title pt-2">종목별 과학 원리</h2>}
        <div className="grid gap-3 md:grid-cols-2">
          {decks.map((d) => (
            <Link key={d.id} to={deckPath(d)} className="card space-y-2 p-3 transition-transform active:scale-[0.98]">
              <div className="overflow-hidden rounded-xl">
                <BodyFigure fig={d.cover} />
              </div>
              <b className="block px-1 text-lg">{d.name}</b>
              <span className="block px-1 text-sm font-semibold text-ink-3">{d.summary}</span>
            </Link>
          ))}
        </div>
        </section>
          )
        })}
      </div>
    </>
  )
}

const standardText = (code: string) => standards.subjects.flatMap((s) => s.areas.flatMap((a) => a.standards.map((x) => ({ ...x, subject: s.subject })))).find((x) => x.code === code)

/** 부위 자료 한 묶음: 슬라이드 열기 + 장마다 그림 · 선생님 대본 */
export function BodyDeckPage() {
  const { deck = '' } = useParams()
  const d = bodyDeckOf(deck)
  if (!d) return <Navigate to="/body" replace />
  return (
    <>
      <Header title={d.name} sub={d.summary} home={d.field ? '/mechanics' : '/body'} />
      <div className="page space-y-4 pb-10">
        <Link to={`${deckPath(d)}/slides`} className="btn btn-primary w-full text-lg">
          <Icon name="play" /> 슬라이드 열기 · PPT 받기
        </Link>
        {d.links?.map((l) => (
          <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="btn btn-soft w-full">
            {l.label} ↗
          </a>
        ))}
        {d.caution && <p className="rounded-xl bg-caution-light p-3 font-bold text-caution">{d.caution}</p>}
        <p className="hint">누를 때마다 그림이 한 단계씩 바뀌어요. PPT에서는 단계마다 한 장이고, 아래 대본은 발표자 노트에 들어가요.</p>
        {d.lab && <ProjectileLab />}
        {d.scenes.map((s, i) => (
          <section key={s.title} className="card space-y-3">
            <h2 className="card-title">
              <span className="mr-1.5 text-brand">{i + 1}</span>
              {s.title}
            </h2>
            <div className="overflow-hidden rounded-xl">
              <BodyFigure fig={s.steps[s.flow ? 0 : s.steps.length - 1].fig} />
            </div>
            <p className="font-bold">{s.steps.map((x) => x.k).join(s.flow ? ' → ' : ' · ')}</p>
            <ul className="list-disc space-y-1 pl-5 text-[0.95rem] text-ink-2">
              {s.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            <p className="hint">근거: {s.ref}</p>
          </section>
        ))}
        <section className="card space-y-2">
          <h2 className="card-title">관련 성취기준 (2022 개정)</h2>
          {d.standards.map((c) => {
            const x = standardText(c)
            return (
              <p key={c} className="text-[0.95rem]">
                <b>{c}</b> {x?.text} <span className="text-ink-3">({x?.subject})</span>
              </p>
            )
          })}
        </section>
        <section className="card space-y-1">
          <h2 className="card-title">출처</h2>
          {[...d.sources, MODEL_SOURCE].map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="block text-sm font-semibold text-brand underline">
              {s.label}
            </a>
          ))}
        </section>
      </div>
    </>
  )
}

export function BodySlidesPage() {
  const { deck = '' } = useParams()
  const d = bodyDeckOf(deck)
  const slides = useMemo(() => (d ? buildBodySlides(d) : []), [d])
  if (!d) return <Navigate to="/body" replace />
  return <SlideShow key={deck} name={d.name} slides={slides} download={async () => (await import('../../lib/bodyPptx')).downloadBodyPptx(d)} />
}
