import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import BodyFigure from '../../components/BodyFigure'
import CourtDiagram from '../../components/CourtDiagram'
import RulePoster from '../../components/RulePoster'
import RuleVisual, { NETBALL_AREAS, NETBALL_ORDER, type NetballPos } from '../../components/RuleVisual'
import { sportOf, type Figure } from '../../data/sports'
import { solved, type BodyFig } from '../../data/bodyDecks'
import { PHOTOS, photoCredit } from '../../data/sportPhotos'
import { SPORT_KEYS, type KeyRule } from '../../data/sportKeys'
import { bodySrc } from '../../components/Body3d'
import { TeachFigure, TeachPanels } from '../../components/TeachFigure'
import { teachImage, type Slide } from '../../lib/sportSlides'

const BASE = import.meta.env.BASE_URL

/** 그림 한 개: 경기장(직접 그림) 또는 사진(저작자 · 라이선스 함께) — 종목 안내 화면(흰 바탕)에서 쓴다 */
export function FigureView({ figure, compact = false }: { figure: Figure; compact?: boolean }) {
  if (figure.kind === 'court')
    return (
      <figure className="space-y-1">
        <CourtDiagram court={figure.court} />
        <figcaption className={`text-center text-ink-3 ${compact ? 'text-xs' : 'text-sm'}`}>{figure.caption}</figcaption>
      </figure>
    )
  const p = PHOTOS[figure.photo]
  if (!p) return null
  return (
    <figure className="space-y-1">
      <img src={`${BASE}${p.src}`} alt={figure.caption} className="mx-auto max-h-[46vh] w-auto rounded-xl object-contain" loading="lazy" />
      <figcaption className={`text-center text-ink-3 ${compact ? 'text-xs' : 'text-sm'}`}>
        {figure.caption}
        <span className="block text-[0.7em]">
          {photoCredit(p)}
        </span>
      </figcaption>
    </figure>
  )
}

