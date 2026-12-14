import { describe, expect, it } from 'vitest'
import { buildSeries, type Series } from '../src/lib/poseSeries'
import { armTrunk, findPhases, measure, pickFeedback, type Metric, type MetricId } from '../src/lib/sljump'
import { synthJump } from './fixtures/sljumpSynth'

const series = (o?: Parameters<typeof synthJump>[0]) => buildSeries(synthJump(o).frames, 1)!
const val = (m: Metric[], id: MetricId) => m.find((x) => x.id === id)!.value

describe('findPhases', () => {
  const { truth } = synthJump()
  const p = findPhases(series())
  it('최저점 · 이륙 · 착지를 ±2장면 안에서 찾는다', () => {
    expect(Math.abs(p.lowest! - truth.lowest)).toBeLessThanOrEqual(2)
    expect(Math.abs(p.takeoff! - truth.takeoff)).toBeLessThanOrEqual(2)
    expect(Math.abs(p.landing! - truth.landing)).toBeLessThanOrEqual(2)
  })
  it('최고점은 이륙과 착지 사이', () => {
    expect(p.apex!).toBeGreaterThan(p.takeoff!)
    expect(p.apex!).toBeLessThan(p.landing!)
  })
  it('30fps 영상에서도 이륙 · 착지를 ±1장면 안에서 찾는다', () => {
    const j = synthJump({ fps: 30 })
    const q = findPhases(buildSeries(j.frames, 1)!)
    expect(Math.abs(q.takeoff! - j.truth.takeoff)).toBeLessThanOrEqual(1)
    expect(Math.abs(q.landing! - j.truth.landing)).toBeLessThanOrEqual(1)
  })
  it('착지 자리가 화면에서 더 낮아도(모래에 발이 묻힘) 착지를 ±1장면 안에서 찾는다', () => {
    const j = synthJump({ landDrop: 0.024 }) // 다리 길이의 6% — 실제 영상에서 잰 차이
    const q = findPhases(buildSeries(j.frames, 1)!)
    expect(Math.abs(q.landing! - j.truth.landing)).toBeLessThanOrEqual(1)
  })
  it('착지 자리가 원근 때문에 화면에서 더 높아도(실제 체육관 영상) 착지를 ±1장면 안에서 찾는다', () => {
    const j = synthJump({ landDrop: -0.06 })
    const q = findPhases(buildSeries(j.frames, 1)!)
    expect(Math.abs(q.takeoff! - j.truth.takeoff)).toBeLessThanOrEqual(1)
    expect(Math.abs(q.landing! - j.truth.landing)).toBeLessThanOrEqual(1)
  })
  it('착지 전에 끊기면 착지 · 체공 · 착지 값이 없다', () => {
    const s = series({ cutBeforeLanding: true })
    const q = findPhases(s)
    expect(q.landing).toBeNull()
    const m = measure(s, q)
    expect(val(m, 'flight')).toBeNull()
    expect(val(m, 'landReach')).toBeNull()
  })
})

describe('measure', () => {
  const s = series()
  const m = measure(s, findPhases(s))
  it('체공 시간 ±0.05초', () => {
    expect(Math.abs(val(m, 'flight')! - synthJump().truth.flight)).toBeLessThanOrEqual(0.05)
  })
  it('최저점 무릎 · 몸통 · 팔 뒤로 빼기가 지어낸 값과 맞다', () => {
    expect(Math.abs(val(m, 'kneeLow')! - 90)).toBeLessThanOrEqual(3)
    expect(Math.abs(val(m, 'trunkLow')! - 40)).toBeLessThanOrEqual(3)
    expect(Math.abs(val(m, 'armBack')! - 60)).toBeLessThanOrEqual(6)
  })
  it('오른쪽 → 왼쪽으로 뛰어도 같은 값', () => {
    const r = series({ dir: -1 })
    const mr = measure(r, findPhases(r))
    for (const x of m) {
      const y = mr.find((z) => z.id === x.id)!.value
      if (x.value === null) expect(y).toBeNull()
      else expect(Math.abs(x.value - y!)).toBeLessThanOrEqual(1)
    }
  })
  it('모든 각도가 정의 범위 안', () => {
    const range: Partial<Record<MetricId, [number, number]>> = {
      kneeLow: [0, 180], hipLow: [0, 180], ankleLow: [0, 180], kneeTo: [0, 180], hipTo: [0, 180],
      trunkLow: [0, 90], leanTo: [0, 90], armBack: [-180, 180], armFwd: [-180, 180], toAngle: [-180, 180],
    }
    for (const x of m) {
      const r = range[x.id]
      if (r && x.value !== null) {
        expect(x.value).toBeGreaterThanOrEqual(r[0])
        expect(x.value).toBeLessThanOrEqual(r[1])
      }
    }
  })
})

describe('measure (직접 고친 순간)', () => {
  it('착지를 이륙보다 앞에 두면 체공 시간 · 착지 값이 없다', () => {
    const s = series()
    const p = findPhases(s)
    const m = measure(s, { ...p, landing: p.takeoff! - 5 })
    expect(val(m, 'flight')).toBeNull()
  })
})

