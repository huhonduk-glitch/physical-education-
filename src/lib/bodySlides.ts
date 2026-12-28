import type { BodyDeck } from '../data/bodyDecks'
import type { Slide } from './sportSlides'

const NOTE = '그림은 교재 내용을 확인해 PE LOG가 직접 그렸어요. 보기 쉽게 단순하게 그려 실제 크기 · 모양과 달라요.'

/** 부위 자료 → 앱 슬라이드. 단계는 한 장 안에서 넘긴다 */
export function buildBodySlides(d: BodyDeck): Slide[] {
  return [
    { kind: 'cover', title: d.name, sub: [d.summary, d.caution].filter(Boolean).join(' — '), group: d.field ?? '운동생리학', fig: d.cover, keys: [] },
    ...d.scenes.map((scene, i): Slide => ({ kind: 'scene', chapter: i + 1, scene })),
    ...d.asks.map((ask, i): Slide => ({ kind: 'ask', no: i + 1, total: d.asks.length, ask })),
    { kind: 'sources', title: '출처', sources: d.sources, photos: [], posters: [], note: [d.caution, NOTE].filter(Boolean).join(' ') },
  ]
}

/** PPT에는 앱의 움직임이 없으므로 그림은 단계마다 한 장, 문제는 문제 · 답 두 장. at = 그 장에서 보일 단계 */
export function bodyPptSlides(d: BodyDeck): (Slide & { at?: number })[] {
  return buildBodySlides(d).flatMap((s): (Slide & { at?: number })[] => {
    if (s.kind === 'ask') return [0, 1].map((at) => ({ ...s, at }))
    // 출처가 많으면 한 장에 8개까지
    if (s.kind === 'sources') return Array.from({ length: Math.ceil(s.sources.length / 8) }, (_, i) => ({ ...s, sources: s.sources.slice(i * 8, i * 8 + 8) }))
    if (s.kind !== 'scene') return [s]
    return s.scene.steps.map((_, at) => ({ ...s, at }))
  })
}
