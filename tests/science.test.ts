import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import BodyFigure from '../src/components/BodyFigure'
import { bodyDeckOf, BODY_DECKS } from '../src/data/bodyDecks'
import { PRINCIPLES } from '../src/data/principles'
import { bodyPptSlides } from '../src/lib/bodySlides'
import { bestAngle, fall, range } from '../src/lib/projectile'

describe('투사체 계산', () => {
  it('교재 예제와 같다 (OpenStax College Physics 2e 3.4: 25 m/s · 35° · 20 m 아래 → 3.96초)', () => {
    expect(fall(25, 35, 20)).toBeCloseTo(3.96, 2)
    expect(range(25, 35, 20)).toBeCloseTo(25 * Math.cos((35 * Math.PI) / 180) * 3.96, 0)
  })
  it('잘게 나눠 따라간 길과 같다', () => {
    const dt = 1e-5
    let [x, y, vy] = [0, 0.2, 3.3 * Math.sin((35 * Math.PI) / 180)]
    const vx = 3.3 * Math.cos((35 * Math.PI) / 180)
    while (y > 0) [x, y, vy] = [x + vx * dt, y + vy * dt, vy - 9.8 * dt]
    expect(range(3.3, 35, 0.2)).toBeCloseTo(x, 3)
  })
  it('같은 높이면 45°, 떨어지는 곳이 낮으면 45°보다 작을 때 가장 멀다', () => {
    expect(bestAngle(5, 0)).toBeCloseTo(45, 5)
    const a = bestAngle(3.3, 0.2)
    expect(a).toBeLessThan(45)
    for (const d of [-1, 1]) expect(range(3.3, a, 0.2)).toBeGreaterThan(range(3.3, a + d, 0.2))
  })
})

describe('제자리멀리뛰기 속 과학 원리', () => {
  const deck = () => bodyDeckOf('standing-long-jump')!
  it('운동역학의 종목 자료이고 육상 화면에서 연다', () => {
    expect(deck()).toMatchObject({ field: '운동역학', sport: 'athletics' })
  })
  it('원리 카드는 한 번만 쓰고 종목이 가져다 쓴다', () => {
    for (const id of ['ssc', 'force', 'impulse', 'chain', 'projectile', 'com'] as const)
      for (const s of PRINCIPLES[id].scenes) expect(deck().scenes, `${id} ${s.title}`).toContain(s)
  })
  it('원리마다 여섯 가지: 질문 · 그림 · 까닭 · 식과 계산 · 쓰는 법과 실수 · 확인 문제', () => {
    for (const [id, p] of Object.entries(PRINCIPLES)) {
      const notes = p.scenes.flatMap((s) => s.notes).join('\n')
      for (const mark of ['질문:', '왜:', '계산:', '쓰는 법:', '흔한 실수:']) expect(notes, `${id} ${mark}`).toContain(mark)
      expect(p.scenes.some((s) => s.steps.some((x) => x.fig.kind === 'calc')), id).toBe(true)
      expect(p.asks.length, id).toBeGreaterThan(0)
    }
  })
  it('연구 숫자는 저자 · 연도 · 대상과 함께, 만든 숫자는 예시라고 적는다', () => {
    const all = deck().scenes.flatMap((s) => s.notes)
    for (const n of ['21.2%', '3.4 cm', '19~27°']) {
      const line = all.find((x) => x.includes(n))
      expect(line, n).toMatch(/\d{4}/)
      expect(line, n).toMatch(/\d+명/)
    }
    for (const s of deck().scenes)
      for (const { fig } of s.steps) if (fig.kind === 'calc' && !fig.study) expect(renderToStaticMarkup(createElement(BodyFigure, { fig }))).toContain('예시 숫자')
  })
  it('교육과정에 없는 말은 심화로 표시하고 45° 오해를 가르치지 않는다', () => {
    for (const s of deck().scenes) if (/투사체|운동량|포물선/.test(s.title)) expect(s.title).toContain('심화')
    // 오해는 노트의 '흔한 실수'에서만 다룬다
    expect(JSON.stringify([deck().scenes.map((s) => [s.title, s.steps]), deck().asks.map((a) => [a.q, a.why])])).not.toMatch(/45°로 뛰어야|최적 각도는/)
  })
  it('PPT 출처는 한 장에 8개까지, 빠지는 것 없이 나눈다', () => {
    const src = bodyPptSlides(deck()).flatMap((s) => (s.kind === 'sources' ? [s.sources] : []))
    expect(src.length).toBe(2)
    expect(src.flat()).toEqual(deck().sources)
    for (const x of src) expect(x.length).toBeLessThanOrEqual(8)
  })
  it('그림마다 글자가 30 이상(PPT 18pt)이고 화면 밖으로 나가지 않는다', () => {
    for (const d of BODY_DECKS.filter((x) => x.sport))
      for (const s of d.scenes)
        for (const { k, fig } of s.steps) {
          const svg = renderToStaticMarkup(createElement(BodyFigure, { fig }))
          expect(svg, k).not.toMatch(/NaN|undefined/)
          for (const m of svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" font-size="([\d.]+)"/g)) {
            expect(Number(m[3]), k).toBeGreaterThanOrEqual(30)
            expect(Number(m[1]) >= 0 && Number(m[1]) <= 1000 && Number(m[2]) >= 15 && Number(m[2]) <= 685, `${k} ${m[0]}`).toBe(true)
          }
        }
  })
})
