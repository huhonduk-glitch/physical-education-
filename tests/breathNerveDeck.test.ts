import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import BodyFigure from '../src/components/BodyFigure'
import { bodyDeckOf, type BodyFig } from '../src/data/bodyDecks'
import { GAS } from '../src/data/breathDeck'
import { dropTime } from '../src/data/nerveDeck'

const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
const text = (id: string) => {
  const d = bodyDeckOf(id)!
  return d.scenes.flatMap((s) => [...s.notes, ...s.steps.flatMap(({ k, line, fig }) => [k, line, svg(fig)])]).join('\n')
}

describe('운동생리학 자료: 호흡계 · 신경계', () => {
  it('기체의 압력이 원문(OpenStax 22.4 · 22.5)과 같고, 높은 쪽에서 낮은 쪽으로 간다', () => {
    expect(GAS).toEqual({ lung: { out: [104, 40], blood: [40, 45] }, muscle: { out: [20, null], blood: [100, null] } })
    expect(svg({ kind: 'gasSwap', at: 'lung', on: 'o2' })).toContain('산소: 폐포에서 피로')
    expect(svg({ kind: 'gasSwap', at: 'lung', on: 'co2' })).toContain('이산화탄소: 피에서 폐포로')
    expect(svg({ kind: 'gasSwap', at: 'muscle', on: 'o2' })).toContain('산소: 피에서 근육으로')
    expect(svg({ kind: 'gasSwap', at: 'muscle', on: 'co2' })).toContain('이산화탄소: 근육에서 피로')
  })
  it('원문에서 확인한 숫자가 그대로 있다', () => {
    // Breathe 2016: 15번 12 L → 40~60번 100 L / OpenStax 22.6: 98% → 19,000피트 67%
    for (const n of ['약 15번', '약 12 L', '약 40~60번', '약 100 L', '98%', '67%', '19,000피트(약 5,800m)', '12~18번']) expect(text('breath'), n).toContain(n)
    expect(12 / 15).toBeCloseTo(0.8)
    expect([100 / 60, 100 / 40].map((x) => x.toFixed(1))).toEqual(['1.7', '2.5'])
    expect(Math.round((19000 * 0.3048) / 100) * 100).toBe(5800)
    // Woods 2015: 1,469명 18~65세 213 ms / TR 16: 0.100초 / OpenStax 10.4: 여섯 개 · 수천 개
    for (const n of ['1,469명 (18~65세)', '0.213초', '0.100초', '여섯 개', '수천 개']) expect(text('nerve'), n).toContain(n)
  })
  it('자 떨어뜨리기: 길이를 시간으로', () => {
    expect([0.1, 0.15, 0.2].map((d) => dropTime(d).toFixed(2))).toEqual(['0.14', '0.17', '0.20'])
  })
  it.each(['breath', 'nerve'])('%s: 글자는 30 이상(PPT 18pt)이고 화면 안에 있다', (id) => {
    const d = bodyDeckOf(id)!
    for (const { k, fig } of [...d.scenes.flatMap((s) => s.steps), { k: '표지', fig: d.cover }]) {
      const s = svg(fig)
      expect(s, k).not.toMatch(/NaN|undefined/)
      for (const m of s.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" font-size="([\d.]+)"/g)) {
        expect(Number(m[3]), k).toBeGreaterThanOrEqual(30)
        expect(Number(m[1]) >= 0 && Number(m[1]) <= 1000 && Number(m[2]) >= 15 && Number(m[2]) <= 685, `${k} ${m[0]}`).toBe(true)
      }
    }
  })
})
