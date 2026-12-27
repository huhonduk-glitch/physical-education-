import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import BodyFigure from '../src/components/BodyFigure'
import { bodyDeckOf } from '../src/data/bodyDecks'
import { buildBodySlides } from '../src/lib/bodySlides'

const cpr = bodyDeckOf('cpr')!
const svg = (fig: Parameters<typeof BodyFigure>[0]['fig']) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
const figs = [cpr.cover, ...cpr.scenes.flatMap((s) => s.steps.map((x) => x.fig))]

/** 「2025년 한국 심폐소생술 가이드라인」 전문(대한심폐소생협회 2026-02-09판)에서 직접 읽은 숫자와 인쇄 쪽수. 여기 없는 숫자는 자료에 쓰지 않는다 */
const CHECKED: [string, number][] = [
  ['4~5분', 3], ['4배', 38], ['1분 늦어질 때마다', 38], ['13%', 38], ['119', 57], ['2분', 57], ['30번', 57], ['인공호흡 2번', 66],
  ['약 5 cm', 66], ['100~120번', 66], ['6 cm', 68], ['60%', 70], ['8세', 84],
]

describe('운동생리학 자료: 심폐소생술의 원리', () => {
  it('숫자는 모두 원문에서 확인한 것이고 그 쪽수가 장에 적혀 있다', () => {
    for (const s of cpr.scenes) {
      const text = [s.title, ...s.steps.flatMap((x) => [x.k, x.line]), ...s.notes].join(' ')
      const pages = s.ref.match(/\d+(?=쪽)/g)?.map(Number) ?? []
      let rest = text
      for (const [n, page] of CHECKED) {
        if (!rest.includes(n)) continue
        expect(pages, `${s.title}: ${n}`).toContain(page)
        rest = rest.split(n).join('')
      }
      expect(rest.match(/\d+/g), s.title).toBeNull()
      expect(s.ref, s.title).toMatch(/가이드라인|OpenStax/)
    }
  })
  it('그림 속 숫자도 확인한 것뿐이다', () => {
    for (const f of figs) {
      let words = [...svg(f).matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]).filter((t) => !/^\d$/.test(t)).join(' ')
      for (const [n] of CHECKED) words = words.split(n).join('')
      expect(words.match(/\d+/g), JSON.stringify(f)).toBeNull()
    }
  })
  it('멈춘 심장에는 흐름 표시가 없고, 누를 때는 두 심실에서 폐와 온몸으로 나간다', () => {
    const still = figs.find((f) => f.kind === 'heart' && f.still)!
    expect(svg({ ...still, on: ['lv', 'ao'] } as typeof still)).not.toMatch(/blood-flow|rotate/)
    const press = cpr.scenes.find((s) => s.title === '누르면 밀려 나간다')!.steps.map((s) => s.fig)
    expect(press.some((f) => f.kind === 'heart' && ['rv', 'pa', 'lungs', 'lv', 'ao', 'body'].every((p) => f.on.includes(p as never)))).toBe(true)
  })
  it('글자는 PPT에서 18pt 이상이 되는 크기다', () => {
    for (const f of figs) for (const m of svg(f).matchAll(/font-size="(\d+)"/g)) expect(Number(m[1]), JSON.stringify(f)).toBeGreaterThanOrEqual(30)
  })
  it('실습을 대신하지 않는다고 표지와 출처에 적는다', () => {
    const slides = buildBodySlides(cpr)
    expect(cpr.caution).toMatch(/마네킹.*강사/)
    expect(slides[0].kind === 'cover' && slides[0].sub).toContain(cpr.caution)
    const last = slides.at(-1)!
    expect(last.kind === 'sources' && last.note).toContain(cpr.caution)
  })
})
