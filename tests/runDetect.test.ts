import { describe, expect, it } from 'vitest'
import { courseBox, motionPeak } from '../src/lib/runDetect'

const lines = {
  start: { near: { x: 0.16, y: 0.66 }, far: { x: 0.23, y: 0.62 } },
  turn: { near: { x: 0.84, y: 0.66 }, far: { x: 0.77, y: 0.62 } },
}
describe('멀리 있는 달리는 사람 둘레만 잘라 보기', () => {
  it('코스 크기로 사람 키와 자를 크기를 어림', () => {
    const b = courseBox(lines, 16 / 9, 10)
    expect(b.person).toBeGreaterThan(0.17) // 0.61 × 16/9 ÷ 10m × 1.75m = 0.19 (화면 높이 비율)
    expect(b.person).toBeLessThan(0.21)
    expect(b.side).toBeGreaterThan(2 * b.person)
    expect(b.y).toBeCloseTo(0.64 - b.person / 2, 2)
    expect(courseBox(lines, 16 / 9, 1).side).toBeLessThanOrEqual(1) // 화면보다 크게 자르지 않는다
  })
  const W = 320
  const H = 180
  const scene = (boxes: [number, number][]) => {
    const g = new Uint8Array(W * H).fill(120)
    for (let i = 0; i < g.length; i++) g[i] += i % 3 // 옅은 잡음
    for (const [x, y] of boxes) for (let r = y; r < y + 30; r++) for (let c = x; c < x + 8; c++) g[r * W + c] = 20
    return g
  }
  const band = { x0: 0, x1: 1, y0: 0.4, y1: 0.7 }
  it('서 있는 사람 말고 움직인 사람 자리', () => {
    const p = motionPeak(scene([[60, 80], [200, 80]]), scene([[60, 80], [208, 80]]), W, H, band, 24)!
    expect(Math.abs(p * W - 208)).toBeLessThan(10)
  })
  it('띠 밖 움직임 · 움직임 없음은 null', () => {
    expect(motionPeak(scene([[60, 5]]), scene([[70, 5]]), W, H, band, 24)).toBeNull()
    expect(motionPeak(scene([[60, 80]]), scene([[60, 80]]), W, H, band, 24)).toBeNull()
  })
})
