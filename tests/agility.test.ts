import { describe, expect, it } from 'vitest'
import { looksShuttle, shuttleAnalysis, shuttleNotes } from '../src/lib/agility'
import { guessKind } from '../src/lib/motionAuto'
import type { Joint, Series } from '../src/lib/poseSeries'

const FPS = 30
/** 지어낸 10m 왕복달리기: 1초 서 있다가 구간마다 legSec초에 4단위(= 10m)를 달림(빨라졌다 느려짐), 방향 바꿀 때 엉덩이를 낮춤 */
function shuttle(legs: number[], after = 1): Series {
  const total = 1 + legs.reduce((a, b) => a + b, 0) + after
  const t = Array.from({ length: Math.round(total * FPS) }, (_, i) => i / FPS)
  const hipAt = (tt: number) => {
    let x = 0
    let dir = 1
    let t0 = 1
    if (tt < 1) return { x: 0, dip: 0 }
    for (const L of legs) {
      if (tt < t0 + L) {
        const u = (tt - t0) / L
        const turn = Math.max(0, 1 - Math.abs(u - 1) * 6) + Math.max(0, 1 - u * 6) * (t0 > 1 ? 1 : 0)
        return { x: x + dir * 4 * (1 - Math.cos(Math.PI * u)) / 2, dip: turn }
      }
      x += dir * 4
      dir = -dir
      t0 += L
    }
    // 끝선을 지나 2단위 더 달려 멈춤
    const u = Math.min(1, (tt - t0) / after)
    return { x: x - dir * 2 * Math.sin((Math.PI / 2) * u), dip: 0 } // 마지막 구간과 같은 쪽으로 계속
  }
  const ps = t.map((tt) => {
    const h = hipAt(tt)
    const y = 0.5 + 0.15 * h.dip
    return {
      shoulder: { x: h.x, y: y - 0.3 }, elbow: { x: h.x, y: y - 0.15 }, wrist: { x: h.x, y }, hip: { x: h.x, y },
      knee: { x: h.x + 0.05 + 0.1 * h.dip, y: 0.75 }, ankle: { x: h.x, y: 1 }, heel: { x: h.x - 0.03, y: 1 }, toe: { x: h.x + 0.08, y: 1 },
    } as Record<Joint, { x: number; y: number }>
  })
  const j = Object.fromEntries((['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'heel', 'toe'] as Joint[]).map((k) => [k, ps.map((p) => p[k])])) as Series['j']
  return { t, fps: FPS, side: 'r', dir: 1, leg: 0.5, j, bg: t.map(() => ({ x: 0, y: 0 })) }
}

describe('10m 왕복달리기', () => {
  it('4구간: 방향 바꾸기 3번 · 구간 시간 · 전체 시간 · 10m 축척', () => {
    const s = shuttle([2.4, 2.4, 2.4, 2.4])
    expect(looksShuttle(s)).toBe(true)
    expect(guessKind(s)).toBe('shuttle10')
    const r = shuttleAnalysis(s)!
    expect(r.turns).toHaveLength(3)
    expect(r.legs).toHaveLength(4)
    expect(Math.abs(r.total! - 9.6)).toBeLessThan(0.15)
    expect(Math.abs(r.mPerUnit - 2.5)).toBeLessThan(0.05) // 4단위 = 10m
    for (const t of r.turns) expect(t.lower).toBeGreaterThan(0.1)
    for (const l of r.legs.slice(1, -1)) expect(Math.abs(l.time - 2.4)).toBeLessThan(0.15)
  })
  it('가운데 구간이 느려지면 알림', () => {
    const r = shuttleAnalysis(shuttle([2.4, 2.4, 3.0, 3.2, 2.6]))!
    expect(r.legs).toHaveLength(5)
    expect(shuttleNotes(r).join(' ')).toContain('느려졌어요')
  })
  it('코스 끝에서 찍음(몸 크기만 바뀜): 구간 · 전체 시간은 재고 자세는 null', () => {
    const side = shuttle([2.4, 2.4, 2.4, 2.4])
    // 같은 달리기를 코스 끝(출발선 2 m 뒤)에서 본 것: 거리 d = 2 + 2.5 × x(m), 화면 크기 ∝ 1/d, 가로 자리는 그대로
    const j = Object.fromEntries(Object.entries(side.j).map(([k, ps]) => [k, ps.map((p, i) => {
      const d = 2 + 2.5 * side.j.hip[i].x
      const z = 4 / d
      return { x: 0.5 + (p.x - side.j.hip[i].x) * z, y: 0.5 + (p.y - 0.5) * z }
    })])) as Series['j']
    const r = shuttleAnalysis({ ...side, j, leg: side.leg })!
    expect(r.view).toBe('end')
    expect(r.legs).toHaveLength(4)
    expect(Math.abs(r.total! - 9.6)).toBeLessThan(0.2)
    expect(r.turns[0].lower).toBeNull()
  })
  it('키를 넣으면 키로 축척', () => {
    const r = shuttleAnalysis(shuttle([2.4, 2.4]), 10, 200)!
    expect(r.scaleBy).toBe('height')
    expect(r.mPerUnit).toBe(2)
  })
})