describe('팔 · 이륙 방향 (실제 영상에서 찾은 문제)', () => {
  // 몸통 아래 방향에서 deg만큼(뒤로 +) 돌린 팔
  const setArm = (s: Series, i: number, deg: number) => {
    const sh = s.j.shoulder[i], hp = s.j.hip[i]
    const L = Math.hypot(hp.x - sh.x, hp.y - sh.y)
    const d = { x: (hp.x - sh.x) / L, y: (hp.y - sh.y) / L }, r = (deg * Math.PI) / 180
    s.j.wrist[i] = { x: sh.x + 0.2 * (d.x * Math.cos(r) - d.y * Math.sin(r)), y: sh.y + 0.2 * (d.x * Math.sin(r) + d.y * Math.cos(r)) }
  }
  it('머리 위로 올린 팔은 뒤로 빼기가 아니고, 최저점 0.7초 전에 뺀 팔도 센다', () => {
    const s = series()
    const p = findPhases(s)
    const L = p.lowest!, T = p.takeoff!
    for (let i = 0; i <= T; i++) {
      const deg = i < L - 50 ? 0 : i < L - 40 ? ((i - (L - 50)) / 10) * 50 : 50 - ((i - (L - 40)) / (T - (L - 40))) * 240
      setArm(s, i, deg) // 이륙 때 −190° = 몸통 선보다 10° 더 머리 위 (armTrunk로는 +170)
    }
    expect(armTrunk(s, T)).toBeCloseTo(170, 0)
    expect(Math.abs(val(measure(s, p), 'armBack')! - 50)).toBeLessThanOrEqual(3)
  })
  it('이륙 때 팔은 수평에서 잰다 (위로 곧게 = 90°, 앞으로 수평 = 0°)', () => {
    const s = series()
    const p = findPhases(s)
    const sh = s.j.shoulder[p.takeoff!]
    s.j.wrist[p.takeoff!] = { x: sh.x, y: sh.y - 0.2 }
    expect(Math.abs(val(measure(s, p), 'armFwd')! - 90)).toBeLessThanOrEqual(1)
    s.j.wrist[p.takeoff!] = { x: sh.x + 0.2, y: sh.y }
    expect(Math.abs(val(measure(s, p), 'armFwd')!)).toBeLessThanOrEqual(1)
  })
  it('이륙 방향은 비행 전체 엉덩이 궤적으로 어림한다 (이륙 직후 몇 장면이 흔들려도)', () => {
    const s = series()
    const p = findPhases(s)
    const T = p.takeoff!, E = p.landing!, h0 = s.j.hip[T]
    const [vx, vy, g] = [1, Math.tan((30 * Math.PI) / 180), 3]
    for (let i = T; i <= E; i++) {
      const t = s.t[i] - s.t[T]
      s.j.hip[i] = { x: h0.x + vx * t, y: h0.y - vy * t + 0.5 * g * t * t }
    }
    for (let i = T + 1; i <= T + 3; i++) s.j.hip[i] = { ...s.j.hip[i], y: h0.y - 0.002 * (i - T) } // 몸이 펴지며 엉덩이가 앞으로만 감
    expect(Math.abs(val(measure(s, p), 'toAngle')! - 30)).toBeLessThanOrEqual(3)
  })
})

describe('armTrunk (몸통 아래 방향 기준, 뒤로 = +)', () => {
  const at = (wrist: { x: number; y: number }): Series => {
    const p = (x: number, y: number) => [{ x, y }]
    return {
      t: [0], fps: 60, side: 'r', dir: 1, leg: 0.4, bg: [{ x: 0, y: 0 }],
      j: { shoulder: p(0, 0), hip: p(0, 0.3), wrist: [wrist], elbow: p(0, 0), knee: p(0, 0.5), ankle: p(0, 0.7), heel: p(0, 0.7), toe: p(0, 0.7) },
    }
  }
  it('팔이 수평으로 뒤 → 90, 앞 → −90, 몸통과 나란히 아래 → 0', () => {
    expect(armTrunk(at({ x: -0.2, y: 0 }), 0)).toBeCloseTo(90, 0)
    expect(armTrunk(at({ x: 0.2, y: 0 }), 0)).toBeCloseTo(-90, 0)
    expect(armTrunk(at({ x: 0, y: 0.2 }), 0)).toBeCloseTo(0, 0)
  })
})

describe('pickFeedback', () => {
  const m = (vals: Partial<Record<MetricId, number>>): Metric[] =>
    (Object.keys(vals) as MetricId[]).map((id) => ({ id, label: id, value: vals[id]!, unit: '°', at: 'lowest' }))
  it('팔을 거의 안 흔들면 팔 흔들기가 첫 항목', () => {
    const s = series({ noArm: true })
    expect(pickFeedback(measure(s, findPhases(s)), {})[0]?.id).toBe('armSwing')
  })
  it('교사 기준을 벗어난 값을 고르고, 많아도 2개까지', () => {
    const f = pickFeedback(m({ armBack: 60, kneeLow: 54, hipLow: 55, ankleLow: 105 }), {
      kneeLow: { min: 80, max: 100 }, hipLow: { min: 60 }, ankleLow: { max: 100 },
    })
    expect(f.length).toBe(2)
    expect(f.map((x) => x.id)).toContain('kneeLow')
  })
  it('기준이 없고 팔을 흔들었으면 고칠 점 없음', () => {
    expect(pickFeedback(m({ armBack: 60, kneeLow: 54 }), {})).toEqual([])
  })
  it('이륙 방향은 기준이 있어도 고르지 않는다', () => {
    expect(pickFeedback(m({ armBack: 60, toAngle: 70 }), { toAngle: { min: 29, max: 38 } })).toEqual([])
  })
})
