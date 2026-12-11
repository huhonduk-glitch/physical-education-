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

describe('armTrunk (몸통 아래 방향 기준, 뒤로 = +)', () => {
  const at = (wrist: { x: number; y: number }): Series => {
    const p = (x: number, y: number) => [{ x, y }]
    return {
      t: [0], fps: 60, side: 'r', dir: 1, leg: 0.4,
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
