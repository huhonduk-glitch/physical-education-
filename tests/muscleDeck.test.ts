import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import BodyFigure from '../src/components/BodyFigure'
import { armOf, SARCO } from '../src/components/MuscleFigure'
import { bodyDeckOf, type BodyFig } from '../src/data/bodyDecks'

const deck = () => bodyDeckOf('muscle')!
const scene = (t: string) => deck().scenes.find((s) => s.title === t)!
const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
const widths = (s: string, cls: string) => [...s.matchAll(new RegExp(`<rect[^>]*class="${cls}"[^>]*>`, 'g'))].map((m) => Number(m[0].match(/width="([\d.]+)"/)![1]))

describe('운동생리학 자료: 근육', () => {
  it('큰 것에서 작은 것으로, 수축 순서가 교재와 같다', () => {
    expect(scene('근육 속으로').steps.map((s) => s.k)).toEqual(['근육', '근섬유', '근원섬유', '근절'])
    const bridge = scene('붙고 · 당기고 · 떨어진다').steps.map((s) => (s.fig.kind === 'bridge' ? s.fig.on : ''))
    expect(bridge).toEqual(['attach', 'pull', 'release', 'cock'])
    expect(scene('근절에서 관절까지').steps.map((s) => s.k)).toEqual(['근절이 짧아진다', '근육이 짧아진다', '힘줄이 당긴다', '관절이 움직인다'])
  })
  it('수축해도 두 필라멘트 길이는 그대로이고 Z선 사이만 가까워진다', () => {
    const [rest, short] = (['rest', 'short'] as const).map((on) => svg({ kind: 'sarcomere', on }))
    expect(new Set([...widths(rest, 'thin'), ...widths(short, 'thin')])).toEqual(new Set([SARCO.thin]))
    expect(new Set([...widths(rest, 'thick'), ...widths(short, 'thick')])).toEqual(new Set([SARCO.thick]))
    expect(SARCO.short).toBeLessThan(SARCO.rest)
    // 가는 필라멘트끼리 부딪히지 않고, 굵은 필라멘트는 Z선에 닿지 않는다
    expect(SARCO.short).toBeGreaterThanOrEqual(SARCO.thin * 2)
    expect(SARCO.short).toBeGreaterThan(SARCO.thick)
  })
  it('위팔두갈래근: 들면 짧아지고, 버티면 그대로, 내리면 길어진다', () => {
    expect(armOf('up').muscle).toBeLessThan(armOf('hold').muscle)
    expect(armOf('hold').muscle).toBeLessThan(armOf('down').muscle)
    expect(scene('같은 힘, 다른 길이').steps.map((s) => s.k)).toEqual(['단축성 수축', '등척성 수축', '신장성 수축'])
  })
  it('ATP가 있어야 떨어진다', () => {
    expect(svg({ kind: 'bridge', on: 'release' })).toContain('ATP')
  })
})
