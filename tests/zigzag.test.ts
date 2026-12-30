import { describe, expect, it } from 'vitest'
import type { LmPt, PoseFrame } from '../src/lib/poseSeries'
import { ZIG, zigPerson, zigzagTimes, type Cone, type ZigForm, type ZigLines } from '../src/lib/zigzag'

const ASPECT = 16 / 9
const D = 10 * Math.SQRT1_2
const Z0 = 10
/** 카메라: 출발선 연장선 위(X = 0), 가까운 줄까지 10m, 높이 1.3m */
const p = (X: number, Z: number, h = 0, flip = false) => ({ x: flip ? 0.75 - X / Z / 0.9 / ASPECT : 0.25 + X / Z / 0.9 / ASPECT, y: 0.4 + (1.3 - h) / Z / 0.9 })
type P = [number, number]
const [A, B, C]: P[] = [[10, Z0], [10 - D, Z0 + D], [20 - D, Z0 + D]]
/** B형: 가까운 줄 13m 앞, 출발선 옆 콘 E는 선에서 0.3m */
const ZB = 13
const REC: Record<Cone, P> = { a: [7.8, ZB + 4], b: [0.3, ZB + 8], c: [15.3, ZB + 8], d: [15.3, ZB], e: [0.3, ZB] }

function run({ form = 'A' as ZigForm, v = 5, fps = 60, flip = false, route = [A, B, C, B, A], drop = [] as P[], tail = 2, noise = 0 } = {}) {
  const pt = ([X, Z]: P) => ({ near: p(X, Z, 0, flip), far: p(X, Z, 0, flip) })
  const z = form === 'A' ? Z0 : ZB
  const start = { near: p(0, z - 1.5, 0, flip), far: p(0, z + 1.5, 0, flip) }
  const lines: ZigLines = form === 'A' ? { start, a: pt(A), b: pt(B), c: pt(C), d: pt(A), e: pt(A) } : { start, a: pt(REC.a), b: pt(REC.b), c: pt(REC.c), d: pt(REC.d), e: pt(REC.e) }
  const way: P[] = [[-1, z], ...route, [-tail, z]]
  const at = [1]
  for (let k = 1; k < way.length; k++) at.push(at[k - 1] + Math.hypot(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]) / v)
  const pos = (t: number): P => {
    const k = at.findIndex((q) => t < q)
    if (k === 0) return way[0]
    if (k < 0) return way[way.length - 1]
    const g = (t - at[k - 1]) / (at[k] - at[k - 1])
    return [way[k - 1][0] + (way[k][0] - way[k - 1][0]) * g, way[k - 1][1] + (way[k][1] - way[k - 1][1]) * g]
  }
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * noise
  const frames: PoseFrame[] = Array.from({ length: Math.round((at[at.length - 1] + 0.5) * fps) }, (_, i) => {
    const t = i / fps
    if (drop.some(([a, b]) => t >= a && t <= b)) return { t, pts: null }
    const [X, Z] = pos(t)
    const pts: LmPt[] = Array.from({ length: 33 }, () => ({ ...p(X, Z, 1, flip), v: 0.9 }))
    const put = (ids: number[], h: number) => ids.forEach((id) => { const q = p(X, Z, h, flip); pts[id] = { x: q.x + rnd(), y: q.y + rnd(), v: 0.9 } })
    put([11, 12], 1.4)
    put([23, 24], 0.95)
    const lift = (ph: number) => Math.max(0, Math.sin(2 * Math.PI * 1.7 * t + ph) + 0.3) * 0.2
    put([27, 29, 31], lift(0))
    put([28, 30, 32], lift(Math.PI))
    return { t, pts }
  })
  return { frames, lines, at, start: 1 + 1 / v, finish: at[at.length - 1] - tail / v }
}

