import { describe, expect, it } from 'vitest'
import type { LmPt, PoseFrame } from '../src/lib/poseSeries'
import { findBeep, lineSlant, lineX, runTimes, type CourseLines } from '../src/lib/runTimer'

const ASPECT = 16 / 9
/** 바닥 (가로 m, 카메라에서 먼 정도 m) + 높이 → 화면 비율. 카메라: 높이 1.3m, 가로 camX, 수평, 화면 세로 반 = 0.45 */
const cam = (camX: number) => (X: number, Z: number, h: number) => ({
  x: 0.5 + (X - camX) / Z / 0.9 / ASPECT,
  y: 0.5 + (1.3 - h) / Z / 0.9,
})
const linesFor = (camX: number, z: number, legM: number): CourseLines => {
  const p = cam(camX)
  return { start: { near: p(0, z - 1.5, 0), far: p(0, z + 1.5, 0) }, turn: { near: p(legM, z - 1.5, 0), far: p(legM, z + 1.5, 0) } }
}

/** 출발선 1m 뒤에서 1초 서 있다가 legs번 달리고 결승선을 지나 2m 더 간다. 참값 = 몸통이 출발선 · 결승선을 지난 시각 */
function run({ legM = 10, legs = 4, fps = 60, camX = 0, z = 10, v = 5, drop = [] as [number, number][], midPast = 0, hold = 1 } = {}) {
  const p = cam(camX)
  const reach = legM - 0.3 // 몸통은 반환선에 조금 못 미친다
  const way = [-1, ...Array.from({ length: legs - 1 }, (_, k) => (k % 2 ? -midPast : reach)), -2]
  const at = [hold]
  for (let k = 1; k < way.length; k++) at.push(at[k - 1] + Math.abs(way[k] - way[k - 1]) / v)
  const pos = (t: number) => {
    if (t <= hold) return way[0]
    for (let k = 1; k < way.length; k++) if (t < at[k]) return way[k - 1] + ((way[k] - way[k - 1]) * (t - at[k - 1])) / (at[k] - at[k - 1])
    return way[way.length - 1]
  }
  const n = Math.round((at[at.length - 1] + 0.5) * fps)
  const frames: PoseFrame[] = Array.from({ length: n }, (_, i) => {
    const t = i / fps
    if (drop.some(([a, b]) => t >= a && t <= b)) return { t, pts: null }
    const X = pos(t)
    const pts: LmPt[] = Array.from({ length: 33 }, () => ({ ...p(X, z, 1), v: 0.9 }))
    const put = (ids: number[], dx: number, h: number) => ids.forEach((id) => (pts[id] = { ...p(X + dx, z, h), v: 0.9 }))
    put([11, 12], 0, 1.4)
    put([23, 24], 0, 0.95)
    put([15, 16], 0.6, 1.2) // 앞으로 뻗은 손
    put([25, 26], 0, 0.5)
    // 두 발이 번갈아 떴다 닿는다 (둘 다 뜨는 때도 있음)
    const lift = (ph: number) => Math.max(0, Math.sin(2 * Math.PI * 1.7 * t + ph) + 0.3) * 0.2
    put([27, 29, 31], 0, lift(0))
    put([28, 30, 32], 0, lift(Math.PI))
    return { t, pts }
  })
  const start = hold + 1 / v
  const finish = at[at.length - 1] - 2 / v
  return { frames, start, finish, lines: linesFor(camX, z, legM), at }
}

