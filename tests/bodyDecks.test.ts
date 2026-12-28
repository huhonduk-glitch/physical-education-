import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import BodyFigure, { OXYGEN } from '../src/components/BodyFigure'
import standards from '../src/data/achievement-standards.json'
import { BODY_DECKS, bodyDeckOf } from '../src/data/bodyDecks'
import { bodyPptSlides, buildBodySlides } from '../src/lib/bodySlides'
import { stepsOf } from '../src/lib/sportSlides'

const circ = bodyDeckOf('circulation')!
const scene = (t: string) => circ.scenes.find((s) => s.title === t)!
const route = (t: string) => scene(t).steps.flatMap((s) => (s.fig.kind === 'heart' ? s.fig.on : []))

describe('운동생리학 자료: 순환계', () => {
  it('피가 도는 순서와 판막 자리가 교재와 같다', () => {
    expect(route('피 한 방울의 한 바퀴')).toEqual(['ra', 'tv', 'rv', 'puv', 'pa', 'lungs', 'pv', 'la', 'mv', 'lv', 'aov', 'ao', 'body', 'vc', 'ra'])
    expect(route('폐순환')).toEqual(['rv', 'pa', 'lungs', 'pv', 'la'])
    expect(route('체순환')).toEqual(['lv', 'ao', 'body', 'vc', 'ra'])
  })
  it('산소: 폐동맥은 적고 폐정맥은 많다', () => {
    expect(OXYGEN).toMatchObject({ ra: 'low', rv: 'low', pa: 'low', vc: 'low', pv: 'high', la: 'high', lv: 'high', ao: 'high' })
  })
  it('오른쪽 심장은 화면 왼쪽(그 사람 기준)이고 그렇게 적혀 있다', () => {
    const svg = renderToStaticMarkup(createElement(BodyFigure, { fig: { kind: 'heart', on: ['ra', 'la'] } }))
    const x = (label: string) => Number(svg.match(new RegExp(`<text x="([\\d.]+)"[^>]*>${label}<`))![1])
    expect(x('우심방')).toBeLessThan(x('좌심방'))
    expect(svg).toContain('그 사람의 오른쪽')
  })
  it('묻는 그림에는 답 이름이 나오지 않는다', () => {
    for (const d of BODY_DECKS)
      for (const q of d.asks) {
        if (!q.fig) continue
        const svg = renderToStaticMarkup(createElement(BodyFigure, { fig: q.fig }))
        // 답이 되는 이름도, 산소 글자 · 색으로도 새지 않게: 묻는 자리가 '?'인 그림만 쓴다
        expect(q.fig.kind === 'heart' && q.fig.ask, q.q).toBeTruthy()
        expect(svg).not.toContain(q.options[q.answer as number])
        expect(svg).toContain('>?<')
      }
  })
})

describe('운동생리학 자료: 공통', () => {
  const codes = new Set(JSON.stringify(standards).match(/\[12[^\]]+\]/g))
  it('장마다 대본 · 출처, 성취기준은 실제로 있는 것', () => {
    for (const d of BODY_DECKS) {
      for (const s of d.scenes) {
        expect(s.steps.length, s.title).toBeGreaterThan(0)
        expect(s.notes.join('').length, s.title).toBeGreaterThan(60)
        expect(s.ref, s.title).toBeTruthy()
        for (const p of s.steps) expect(p.k.length, p.k).toBeLessThanOrEqual(12)
      }
      for (const c of d.standards) expect(codes.has(c), c).toBe(true)
      expect(d.asks.length).toBeGreaterThanOrEqual(3)
      for (const q of d.asks) for (const n of [q.answer].flat()) expect(q.options[n], q.q).toBeTruthy()
    }
  })
  it('앱은 한 장에서 단계를 넘기고, PPT는 단계마다 한 장으로', () => {
    const loop = buildBodySlides(circ).find((s) => s.kind === 'scene' && s.scene.title === '피 한 방울의 한 바퀴')!
    expect(stepsOf(loop)).toBe(14)
    const ppt = bodyPptSlides(circ)
    expect(ppt.filter((s) => s.kind === 'scene')).toHaveLength(circ.scenes.reduce((n, s) => n + s.steps.length, 0))
    expect(ppt.filter((s) => s.kind === 'scene' && s.scene.title === '피 한 방울의 한 바퀴')).toHaveLength(15)
    expect(ppt.filter((s) => s.kind === 'ask')).toHaveLength(circ.asks.length * 2) // 문제 · 답
  })
})
