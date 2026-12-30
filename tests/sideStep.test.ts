import { describe, expect, it } from 'vitest'
import type { LmPt, PoseFrame } from '../src/lib/poseSeries'
import { sideSteps, type SideLines } from '../src/lib/sideStep'

const ASPECT = 16 / 9
/** 바닥 (가로 m, 카메라에서 먼 정도 m) + 높이 → 화면 비율. 카메라는 중앙선 앞 5m */
const cam = (h0: number, camX = 0) => (X: number, Z: number, h: number) => ({ x: 0.5 + (X - camX) / Z / 0.9 / ASPECT, y: 0.4 + (h0 - h) / Z / 0.9 })

/** 중앙에서 1초 서 있다가 오른쪽 → 중앙 → 왼쪽 → 중앙 … 한 칸에 step초. reach = 옆 선에서 앞선 발이 선을 넘은 거리(m) */
function run({ step = 0.5, limit = 20, fps = 60, h0 = 1.3, camX = 0, gapM = 1.2, reach = (_k: number): number => 0.2, drop = [] as [number, number][], swap = false, noise = 0, tail = 1, secs = 20, turn = 0 } = {}) {
  const p = cam(h0, camX)
  const STANCE = 0.25 // 발 사이 반
  const line = (X: number) => ({ near: p(X, 4.2, 0), far: p(X, 5.8, 0) })
  const lines: SideLines = { left: line(-gapM), center: line(0), right: line(gapM) }
  const spot = (k: number) => (k % 2 === 0 ? 0 : (k % 4 === 1 ? 1 : -1) * (gapM + reach((k - 1) / 2) - STANCE))
  const moves = Math.floor(secs / step)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * noise
  const frames: PoseFrame[] = Array.from({ length: Math.round((1 + limit + tail) * fps) }, (_, i) => {
    const t = i / fps
    if (drop.some(([a, b]) => t >= a && t <= b)) return { t, pts: null }
    const s = Math.max(0, (t - 1) / step)
    const k = Math.min(moves, Math.floor(s))
    // 칸마다 앞 70%는 옮기고 나머지는 딛고 있는다
    const go = k >= moves ? 0 : Math.min(1, (s - k) / 0.7)
    const X = spot(k) + (spot(k + 1) - spot(k)) * (go * go * (3 - 2 * go))
    const lift = go > 0 && go < 1 ? 0.12 * Math.sin(Math.PI * go) : 0
    const pts: LmPt[] = Array.from({ length: 33 }, () => ({ ...p(X, 5, 1), v: 0.9 }))
    const put = (id: number, x: number, z: number, h: number) => {
      const q = p(x, z, h)
      pts[id] = { x: q.x + rnd(), y: q.y + rnd(), v: 0.9 }
    }
    put(11, X + 0.2, 5, 1.4), put(12, X - 0.2, 5, 1.4), put(23, X + 0.12, 5, 0.95), put(24, X - 0.12, 5, 0.95)
    const [a, b] = swap && i % 7 < 3 ? [-1, 1] : [1, -1] // 인식기가 두 발을 바꿔 부르는 장면
    for (const [heel, toe, d] of [[29, 31, a], [30, 32, b]]) put(heel, X + d * STANCE, 5.1 + d * turn, lift), put(toe, X + d * STANCE, 4.85 + d * turn, lift)
    return { t, pts }
  })
  return { frames, lines, moves }
}
const count = (r: ReturnType<typeof sideSteps>) => r.steps.filter((s) => s.counted).length
const opt = { gapM: 1.2, limit: 20, startAt: 1 }

describe('사이드스텝 횟수', () => {
  for (const [name, o] of [
    ['0.5초에 한 칸 = 40회', {}],
    ['빠르게(0.4초) = 50회', { step: 0.4 }],
    ['30fps', { fps: 30 }],
    ['두 발을 바꿔 불러도', { swap: true }],
    ['점이 흔들려도', { noise: 0.004 }],
    ['몸을 비스듬히 서서 한 발이 40cm 앞에 있어도', { turn: 0.2, reach: () => 0.12 }],
    ['폰이 가운데에서 0.5m 벗어나도', { camX: 0.5 }],
  ] as const) {
    it(name, () => {
      const c = run(o)
      const r = sideSteps(c.frames, ASPECT, c.lines, opt)
      expect(r.problem).toBeNull()
      expect(count(r)).toBe(c.moves)
      expect(r.steps.slice(0, 4).map((s) => s.line)).toEqual(['right', 'center', 'left', 'center'])
    })
  }
  it('간격 100cm · 10초도', () => {
    const c = run({ gapM: 1, limit: 10, secs: 10 })
    expect(count(sideSteps(c.frames, ASPECT, c.lines, { gapM: 1, limit: 10, startAt: 1 }))).toBe(20)
  })
  it('옆 선을 밟기만 하면 세지 않고 확인할 것으로 표시한다', () => {
    const c = run({ reach: (k) => (k === 3 ? 0 : 0.25) })
    const r = sideSteps(c.frames, ASPECT, c.lines, opt)
    expect(count(r)).toBe(39)
    expect(r.steps.filter((s) => s.close && !s.counted)).toHaveLength(1)
  })
  it('옆 선에 한참 못 미치면 확인할 것에도 넣지 않는다', () => {
    const c = run({ reach: (k) => (k === 3 ? -0.3 : 0.25) })
    const r = sideSteps(c.frames, ASPECT, c.lines, opt)
    expect(count(r)).toBe(39)
    expect(r.steps.some((s) => !s.counted)).toBe(false)
  })
  it('제한 시간 뒤에 넘은 것은 세지 않는다', () => {
    const c = run({ secs: 21, tail: 1 })
    expect(count(sideSteps(c.frames, ASPECT, c.lines, opt))).toBe(40)
  })
  it('시작을 모르면 중앙선에서 움직이기 시작한 때', () => {
    const c = run({})
    const r = sideSteps(c.frames, ASPECT, c.lines, { gapM: 1.2, limit: 20 })
    expect(Math.abs(r.start! - 1)).toBeLessThan(0.12)
    expect(count(r)).toBe(40)
  })
  it('발을 0.2초 넘게 놓치거나 영상이 먼저 끝나면 까닭을 알린다', () => {
    const a = run({ drop: [[8, 8.4]] })
    expect(sideSteps(a.frames, ASPECT, a.lines, opt).problem).toMatch('놓쳤어요')
    const e = run({ drop: [[20.7, 22]] })
    expect(sideSteps(e.frames, ASPECT, e.lines, opt).problem).toMatch('놓쳤어요')
    const b = run({ tail: -3 })
    expect(sideSteps(b.frames, ASPECT, b.lines, opt).problem).toMatch('영상이 끝나요')
  })
  it('선이 어긋나거나 폰이 너무 낮으면 세지 않는다', () => {
    const a = run({})
    expect(sideSteps(a.frames, ASPECT, { ...a.lines, center: a.lines.left }, opt).problem).toMatch('선 3개')
    const b = run({ h0: 0.4 })
    expect(sideSteps(b.frames, ASPECT, b.lines, opt).problem).toMatch('너무 낮아요')
  })
  it('사람이 없으면 세지 않는다', () => {
    const c = run({})
    expect(sideSteps(c.frames.map((f) => ({ t: f.t, pts: null })), ASPECT, c.lines, opt)).toMatchObject({ steps: [], problem: expect.stringContaining('두 발') })
  })
})
