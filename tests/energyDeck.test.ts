import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import BodyFigure from '../src/components/BodyFigure'
import { aerobicAt } from '../src/components/EnergyFigure'
import { bodyDeckOf, type BodyFig } from '../src/data/bodyDecks'
import { AEROBIC, CROSS } from '../src/data/energyDeck'

const deck = () => bodyDeckOf('energy')!
const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))

/** 원문에서 확인한 값. 새 숫자는 원문 확인 → 여기 → 자료 순서로 */
const TABLE5 = { 5: 5, 10: 9, 15: 14, 20: 18, 30: 25, 45: 34, 60: 42, 75: 49, 90: 54, 120: 62, 180: 72, 240: 78, 300: 81 } // Gastin · Suppiah 2026 표 5
const RUNS = { '200m': 29, '400m': 43, '800m': 66, '1500m': 84 } // Spencer · Gastin 2001 초록
const PCR = [19.7, 65.0, 85.5] // Bogdanis 1995 초록 (직후 · 1.5분 · 6분)

describe('운동생리학 자료: 에너지 대사', () => {
  it('비율이 논문 표와 같고, 반반은 78.6초다', () => {
    expect(Object.fromEntries(AEROBIC.slice(1))).toEqual(TABLE5)
    for (const [t, v] of Object.entries(TABLE5)) expect(aerobicAt(Number(t))).toBe(v)
    expect(CROSS).toBe(78.6)
    expect(svg({ kind: 'energyShare', at: 60 })).toContain('무산소 58% · 유산소 42%')
    expect(svg({ kind: 'energyShare', at: CROSS })).toContain('무산소 50% · 유산소 50%')
  })
  it('달리기 거리와 회복 막대가 논문 값과 같다', () => {
    const bars = deck().scenes.flatMap((s) => s.steps.flatMap(({ fig }) => (fig.kind === 'energyBars' ? [fig.bars] : [])))
    expect(Object.fromEntries(bars[0])).toEqual(RUNS)
    bars.at(-1)!.forEach(([, v], i) => expect(Math.abs(v - PCR[i])).toBeLessThanOrEqual(0.5))
  })
  it('아직 안 나온 막대는 값 대신 물음표', () => {
    const first = deck().scenes.find((s) => s.title === '달리는 거리로 보면')!.steps[0].fig
    expect(svg(first)).toContain('>29%<')
    expect(svg(first)).not.toContain('>84%<')
  })
  it('글자는 30 이상(PPT 18pt)이고 화면 안에 있다', () => {
    for (const { k, fig } of [...deck().scenes.flatMap((s) => s.steps), { k: '표지', fig: deck().cover }]) {
      const s = svg(fig)
      expect(s, k).not.toMatch(/NaN|undefined/)
      for (const m of s.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" font-size="([\d.]+)"/g)) {
        expect(Number(m[3]), k).toBeGreaterThanOrEqual(30)
        expect(Number(m[1]) >= 0 && Number(m[1]) <= 1000 && Number(m[2]) >= 15 && Number(m[2]) <= 685, `${k} ${m[0]}`).toBe(true)
      }
    }
  })
})
