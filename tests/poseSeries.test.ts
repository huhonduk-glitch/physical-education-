import { describe, expect, it } from 'vitest'
import { buildSeries, butterworth, fillGaps, LM, shoulderSpread, type LmPt, type PoseFrame } from '../src/lib/poseSeries'

const sine = (hz: number, fs: number, sec: number) => Array.from({ length: fs * sec }, (_, i) => Math.sin(2 * Math.PI * hz * (i / fs)))
const amp = (x: number[]) => Math.max(...x.map(Math.abs))
const mid = (x: number[]) => x.slice(Math.floor(x.length / 4), Math.floor((x.length * 3) / 4))

/** 서 있는 사람 한 명 (오른쪽 점 보임 vR, 왼쪽 vL), 엉덩이 x = hipX */
function person(hipX: number, vR = 0.9, vL = 0.9): LmPt[] {
  const pts: LmPt[] = Array.from({ length: 33 }, () => ({ x: hipX, y: 0.5, v: 0.9 }))
  const set = (l: number, r: number, dx: number, y: number) => {
    pts[l] = { x: hipX + dx, y, v: vL }
    pts[r] = { x: hipX + dx, y, v: vR }
  }
  set(LM.lShoulder, LM.rShoulder, 0, 0.3)
  set(LM.lElbow, LM.rElbow, 0, 0.4)
  set(LM.lWrist, LM.rWrist, 0, 0.5)
  set(LM.lHip, LM.rHip, 0, 0.5)
  set(LM.lKnee, LM.rKnee, 0, 0.65)
  set(LM.lAnkle, LM.rAnkle, 0, 0.8)
  set(LM.lHeel, LM.rHeel, -0.01, 0.82)
  set(LM.lToe, LM.rToe, 0.03, 0.82)
  return pts
}
const walk = (n: number, from: number, to: number, dt = 1 / 30): PoseFrame[] =>
  Array.from({ length: n }, (_, i) => ({ t: i * dt, pts: person(from + ((to - from) * i) / (n - 1)) }))

describe('fillGaps', () => {
  it('빈칸을 선형으로 채우고 양 끝은 가까운 값', () => {
    expect(fillGaps([null, 1, null, 3, null])).toEqual([1, 1, 2, 3, 3])
  })
})

describe('butterworth (4차 · 6 Hz · 앞뒤 한 번씩)', () => {
  it('상수는 그대로', () => {
    butterworth(Array(120).fill(5), 60).forEach((v) => expect(v).toBeCloseTo(5, 6))
  })
  it('1 Hz는 거의 그대로, 최고점 자리도 그대로', () => {
    const x = sine(1, 60, 2)
    const y = butterworth(x, 60)
    expect(amp(mid(y))).toBeGreaterThan(0.97)
    expect(amp(mid(y))).toBeLessThan(1.03)
    const peak = (a: number[]) => {
      const s = a.slice(30, 90)
      return 30 + s.indexOf(Math.max(...s))
    }
    expect(Math.abs(peak(y) - peak(x))).toBeLessThanOrEqual(1)
  })
  it('20 Hz는 거의 없앰', () => {
    expect(amp(mid(butterworth(sine(20, 60, 2), 60)))).toBeLessThan(0.1)
  })
  it('fs 15 미만이면 거르지 않음', () => {
    const x = sine(1, 10, 2)
    expect(butterworth(x, 10)).toEqual(x)
  })
})

describe('buildSeries', () => {
  it('사람 있는 장면이 10개 미만이면 null', () => {
    const f = walk(9, 0.2, 0.3).concat([{ t: 1, pts: null }])
    expect(buildSeries(f, 1)).toBeNull()
  })
  it('발목 · 발이 한 번도 안 보이면(화면 밖) null — 지어낸 각도를 보여 주지 않게', () => {
    const f = walk(20, 0.2, 0.5).map((fr) => {
      const pts = fr.pts!.map((p, i) => ([LM.lAnkle, LM.rAnkle, LM.lHeel, LM.rHeel, LM.lToe, LM.rToe] as number[]).includes(i) ? { ...p, v: 0.1 } : p)
      return { t: fr.t, pts }
    })
    expect(buildSeries(f, 1)).toBeNull()
  })
  it('보임 정도가 큰 쪽을 고른다', () => {
    const f = Array.from({ length: 20 }, (_, i) => ({ t: i / 30, pts: person(0.3, 0.9, 0.3) }))
    expect(buildSeries(f, 1)?.side).toBe('r')
  })
  it('뛰는 방향을 알아내고 앞 = +x로 맞춘다', () => {
    const fwd = buildSeries(walk(20, 0.2, 0.7), 1)!
    expect(fwd.dir).toBe(1)
    const back = buildSeries(walk(20, 0.7, 0.2), 1)!
    expect(back.dir).toBe(-1)
    expect(back.j.hip[19].x).toBeGreaterThan(back.j.hip[0].x)
  })
  it('fps = 장면 간격 가운데값', () => {
    const ts = [0, 1 / 30, 2 / 30, 4 / 30, 5 / 30, 6 / 30, 7 / 30, 8 / 30, 9 / 30, 10 / 30, 11 / 30, 12 / 30]
    const f = ts.map((t) => ({ t, pts: person(0.3) }))
    expect(buildSeries(f, 1)?.fps).toBeCloseTo(30, 0)
  })
  it('한 장면만 튄 몸 점은 빈칸으로 보고 앞뒤로 채운다', () => {
    const f = walk(30, 0.2, 0.5, 1 / 60)
    f[15] = { t: f[15].t, pts: person(0.85) }
    const s = buildSeries(f, 1)!
    const [a, b, c] = [s.j.hip[14].x, s.j.hip[15].x, s.j.hip[16].x]
    expect(b).toBeGreaterThan(Math.min(a, c) - 0.01)
    expect(b).toBeLessThan(Math.max(a, c) + 0.01)
  })
})

describe('shoulderSpread', () => {
  // 어깨 · 엉덩이만 둔 장면: 옆에서면 두 어깨가 거의 겹치고, 뒤에서면 몸통 길이만큼 벌어짐
  const frames = (half: number): PoseFrame[] =>
    Array.from({ length: 12 }, (_, i) => {
      const pts: LmPt[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 1 }))
      pts[LM.lShoulder] = { x: 0.5 - half, y: 0.3, v: 1 }
      pts[LM.rShoulder] = { x: 0.5 + half, y: 0.3, v: 1 }
      pts[LM.lHip] = { x: 0.5 - half * 0.7, y: 0.6, v: 1 }
      pts[LM.rHip] = { x: 0.5 + half * 0.7, y: 0.6, v: 1 }
      return { t: i / 30, pts }
    })
  it('옆에서 찍으면 작고 뒤에서 찍으면 0.5를 넘는다', () => {
    expect(shoulderSpread(frames(0.02), 1)!).toBeLessThan(0.3)
    expect(shoulderSpread(frames(0.12), 1)!).toBeGreaterThan(0.5)
  })
  it('사람이 거의 없으면 null', () => {
    expect(shoulderSpread(frames(0.1).slice(0, 5), 1)).toBeNull()
  })
})
