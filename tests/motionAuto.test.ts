import { describe, expect, it } from 'vitest'
import { autoPrompt, chainBreaks, generalAnalysis, guessKind, throwAnalysis } from '../src/lib/motionAuto'
import type { Joint, Series } from '../src/lib/poseSeries'
import type { Pt } from '../src/lib/motion'

const FPS = 30
type Pose = Record<Joint, Pt>
/** 장면마다 몸 점을 만드는 함수로 Series를 만든다 (다리 길이 0.5) */
function series(sec: number, pose: (t: number) => Pose): Series {
  const t = Array.from({ length: Math.round(sec * FPS) }, (_, i) => i / FPS)
  const ps = t.map(pose)
  const j = Object.fromEntries((['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'heel', 'toe'] as Joint[]).map((k) => [k, ps.map((p) => p[k])])) as Series['j']
  return { t, fps: FPS, side: 'r', dir: 1, leg: 0.5, j, bg: t.map(() => ({ x: 0, y: 0 })) }
}
const stand = (): Pose => ({
  shoulder: { x: 0, y: 0.2 }, elbow: { x: 0, y: 0.35 }, wrist: { x: 0, y: 0.5 },
  hip: { x: 0, y: 0.5 }, knee: { x: 0.02, y: 0.75 }, ankle: { x: 0, y: 1 }, heel: { x: -0.03, y: 1 }, toe: { x: 0.08, y: 1 },
})
/** 메디신볼 가슴 앞 던지기 흉내: 2초에 무릎을 굽혔다가 2.5초에 엉덩이 → 어깨 → 팔꿈치 → 손목 순서로 앞으로 뻗음 */
function chestThrow(...ats: number[]) {
  return deepThrow(0, ...ats)
}
/** dip = 던지기 전 깊이 앉는 정도 (메디신볼 머리 위 던지기처럼) */
function deepThrow(dip: number, ...ats: number[]) {
  const sig = (x: number, k: number) => 1 / (1 + Math.exp(-x * k))
  return (t: number): Pose => {
    const p = stand()
    const at = ats.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a))
    const bend = Math.max(0, 1 - Math.abs(t - (at - 0.5)) / 0.4) // 굽힘
    p.hip.y += (0.1 + dip) * bend
    p.hip.x -= dip * bend
    p.knee.x += (0.1 + dip / 2) * bend
    p.shoulder.y += (0.1 + dip) * bend
    p.knee.y += 0.05 * bend
    // 빠르게 뻗고(0 → 1) 0.8초 뒤 천천히 거둬들임
    const go = (lag: number) => ats.reduce((v, a) => v + sig(t - a + lag, 40) - sig(t - a - 1, 5), 0)
    p.hip.x += 0.05 * go(0.12)
    p.shoulder.x += 0.12 * go(0.08)
    p.elbow.x += 0.3 * go(0.04)
    p.elbow.y -= 0.1 * go(0.04)
    p.wrist.x += 0.55 * go(0)
    p.wrist.y -= 0.32 * go(0)
    return p
  }
}

describe('던지기형', () => {
  it('가슴 앞 던지기 → throw로 알아보고, 놓는 때 · 각도 · 힘 이어짐 순서', () => {
    const s = series(4, chestThrow(2.5))
    expect(guessKind(s)).toBe('throw')
    const [r, ...rest] = throwAnalysis(s)
    expect(rest).toHaveLength(0)
    expect(Math.abs(s.t[r.release] - 2.5)).toBeLessThan(0.05)
    expect(r.angle).toBeGreaterThan(20)
    expect(r.angle).toBeLessThan(40) // 위로 0.32 · 앞으로 0.55 → 약 30°
    expect(r.kneeBend!).toBeLessThan(160)
    expect(chainBreaks(r.chain, FPS)).toEqual([])
  })
  it('두 번 던지면 2회', () => {
    const s = series(7, chestThrow(1.5, 4.5))
    expect(throwAnalysis(s).length).toBe(2)
  })
})

it('깊이 한 번 앉았다 던지면 스쿼트가 아니라 던지기', () => {
  const s = series(4, deepThrow(0.2, 2.5))
  expect(guessKind(s)).toBe('throw')
})

it('2장면 안 차이는 순서 거스름으로 보지 않음', () => {
  const c = [{ joint: 'hip' as const, label: '엉덩이', dt: -0.1 }, { joint: 'shoulder' as const, label: '어깨', dt: -0.17 }, { joint: 'elbow' as const, label: '팔꿈치', dt: 0 }, { joint: 'wrist' as const, label: '손목', dt: 0 }]
  expect(chainBreaks(c, 30)).toEqual([])
  expect(chainBreaks(c, 60)).toEqual(['어깨이(가) 엉덩이보다 먼저'])
})

describe('일반 동작', () => {
  it('가만히 서 있으면 반복 없음, 관절 범위는 0 가까이', () => {
    const s = series(3, stand)
    const g = generalAnalysis(s)
    expect(g.repeat).toBeNull()
    expect(g.ranges.find((x) => x.id === 'knee')!.range).toBeLessThan(1)
    expect(guessKind(s)).toBe('general')
  })
  it('팔만 4번 흔들면 손으로 4회 · 무릎 범위는 작게', () => {
    const s = series(5, (t) => {
      const p = stand()
      const v = t > 0.5 && t < 4.5 ? (1 - Math.cos(2 * Math.PI * (t - 0.5))) / 2 : 0
      p.wrist.y -= 0.3 * v
      p.elbow.y -= 0.12 * v
      return p
    })
    const g = generalAnalysis(s)
    expect(g.repeat?.times.length).toBe(4)
    expect(g.repeat?.by).toContain('손')
  })
})

it('AI 질문: 선생님이 적은 종목 이름 · 숫자만', () => {
  const p = autoPrompt('메디신볼 던지기', 'throw', ['손 속도 6.1 m/s'])
  expect(p).toContain("'메디신볼 던지기'")
  expect(p).toContain('던지기 · 치기')
  expect(p).not.toMatch(/학번/)
})
