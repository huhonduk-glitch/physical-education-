import type { Figure, GuideItem, GuideSource, Spec, SportGuide } from '../data/sports'
import type { BodyAsk, BodyFig, BodyScene } from '../data/bodyDecks'
import { SPORT_GROUPS } from '../data/sports'
import { SPORT_KEYS, type KeyRule, type Quiz } from '../data/sportKeys'
import { PHOTOS, type SportPhoto } from '../data/sportPhotos'
import { SPORT_POSTERS, type Poster } from '../data/sportPosters'
import { SLIDE_TEACH, slidePoints } from '../data/slidePoints'

/**
 * 종목 자료 → 슬라이드 (2026-10-30 다시 짬: 교사가 준 강의 사이트처럼 검은 화면 · 큰 사진 · 큰 제목 · 누를 때마다 하나씩).
 * 순서: 표지 → 한 장 그림(선생님이 만든 그림 · 앱이 그린 핵심 규칙 포스터, 2026-11-03) → 핵심 규칙 한 장씩(그림) → 절마다(장 번호) → O/X 퀴즈 → 출처.
 * 앱 안 슬라이드와 PPT 받기가 같은 목록을 쓴다. 한 장에 글이 많으면 읽히지 않으니 줄이 많은 절은 나눈다.
 */
export type Slide =
  | { kind: 'cover'; title: string; sub: string; group: string; cover?: SportPhoto; fig?: BodyFig; keys: string[] }
  /** 한 장 그림: poster가 있으면 선생님이 만든 그림, 없으면 앱이 그린 핵심 규칙 포스터(RulePoster) */
  | { kind: 'poster'; title: string; sportId: string; poster?: Poster }
  | { kind: 'key'; no: number; total: number; key: KeyRule }
  /** notes: 키워드 장일 때 원래 문장(선생님 대본, PPT 발표자 노트) — items는 키워드 */
  | { kind: 'section'; chapter: number; title: string; part?: string; lead?: string; items: GuideItem[]; specs?: Spec[]; figure?: Figure; notes?: GuideItem[] }
  | { kind: 'quiz'; no: number; total: number; quiz: Quiz }
  | { kind: 'sources'; title: string; sources: GuideSource[]; photos: SportPhoto[]; posters: Poster[]; note?: string }
  /** 운동생리학(bodySlides.ts): 그림이 단계마다 바뀌는 장 · 고르기/순서 문제 */
  | { kind: 'scene'; chapter: number; scene: BodyScene }
  | { kind: 'ask'; no: number; total: number; ask: BodyAsk }

export const PER_SLIDE = 5
export const PER_SLIDE_WITH_FIGURE = 4

/** 그 장에서 [다음]을 몇 번 눌러야 다 보이는지 (0 = 처음부터 다 보임) */
export function stepsOf(s: Slide): number {
  switch (s.kind) {
    case 'key':
      return s.key.img ? 0 : s.key.why ? 2 : 1
    case 'section':
      return teachImage(s) || (s.figure?.kind === 'court' && s.figure.big) ? 0 : s.items.length + (s.specs?.length ? 1 : 0)
    case 'scene':
      return s.scene.steps.length - 1
    case 'ask':
    case 'quiz':
      return 1
    default:
      return 0
  }
}

/** 가르치는 그림(AI 장면 + 글자를 합친 도식) — 있으면 장 전체가 이 그림 (2026-12-15) */
export function teachImage(s: Slide): SportPhoto | undefined {
  if (s.kind !== 'section' || s.figure?.kind !== 'photo') return undefined
  const p = PHOTOS[s.figure.photo]
  return p?.ai && p.illust ? p : undefined
}

export function buildSlides(g: SportGuide): Slide[] {
  const k = SPORT_KEYS[g.id]
  const keys = k?.keys ?? []
  const out: Slide[] = [{ kind: 'cover', title: g.name, sub: g.summary, group: SPORT_GROUPS.find((x) => x.id === g.group)?.name ?? '', cover: g.cover ? PHOTOS[g.cover] : undefined, keys: keys.map((x) => x.title) }]
  if (keys.length) {
    for (const p of SPORT_POSTERS[g.id] ?? []) out.push({ kind: 'poster', title: p.title, sportId: g.id, poster: p })
    out.push({ kind: 'poster', title: `핵심 규칙 ${keys.length}가지 한 장`, sportId: g.id })
    keys.forEach((key, i) => out.push({ kind: 'key', no: i + 1, total: keys.length, key }))
  }
  g.sections.forEach((s, si) => {
    const pts = slidePoints(g.id, s)
    if (pts) {
      // 키워드 장: 한 장에 키워드만, 문장은 대본(notes)으로
      out.push({ kind: 'section', chapter: si + 1, title: s.title, items: pts.map((t) => ({ t })), specs: s.specs, figure: s.figure, notes: [...(s.lead ? [{ t: s.lead }] : []), ...s.items] })
      const teach = SLIDE_TEACH[g.id]?.[s.title] ?? []
      teach.forEach((t, i) =>
        out.push({ kind: 'section', chapter: si + 1, title: s.title, part: `${i + 1}/${teach.length}`, items: [], figure: { kind: 'photo', photo: t.photo, caption: '' }, notes: t.items.map((n) => s.items[n]) }),
      )
      return
    }
    const per = s.figure || s.specs?.length ? PER_SLIDE_WITH_FIGURE : PER_SLIDE
    // 고르게 나눈다(6줄 = 3 + 3) — 한 줄만 남은 장이 생기지 않게 (2026-12-17 지시서)
    const n = Math.ceil(s.items.length / per)
    const chunks: GuideItem[][] = Array.from({ length: n }, (_, i) => s.items.slice(Math.round((i * s.items.length) / n), Math.round(((i + 1) * s.items.length) / n)))
    if (!chunks.length) chunks.push([])
    chunks.forEach((items, i) =>
      out.push({
        kind: 'section',
        chapter: si + 1,
        title: s.title,
        part: chunks.length > 1 ? `${i + 1}/${chunks.length}` : undefined,
        lead: i === 0 ? s.lead : undefined,
        items,
        // 규격 표 · 그림은 첫 장에만
        specs: i === 0 ? s.specs : undefined,
        figure: i === 0 ? s.figure : undefined,
      }),
    )
  })
  const quiz = k?.quiz ?? []
  quiz.forEach((q, i) => out.push({ kind: 'quiz', no: i + 1, total: quiz.length, quiz: q }))
  const used = new Set<string>([...(g.cover ? [g.cover] : []), ...g.sections.flatMap((s) => (s.figure?.kind === 'photo' ? [s.figure.photo] : []))])
  out.push({ kind: 'sources', title: '출처', sources: g.sources, photos: [...used].map((x) => PHOTOS[x]).filter(Boolean), posters: SPORT_POSTERS[g.id] ?? [] })
  return out
}