describe('선 긋기 왕복달리기 시간', () => {
  it('두 점으로 그은 바닥 선에서 발 높이의 가로 자리', () => {
    expect(lineX({ near: { x: 0.1, y: 0.9 }, far: { x: 0.3, y: 0.7 } }, 0.8)).toBeCloseTo(0.2)
    expect(lineX({ near: { x: 0.1, y: 0.8 }, far: { x: 0.3, y: 0.8 } }, 0.8)).toBeNull()
  })
  for (const [name, o] of [
    ['10m × 4, 출발선 연장선에서', {}],
    ['10m × 4, 연장선에서 1.2m 벗어남', { camX: 1.2 }],
    ['20m × 4', { legM: 20, z: 20 }],
    ['10m × 2', { legs: 2 }],
    ['30fps', { fps: 30 }],
  ] as const) {
    it(`${name}: 출발 · 결승 시각이 0.03초 안`, () => {
      const c = run(o)
      const legs = 'legs' in o ? o.legs : 4
      const r = runTimes(c.frames, ASPECT, c.lines, { legs, legM: 'legM' in o ? o.legM : 10 })
      expect(r.problem).toBeNull()
      expect(r.marks).toHaveLength(legs + 1)
      expect(Math.abs(r.marks[0]! - c.start)).toBeLessThan(0.03)
      expect(Math.abs(r.marks[legs]! - c.finish)).toBeLessThan(0.03)
      for (let k = 1; k < legs; k++) expect(Math.abs(r.marks[k]! - c.at[k])).toBeLessThan(0.05)
    })
  }
  it('중간에 출발선을 넘어 돌아와도 결승으로 잡지 않는다', () => {
    const c = run({ midPast: 0.4 })
    const r = runTimes(c.frames, ASPECT, c.lines, { legs: 4, legM: 10 })
    expect(Math.abs(r.marks[4]! - c.finish)).toBeLessThan(0.03)
  })
  it('출발선이 오른쪽이어도 같다', () => {
    const c = run()
    const flip = c.frames.map((f) => ({ t: f.t, pts: f.pts!.map((q) => ({ ...q, x: 1 - q.x })) }))
    const m = (l: CourseLines['start']) => ({ near: { ...l.near, x: 1 - l.near.x }, far: { ...l.far, x: 1 - l.far.x } })
    const r = runTimes(flip, ASPECT, { start: m(c.lines.start), turn: m(c.lines.turn) }, { legs: 4, legM: 10 })
    expect(Math.abs(r.marks[4]! - r.marks[0]! - (c.finish - c.start))).toBeLessThan(0.04)
  })
  it('신호음부터: 출발 = 신호 시각', () => {
    const c = run()
    const r = runTimes(c.frames, ASPECT, c.lines, { legs: 4, legM: 10, signalAt: 0.7 })
    expect(r.problem).toBeNull()
    expect(r.marks[0]).toBe(0.7)
  })

  const noRecord = (r: ReturnType<typeof runTimes>) => {
    expect(r.problem).toBeTruthy()
    expect(r.marks[0] === null || r.marks[r.marks.length - 1] === null).toBe(true)
  }
  it('결승선을 지날 때 인식이 끊기면 기록을 내지 않는다', () => {
    const c = run()
    noRecord(runTimes(run({ drop: [[c.finish - 0.05, c.finish + 0.05]] }).frames, ASPECT, c.lines, { legs: 4, legM: 10 }))
  })
  it('출발선을 지날 때 끊겨도 내지 않는다', () => {
    const c = run()
    noRecord(runTimes(run({ drop: [[c.start - 0.05, c.start + 0.05]] }).frames, ASPECT, c.lines, { legs: 4, legM: 10 }))
  })
  it('달리는 중 0.5초 넘게 끊기면 내지 않고, 짧게 끊기면 낸다', () => {
    const c = run()
    noRecord(runTimes(run({ drop: [[4, 4.7]] }).frames, ASPECT, c.lines, { legs: 4, legM: 10 }))
    const ok = runTimes(run({ drop: [[4, 4.2]] }).frames, ASPECT, c.lines, { legs: 4, legM: 10 })
    expect(ok.problem).toBeNull()
    expect(ok.lost).toBeGreaterThan(0)
  })
  it('출발선이 화면에서 많이 비스듬하면 내지 않는다 (코스 가운데에서 찍은 영상은 0.14초 틀렸다)', () => {
    const c = run({ camX: 5 })
    expect(lineSlant(c.lines.start, ASPECT)).toBeGreaterThan(3)
    expect(lineSlant(run().lines.start, ASPECT)).toBeCloseTo(0)
    noRecord(runTimes(c.frames, ASPECT, c.lines, { legs: 4, legM: 10 }))
  })
  it('왕복 수가 모자라면 내지 않는다', () => {
    const c = run({ legs: 2 })
    noRecord(runTimes(c.frames, ASPECT, c.lines, { legs: 4, legM: 10 }))
  })
  it('처음부터 출발선을 넘어 서 있으면(선 통과 없음) 내지 않는다', () => {
    const c = run()
    noRecord(runTimes(c.frames.filter((f) => f.t > c.start + 0.1), ASPECT, c.lines, { legs: 4, legM: 10 }))
  })
  it('코스 끝에서 찍어 몸 크기가 크게 바뀌면 내지 않는다', () => {
    const c = run()
    const far = c.frames.map((f) => {
      const h = f.pts![23]
      const k = 1 - 0.6 * Math.max(0, Math.min(1, (h.x - 0.2) / 0.6))
      return { t: f.t, pts: f.pts!.map((q) => ({ ...q, y: h.y + (q.y - h.y) * k })) }
    })
    noRecord(runTimes(far, ASPECT, c.lines, { legs: 4, legM: 10 }))
  })
})

describe('녹화된 소리에서 신호음 찾기', () => {
  const rate = 48000
  const sound = (at: number | null, noise: number) => {
    let seed = 1
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
    return Float32Array.from({ length: rate * 5 }, (_, i) => {
      const t = i / rate
      const beep = at !== null && t >= at && t < at + 0.8 ? Math.sign(Math.sin(2 * Math.PI * 988 * t)) * 0.1 : 0
      return beep + rnd() * noise
    })
  }
  it('조용할 때 · 시끄러울 때 0.01초 안', () => {
    for (const noise of [0, 0.02, 0.08]) expect(Math.abs(findBeep(sound(2.345, noise), rate)! - 2.345)).toBeLessThan(0.01)
  })
  it('없으면 null', () => {
    expect(findBeep(sound(null, 0.1), rate)).toBeNull()
    expect(findBeep(sound(null, 0), rate)).toBeNull()
  })
})