/** 넷볼 구역 그림 + 포지션 고르기 (누르면 그 선수가 갈 수 있는 구역만 밝게) */
export function ZonesPicker({ dark = true }: { dark?: boolean }) {
  const [pos, setPos] = useState<NetballPos | null>(null)
  return (
    <div className="space-y-2">
      <RuleVisual v={{ kind: 'zones', pos }} />
      <div className="flex flex-wrap justify-center gap-1.5" role="radiogroup" aria-label="포지션">
        {NETBALL_ORDER.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={pos === p}
            title={NETBALL_AREAS[p].name}
            onClick={(e) => {
              e.stopPropagation()
              setPos(pos === p ? null : p)
            }}
            className={`min-h-[40px] min-w-[46px] rounded-full px-3 text-[clamp(0.8rem,1.4vw,1.05rem)] font-extrabold transition-colors ${
              pos === p ? 'bg-[#2997ff] text-white' : dark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-fill text-ink'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  )
}

/** 핵심 규칙이 모두 가르치는 그림(img)이면 그 그림들을 한 장에 (2026-12-14) — 아니면 null */
export function KeyImageGrid({ sportId, className = '' }: { sportId: string; className?: string }) {
  const keys = SPORT_KEYS[sportId]?.keys ?? []
  if (!keys.length || !keys.every((k) => k.img)) return null
  return (
    <div className={`grid gap-[1.5%] ${keys.length === 4 ? 'grid-cols-2' : 'grid-cols-3'} ${className}`}>
      {keys.map((k) => (
        <img key={k.title} src={`${BASE}${k.img}`} alt={k.title} className="h-full min-h-0 w-full rounded-xl object-contain" />
      ))}
    </div>
  )
}

/** 핵심 규칙 그림: 넷볼 구역은 포지션을 고를 수 있게 */
export function KeyVisual({ k, dark = true }: { k: KeyRule; dark?: boolean }) {
  if (k.img) return <img src={`${BASE}${k.img}`} alt={k.title} className="w-full rounded-2xl object-cover" />
  return k.visual.kind === 'zones' ? <ZonesPicker dark={dark} /> : <RuleVisual v={k.visual} />
}

const show = (on: boolean) => `transition-[opacity,transform] duration-500 ${on ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 translate-y-3'}`
const Eyebrow = ({ n, label }: { n?: string | number; label: string }) => (
  <p className="text-[clamp(0.9rem,1.7vw,1.35rem)] font-bold text-[#a1a1a6]">
    {n !== undefined && <span className="mr-2 text-[#2997ff]">{n}</span>}
    {label}
  </p>
)
const H = ({ children }: { children: ReactNode }) => <h2 className="mt-1 text-[clamp(1.7rem,4.2vw,3.4rem)] leading-[1.15] font-black tracking-tight text-white">{children}</h2>
const Ref = ({ r }: { r: string }) => <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[clamp(0.75rem,1.3vw,1rem)] font-bold text-[#a1a1a6]">[{r}]</span>

/** 사진 띠: 가로 화면은 왼쪽에 크게 깔고 오른쪽으로, 세로 화면(tall)은 위에 깔고 아래로 검게 녹인다 */
const BLEED = 'absolute inset-y-0 left-0 tall:inset-x-0 tall:top-0 tall:bottom-auto tall:w-full'
const BLEED_FADE = 'absolute inset-0 bg-gradient-to-r tall:bg-gradient-to-b'

/** 사진을 왼쪽에 크게 깔고 오른쪽으로 검게 녹이기 (참고 강의 사이트 방식) */
function PhotoBleed({ photo, caption }: { photo: string; caption?: string }) {
  const p = PHOTOS[photo]
  if (!p) return null
  return (
    <div className={`${BLEED} w-[58%] tall:h-[34%]`}>
      <img src={`${BASE}${p.src}`} alt={caption ?? ''} className="h-full w-full object-cover" />
      <div className={`${BLEED_FADE} from-transparent via-black/30 to-black`} />
      <p className="absolute bottom-2 left-3 text-[0.65rem] text-white/60">
        {photoCredit(p)}
      </p>
    </div>
  )
}

/** 그림이 주인공인 장: 가로 = 왼쪽 그림 · 오른쪽 핵심어, 세로 = 위 그림 · 아래 핵심어 */
function FigureSlide({ fig, children }: { fig: BodyFig; children: ReactNode }) {
  return (
    <div className="grid h-full grid-cols-[1.9fr_1fr] items-center gap-[2%] overflow-y-auto bg-black p-[2%] tall:grid-cols-1 tall:content-start tall:gap-[3cqh] tall:p-[4%] tall:pt-[6cqh]">
      <div className="min-w-0 overflow-hidden rounded-2xl">
        <BodyFigure fig={fig} />
      </div>
      <div className="min-w-0 pr-[3%] tall:px-[2%]">{children}</div>
    </div>
  )
}

/** 슬라이드 한 장 (16:9, 검은 화면). step = 지금까지 연 단계 수 */
export default function SlideView({ slide, step = 99 }: { slide: Slide; step?: number }) {
  if (slide.kind === 'cover')
    return (
      <div className="relative h-full overflow-hidden bg-black">
        {slide.cover && (
          <div className={`${BLEED} w-[62%] tall:h-[42%]`}>
            <img src={`${BASE}${slide.cover.src}`} alt="" className="h-full w-full object-cover" />
            <div className={`${BLEED_FADE} from-transparent via-black/40 to-black`} />
            <p className="absolute bottom-2 left-3 text-[0.65rem] text-white/60">
              {photoCredit(slide.cover)}
            </p>
          </div>
        )}
        {slide.fig && (
          <div className="absolute inset-y-0 left-0 flex w-[56%] items-center p-[2%] tall:inset-x-0 tall:bottom-auto tall:h-[42%] tall:w-full tall:justify-center">
            <BodyFigure fig={slide.fig} />
          </div>
        )}
        <div className={`relative flex h-full flex-col justify-center p-[5%] ${slide.fig ? 'ml-[54%] tall:ml-0 tall:justify-start tall:pt-[44cqh]' : slide.cover ? 'ml-[48%] tall:ml-0 tall:justify-start tall:pt-[44cqh]' : ''}`}>
          <Eyebrow label={slide.group} />
          {/* 띄어쓰기에서만 줄을 바꾼다. 여섯 글자 넘는 낱말(플라잉디스크)은 사진 옆 칸에 한 줄로 들어가게 조금 작게 (2026-11-15) */}
          <h1
            className={`mt-2 ${Math.max(...slide.title.split(' ').map((w) => w.length)) > 5 ? 'text-[clamp(2.4rem,6.2vw,5rem)]' : 'text-[clamp(2.8rem,8vw,6.5rem)]'} leading-none font-black tracking-tight text-white [word-break:keep-all]`}
          >
            {slide.title}
          </h1>
          <p className="mt-4 text-[clamp(1rem,2.2vw,1.7rem)] font-semibold text-[#a1a1a6]">{slide.sub}</p>
          {slide.keys.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {slide.keys.map((k, i) => (
                <span key={k} className="rounded-full bg-white/10 px-3 py-1.5 text-[clamp(0.8rem,1.4vw,1.1rem)] font-bold text-white">
                  <span className="mr-1 text-[#2997ff]">{i + 1}</span>
                  {k}
                </span>
              ))}
            </div>
          )}
          <p className="mt-8 text-[clamp(0.7rem,1.1vw,0.9rem)] text-white/40">PE LOG · 체육수업 종합 플랫폼</p>
        </div>
      </div>
    )

  if (slide.kind === 'poster') {
    const sp = sportOf(slide.sportId)
    return (
      <div className="flex h-full flex-col items-center justify-center bg-black p-[1.5%]">
        {slide.poster ? (
          <>
            <img src={`${BASE}${slide.poster.src}`} alt={slide.poster.title} className="min-h-0 w-full flex-1 object-contain" />
            <p className="mt-1 max-w-[95%] text-center text-[clamp(0.65rem,1.1vw,0.95rem)] leading-snug text-white/70">
              {slide.poster.credit}
              {slide.poster.note && <span className="text-[#ffd60a]"> · 바로잡기 — {slide.poster.note}</span>}
            </p>
          </>
        ) : (
          sp && (KeyImageGrid({ sportId: sp.id, className: 'h-full w-full content-center' }) ?? (
            <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full">
              <RulePoster sport={sp} slide />
            </div>
          ))
        )}
      </div>
    )
  }

  if (slide.kind === 'key' && slide.key.img)
    // 가르치는 그림(제목 · 키워드가 그림 안에)이 장 전체
    return (
      <div className="flex h-full items-center justify-center bg-black p-[1.5%]">
        <img src={`${BASE}${slide.key.img}`} alt={slide.key.title} className="max-h-full max-w-full rounded-2xl object-contain" />
      </div>
    )
  if (slide.kind === 'key')
    return (
      <div className="grid h-full grid-cols-1 items-center gap-[4%] overflow-y-auto bg-black p-[4%] md:grid-cols-[1.15fr_1fr] tall:grid-cols-1! tall:content-center tall:gap-[3cqh] tall:p-[5%]">
        <div className="min-h-0 tall:mx-auto tall:w-full tall:max-w-[60cqh]">
          <KeyVisual k={slide.key} />
        </div>
        <div className="min-h-0">
          <Eyebrow n={slide.no} label={`핵심 규칙 · ${slide.total}가지 중`} />
          <H>{slide.key.title}</H>
          <p className={`mt-[6%] text-[clamp(1.1rem,2.5vw,2rem)] leading-snug font-bold text-white ${show(step >= 1)}`}>{slide.key.line}</p>
          {slide.key.why && <p className={`mt-4 text-[clamp(0.95rem,1.9vw,1.5rem)] leading-snug font-semibold text-[#a1a1a6] ${show(step >= 2)}`}>{slide.key.why}</p>}
          <div className={`mt-5 ${show(step >= 1)}`}>
            <Ref r={slide.key.ref} />
          </div>
        </div>
      </div>
    )

  if (slide.kind === 'teach') {
    const { title, part, line, tip, fig } = slide.teach
    return (
      <div className="flex h-full flex-col justify-center overflow-y-auto bg-black p-[3%] tall:justify-start tall:p-[5%] tall:pt-[7cqh]">
        <Eyebrow n={slide.chapter} label={`${slide.label}${part ? ` · ${part}` : ''}`} />
        <h2 className="text-[clamp(1.5rem,3.4vw,2.8rem)] leading-tight font-black text-white">{title}</h2>
        <p className="mt-1 text-[clamp(1rem,1.9vw,1.55rem)] leading-snug font-bold text-white [word-break:keep-all]">{line}</p>
        <div className="mt-[1.5%] tall:hidden">
          <TeachFigure fig={fig} title={title} />
        </div>
        <TeachPanels fig={fig} title={title} className="hidden tall:mt-3 tall:grid tall:gap-2" />
        {tip && <p className="mt-[1.5%] text-[clamp(0.95rem,1.8vw,1.45rem)] leading-snug font-bold text-[#ffd60a] [word-break:keep-all]">{tip}</p>}
      </div>
    )
  }

  if (slide.kind === 'quiz') {
    const open = step >= 1
    return (
      <div className="flex h-full flex-col items-center justify-center bg-black p-[5%] text-center">
        <Eyebrow n={`Q${slide.no}`} label={`O / X 퀴즈 · ${slide.total}문제`} />
        <p className="mt-4 max-w-[85%] text-[clamp(1.5rem,3.8vw,3rem)] leading-tight font-black text-white">{slide.quiz.q}</p>
        <div className="mt-[4%] flex items-center gap-[6%]">
          {(['O', 'X'] as const).map((m) => {
            const right = (m === 'O') === slide.quiz.a
            return (
              <span
                key={m}
                className={`grid aspect-square w-[clamp(4rem,11vw,8.5rem)] place-items-center rounded-full text-[clamp(2.4rem,6vw,5rem)] font-black transition-all duration-500 ${
                  !open ? 'bg-white/10 text-white' : right ? (m === 'O' ? 'scale-110 bg-[#30d158] text-black' : 'scale-110 bg-[#ff453a] text-white') : 'bg-white/5 text-white/20'
                }`}
              >
                {m}
              </span>
            )
          })}
        </div>
        <div className={`mt-[4%] max-w-[80%] ${show(open)}`}>
          <p className="text-[clamp(1rem,2.2vw,1.7rem)] font-bold text-white">{slide.quiz.why}</p>
          <div className="mt-3">
            <Ref r={slide.quiz.ref} />
          </div>
        </div>
      </div>
    )
  }

  if (slide.kind === 'scene') {
    const { steps, title } = slide.scene
    const at = Math.min(step, steps.length - 1)
    return (
      <FigureSlide fig={steps[at].fig}>
        <Eyebrow n={slide.chapter} label={title} />
        <div aria-live="polite">
          <H>{steps[at].k}</H>
          <p className="mt-[5%] text-[clamp(1.1rem,2.4vw,2rem)] leading-snug font-bold text-white [word-break:keep-all]">{steps[at].line}</p>
        </div>
        <p className="mt-[8%] flex flex-wrap gap-1.5" aria-label={`${steps.length}단계 중 ${at + 1}단계`}>
          {steps.map((_, k) => (
            <span key={k} className={`h-2.5 rounded-full ${k === at ? 'w-7 bg-[#2997ff]' : k < at ? 'w-2.5 bg-white/60' : 'w-2.5 bg-white/20'}`} />
          ))}
        </p>
      </FigureSlide>
    )
  }

  if (slide.kind === 'ask') {
    const { ask } = slide
    const open = step >= 1
    const order = Array.isArray(ask.answer) ? ask.answer : null
    const body = (
      <>
        <Eyebrow n={`Q${slide.no}`} label={`${order ? '순서 맞히기' : '확인 문제'} · ${slide.total}문제`} />
        <h2 className="mt-2 text-[clamp(1.5rem,3.2vw,2.7rem)] leading-tight font-black text-white [word-break:keep-all]">{ask.q}</h2>
        <ol className={`mt-[4%] grid gap-2 ${ask.fig ? '' : 'md:grid-cols-2 tall:grid-cols-1!'}`}>
          {(order && open ? order : ask.options.map((_, k) => k)).map((o, k) => {
            const right = open && (order !== null || o === ask.answer)
            return (
              <li key={o} className={`rounded-xl px-4 py-2.5 text-[clamp(1rem,2.1vw,1.7rem)] font-bold ${right ? 'bg-[#30d158] text-black' : open ? 'bg-white/5 text-white/40' : 'bg-white/10 text-white'}`}>
                {order && !open ? '· ' : `${k + 1}. `}
                {ask.options[o]}
              </li>
            )
          })}
        </ol>
        <p className={`mt-[4%] text-[clamp(1rem,2vw,1.6rem)] leading-snug font-bold text-white [word-break:keep-all] ${show(open)}`}>{ask.why}</p>
      </>
    )
    // 답을 열면 그림의 '?'도 이름으로
    return ask.fig ? <FigureSlide fig={open ? solved(ask.fig) : ask.fig}>{body}</FigureSlide> : <div className="flex h-full flex-col justify-center overflow-y-auto bg-black p-[6%]">{body}</div>
  }

  if (slide.kind === 'sources')
    return (
      <div className="h-full overflow-y-auto bg-black p-[4%] text-white">
        <Eyebrow label="자료" />
        <H>{slide.title}</H>
        <ul className="mt-4 space-y-2 text-[clamp(0.85rem,1.6vw,1.2rem)]">
          {slide.sources.map((s, i) => (
            <li key={`${i}-${s.url}`}>
              <b>{s.label}</b> <span className="text-[#a1a1a6]">({s.edition})</span>
              <span className="block break-all text-sm text-[#86868b]">{s.url}</span>
            </li>
          ))}
        </ul>
        {slide.photos.length > 0 && (
          <>
            <p className="mt-5 font-bold">사진 · 그림 (자유 이용)</p>
            <ul className="mt-1 space-y-1 text-sm text-[#a1a1a6]">
              {slide.photos.map((p) => (
                <li key={p.src}>
                  {photoCredit(p).replace(/^(사진|그림): /, '')} · <span className="break-all text-[#86868b]">{p.url}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {slide.posters.length > 0 && (
          <>
            <p className="mt-5 font-bold">그림</p>
            <ul className="mt-1 space-y-1 text-sm text-[#a1a1a6]">
              {slide.posters.map((p) => (
                <li key={p.src}>
                  {p.title} — {p.credit}
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-4 text-sm text-[#86868b]">{slide.note ?? '경기장 · 핵심 규칙 그림은 규칙서 내용으로 PE LOG가 직접 그렸어요. 규칙 요약은 규칙서를 읽고 쉬운 말로 줄인 것이에요(원문 아님).'}</p>
      </div>
    )

  const teach = teachImage(slide)
  if (teach)
    return (
      <div className="flex h-full items-center justify-center bg-black p-[1.5%]">
        <img src={`${BASE}${teach.src}`} alt={slide.kind === 'section' ? slide.title : ''} className="max-h-full max-w-full rounded-2xl object-contain" />
      </div>
    )
  return <SectionSlide slide={slide} step={step} />
}

/**
 * 넘치면 글 칸을 줄인다 (2026-11-02): 제목이 길거나 규격 칸 · 줄이 많은 장(경기장 · 용구)이 가로 화면에서 아래가 잘렸다.
 * 아직 안 나온 줄도 자리를 차지하므로 처음 한 번 맞춘 크기가 끝까지 같다. 세로 화면(tall)은 밀어 보기라 줄이지 않는다.
 */
const FIT_MIN = 0.65
function useFitColumn(dep: unknown) {
  const col = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  useLayoutEffect(() => {
    const c = col.current
    const ul = list.current
    if (!c || !ul) return
    const fit = () => {
      c.style.zoom = '1'
      if (getComputedStyle(ul).overflowY !== 'hidden') return
      // 숨은 줄의 살짝 내려간 자리(translate) 만큼은 넘친 것으로 보지 않는다
      const over = () => ul.scrollHeight - ul.clientHeight > 14
      let z = 1
      while (over() && z > FIT_MIN) {
        z = Math.round((z - 0.05) * 100) / 100
        c.style.zoom = String(z)
      }
    }
    fit()
    const box = c.closest('[class*="container-name:slide"]') ?? c.parentElement
    if (!box || typeof ResizeObserver === 'undefined') return
    let w = box.clientWidth
    const ro = new ResizeObserver(() => {
      if (box.clientWidth === w) return
      w = box.clientWidth
      fit()
    })
    ro.observe(box)
    return () => ro.disconnect()
  }, [dep])
  return { col, list }
}

function SectionSlide({ slide, step }: { slide: Extract<Slide, { kind: 'section' }>; step: number }) {
  const { col, list } = useFitColumn(slide)
  // 절 (장 번호 · 큰 제목 · 하나씩 나타나는 줄 · 큰 숫자 칸 · 그림)
  const fig = slide.figure?.kind === 'photo' ? slide.figure : null
  // 삽화 · 도식은 자르지 않고 흰 카드 안에 (경기장 그림처럼 오른쪽 칸)
  const ill = fig && PHOTOS[fig.photo]?.illust ? fig : null
  const photo = ill ? null : fig
  const court = slide.figure?.kind === 'court' ? slide.figure : null
  const specOffset = slide.specs?.length ? 1 : 0
  if (court?.big)
    return (
      <div className="relative flex h-full flex-col overflow-hidden bg-black p-[3%] tall:overflow-y-auto">
        <Eyebrow n={slide.chapter} label={slide.title} />
        <H>{slide.lead ?? slide.title}</H>
        {slide.notes && <p className="mt-[1%] text-[clamp(0.9rem,1.8vw,1.4rem)] font-bold text-[#2997ff]">{slide.items.map((it) => it.t).join('   ·   ')}</p>}
        <figure className="mt-[1.5%] flex min-h-0 flex-1 flex-col items-center justify-center">
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl [&>svg]:h-full [&>svg]:w-auto tall:[&>svg]:h-auto tall:[&>svg]:w-full">
            <CourtDiagram court={court.court} />
          </div>
          <figcaption className="mt-2 text-center text-[clamp(0.7rem,1.2vw,0.95rem)] text-[#86868b]">{court.caption}</figcaption>
        </figure>
      </div>
    )
  return (
    <div className="relative h-full overflow-hidden bg-black">
      {photo && <PhotoBleed photo={photo.photo} caption={photo.caption} />}
      <div
        className={`relative grid h-full gap-[3%] p-[3.5%] tall:overflow-y-auto tall:p-[5%] ${photo ? 'ml-[46%] tall:ml-0 tall:pt-[38cqh]' : ill && PHOTOS[ill.photo].ai ? 'md:grid-cols-[1fr_2.2fr] tall:grid-cols-1! tall:content-start' : court || ill ? 'md:grid-cols-[1fr_1.1fr] tall:grid-cols-1! tall:content-start' : slide.pose ? 'md:grid-cols-[1.7fr_1fr] tall:grid-cols-1! tall:content-start' : ''}`}
      >
        <div ref={col} className="flex min-h-0 flex-col">
          <Eyebrow n={slide.chapter} label={slide.part ? `${slide.title} · ${slide.part}` : slide.title} />
          <H>{slide.lead ?? slide.title}</H>
          {slide.specs && slide.specs.length > 0 && (
            <div className={`mt-[3%] grid gap-2 ${slide.specs.length > 3 ? 'grid-cols-2' : 'grid-cols-3'} ${show(step >= 1)}`}>
              {slide.specs.map((s) => (
                <div key={s.label} className="rounded-xl bg-[#1d1d1f] px-3 py-2">
                  <p className="text-[clamp(0.7rem,1.2vw,0.95rem)] font-bold text-[#a1a1a6]">{s.label}</p>
                  <p className="text-[clamp(0.95rem,1.9vw,1.5rem)] leading-tight font-black text-white tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
          )}
          <ul ref={list} className="mt-[3%] min-h-0 space-y-[1.2%] overflow-hidden pb-1 tall:overflow-visible tall:pb-4">
            {slide.items.map((it, i) => (
              <li key={it.t} className={`flex gap-3 leading-snug text-[#f5f5f7] ${slide.notes ? 'text-[clamp(1.3rem,3vw,2.4rem)] font-black' : 'text-[clamp(1rem,2vw,1.5rem)] font-semibold'} ${show(step >= specOffset + i + 1)}`}>
                <span className="mt-[0.45em] h-2.5 w-2.5 shrink-0 rounded-full bg-[#2997ff]" aria-hidden />
                <span>
                  {it.t}
                  {it.ref && <span className="ml-1.5 text-[0.65em] font-bold whitespace-nowrap text-[#86868b]">[{it.ref}]</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {slide.pose && <img src={bodySrc(slide.pose)} alt="" className="m-auto hidden max-h-[80cqh] min-h-0 max-w-full object-contain md:block tall:block tall:max-h-[34cqh]" />}
        {court && (
          <figure className="flex min-h-0 flex-col justify-center tall:order-first">
            <div className="overflow-hidden rounded-2xl">
              <CourtDiagram court={court.court} />
            </div>
            <figcaption className="mt-2 text-center text-[clamp(0.7rem,1.2vw,0.95rem)] text-[#86868b]">{court.caption}</figcaption>
          </figure>
        )}
        {ill && (
          <figure className="flex min-h-0 flex-col items-center justify-center tall:order-first">
            <div className="flex min-h-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-[3%]">
              <img src={`${BASE}${PHOTOS[ill.photo].src}`} alt={ill.caption} className={`w-auto object-contain ${PHOTOS[ill.photo].ai ? 'max-h-[80cqh] tall:max-h-[40cqh]' : 'max-h-[62cqh] tall:max-h-[36cqh]'}`} />
            </div>
            <figcaption className="mt-2 text-center text-[clamp(0.7rem,1.2vw,0.95rem)] text-[#a1a1a6]">
              {ill.caption}
              <span className="block text-[0.8em] text-[#86868b]">{photoCredit(PHOTOS[ill.photo])}</span>
            </figcaption>
          </figure>
        )}
      </div>
    </div>
  )
}