describe('지그재그런 A형 시간', () => {
  for (const [name, o] of [
    ['60m (5m/s)', {}],
    ['30fps', { fps: 30 }],
    ['반대쪽으로 놓은 코스', { flip: true }],
    ['빠르게(6.5m/s)', { v: 6.5 }],
    ['점이 흔들려도', { noise: 0.002 }],
    ['가운데(먼 콘 근처)에서 0.7초 놓쳐도 출발 · 결승은 그대로', { drop: [[8.2, 8.9]] as P[] }],
  ] as const) {
    it(name, () => {
      const c = run(o as Parameters<typeof run>[0])
      const r = zigzagTimes(c.frames, ASPECT, c.lines, { form: 'A', legM: 10 })
      expect(r.problem).toBeNull()
      expect(Math.abs(r.marks[0]! - c.start)).toBeLessThan(0.04)
      expect(Math.abs(r.marks[6]! - c.finish)).toBeLessThan(0.04)
      for (let k = 1; k <= 5; k++) expect(Math.abs(r.marks[k]! - c.at[k])).toBeLessThan(0.4)
    })
  }
  it('신호음부터 재면 출발은 신호음 시각', () => {
    const c = run({})
    const r = zigzagTimes(c.frames, ASPECT, c.lines, { form: 'A', legM: 10, signalAt: 0.8 })
    expect(r.problem).toBeNull()
    expect(r.marks[0]).toBe(0.8)
  })
  it('콘을 빼먹으면 기록을 내지 않는다', () => {
    for (const [route, msg] of [[[A, B, A], '3번째로 돌 콘 C'], [[A], '2번째로 돌 콘 B'], [[A, B, C], '4번째로 돌 콘 B']] as const) {
      const c = run({ route: [...route] })
      expect(zigzagTimes(c.frames, ASPECT, c.lines, { form: 'A', legM: 10 }).problem).toMatch(msg)
    }
  })
  it('출발 · 결승 순간을 놓치거나 결승선 앞에서 멈추면 기록을 내지 않는다', () => {
    const c = run({})
    for (const [q, msg] of [[c.start, '출발선을 지나는'], [c.finish, '결승선을 지나는']] as const) {
      const d = run({ drop: [[q - 0.05, q + 0.05]] })
      expect(zigzagTimes(d.frames, ASPECT, d.lines, { form: 'A', legM: 10 }).problem).toMatch(msg)
    }
    const e = run({ tail: -0.5 })
    expect(zigzagTimes(e.frames, ASPECT, e.lines, { form: 'A', legM: 10 }).problem).toMatch('모습이 없어요')
  })
  it('콘 자리가 뒤바뀌거나 사람이 없으면 기록을 내지 않는다', () => {
    const c = run({})
    expect(zigzagTimes(c.frames, ASPECT, { ...c.lines, a: c.lines.b, b: c.lines.a }, { form: 'A', legM: 10 }).problem).toMatch('다시 맞춰')
    expect(zigzagTimes(c.frames.map((f) => ({ t: f.t, pts: null })), ASPECT, c.lines, { form: 'A', legM: 10 }).problem).toMatch('충분히')
  })
  it('바닥 높이마다 사람 키를 어림한다', () => {
    const h = zigPerson('A', run({}).lines, ASPECT, 10)!
    for (const Z of [Z0, Z0 + D / 2, Z0 + D]) expect(h(p(0, Z).y) / (1.75 / Z / 0.9)).toBeCloseTo(1, 1)
  })

  const lapsB = ZIG.B.route.map((c): P => (c === 'e' ? [-0.4, ZB - 0.3] : REC[c])) // 첫 바퀴 끝에 콘 E 바깥으로 돌며 출발선을 넘는다
  for (const [name, o] of [['B형 두 바퀴', {}], ['B형 반대쪽 · 빠르게', { flip: true, v: 6 }], ['B형 점이 흔들려도', { noise: 0.0015 }]] as const) {
    it(`${name}: 첫 바퀴에서 출발선을 넘어도 두 바퀴째를 결승으로`, () => {
      const c = run({ form: 'B', route: lapsB, ...o })
      const r = zigzagTimes(c.frames, ASPECT, c.lines, { form: 'B', legM: 15 })
      expect(r.problem).toBeNull()
      expect(r.marks).toHaveLength(13)
      expect(Math.abs(r.marks[0]! - c.start)).toBeLessThan(0.05)
      expect(Math.abs(r.marks[12]! - c.finish)).toBeLessThan(0.05)
    })
  }
  it('B형에서 한 바퀴만 돌거나 가운데 콘을 빼먹으면 기록을 내지 않는다', () => {
    const one = run({ form: 'B', route: lapsB.slice(0, 5) })
    expect(zigzagTimes(one.frames, ASPECT, one.lines, { form: 'B', legM: 15 }).problem).toMatch('콘')
    const skip = run({ form: 'B', route: lapsB.filter((_, k) => k !== 9) }) // C에서 바로 D로
    expect(zigzagTimes(skip.frames, ASPECT, skip.lines, { form: 'B', legM: 15 }).problem).toMatch('10번째로 돌 콘 A')
  })
  it('B형 거리는 요강 코스로 두 바퀴 128m', () => {
    expect(Math.round(15 * ZIG.B.total)).toBe(128)
  })
})
