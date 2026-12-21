// 체대입시 실기 · 보강훈련 (2026-12-21): 지그재그런 · 데드리프트 · 메디신볼 요강 참고값 — 지어낸 움직임으로 시험
import { describe, expect, it } from 'vitest'
import { shuttleNotes, zigzagAnalysis, courseSignal, looksShuttle } from '../src/lib/agility'
import { guessKind, mballCheck, throwAnalysis } from '../src/lib/motionAuto'
import { findRepsIn, measureRep } from '../src/lib/reps'
import type { Joint, Series } from '../src/lib/poseSeries'
import type { Pt } from '../src/lib/motion'

const FPS = 30
type Pose = Record<Joint, Pt>
function series(sec: number, pose: (t: number) => Pose): Series {
  const t = Array.from({ length: Math.round(sec * FPS) }, (_, i) => i / FPS)
  const ps = t.map(pose)
  const j = Object.fromEntries((['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'heel', 'toe'] as Joint[]).map((k) => [k, ps.map((p) => p[k])])) as Series['j']
  return { t, fps: FPS, side: 'r', dir: 1, leg: 0.5, j, bg: t.map(() => ({ x: 0, y: 0 })) }
}
const ease = (u: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2
const body = (x: number, y: number): Pose => ({
  shoulder: { x, y: y - 0.3 }, elbow: { x, y: y - 0.15 }, wrist: { x, y }, hip: { x, y },
  knee: { x: x + 0.03, y: y + 0.25 }, ankle: { x, y: y + 0.5 }, heel: { x: x - 0.03, y: y + 0.5 }, toe: { x: x + 0.08, y: y + 0.5 },
})

describe('지그재그런', () => {
  // 1초 서 있다가 콘 4개를 1초씩 돌아(콘마다 멈출 만큼 느려짐) 출발 자리 뒤까지 돌아옴
  const W: [number, number][] = [[0, 0], [2, 0.8], [4, 0], [6, 0.8], [3, 1.2], [-1, 1]]
  const zig = series(1 + (W.length - 1) + 1, (t) => {
    const k = Math.min(W.length - 2, Math.max(0, Math.floor(t - 1)))
    const u = t < 1 ? 0 : ease(t - 1 - k)
    const [ax, ay] = W[k]
    const [bx, by] = W[k + 1]
    return body(ax + (bx - ax) * u, 0.5 + 0.3 * (ay + (by - ay) * u))
  })
  it('콘 돌기 4번 · 구간 5개 · 전체 시간', () => {
    const r = zigzagAnalysis(zig)!
    expect(r.turns).toHaveLength(4)
    r.turns.forEach((c, k) => expect(Math.abs(zig.t[c.at] - (2 + k))).toBeLessThan(0.1))
    expect(r.legs).toHaveLength(5)
    expect(r.total).not.toBeNull()
    expect(r.total!).toBeGreaterThan(4)
    expect(r.total!).toBeLessThan(5)
    expect(r.scaleBy).toBe('leg')
    expect(shuttleNotes(r, '콘 돌기')).toEqual([])
  })
  it('서 있기만 하면 null', () => {
    expect(zigzagAnalysis(series(3, () => body(0, 0.5)))).toBeNull()
  })
})

describe('데드리프트', () => {
  // 0.5초 서 있다가 2초마다 엉덩이를 접어 몸통을 숙임(무릎은 조금만), 4회
  const dl = series(9, (t) => {
    const d = t < 0.5 || t > 8.5 ? 0 : ease(((t - 0.5) % 2) < 1 ? (t - 0.5) % 2 : 2 - ((t - 0.5) % 2))
    const hip = { x: -0.12 * d, y: 0.5 + 0.04 * d }
    const shoulder = { x: hip.x + 0.28 * d, y: hip.y - 0.3 + 0.2 * d }
    return {
      shoulder, elbow: { x: shoulder.x, y: shoulder.y + 0.15 }, wrist: { x: shoulder.x, y: shoulder.y + 0.3 }, hip,
      knee: { x: 0.01 + 0.02 * d, y: 0.75 }, ankle: { x: 0, y: 1 }, heel: { x: -0.03, y: 1 }, toe: { x: 0.08, y: 1 },
    }
  })
  it('자동으로 데드리프트로 알아보고 4회를 센다', () => {
    expect(guessKind(dl)).toBe('deadlift')
    expect(findRepsIn('deadlift', dl)).toHaveLength(4)
  })
  it('회차마다 엉덩이를 깊게 접고 무릎은 덜 굽힘', () => {
    const v = measureRep('deadlift', dl, findRepsIn('deadlift', dl)[0])
    expect(v.depth!).toBeLessThan(90)
    expect(v.knee!).toBeGreaterThan(130)
    expect(v.trunk!).toBeGreaterThan(60)
    expect(v.thigh).toBeNull()
  })
  it('한 장면 인식이 튀어도 가장 깊은 각도는 그 장면이 아님 (실제 영상 0.8°)', () => {
    const r = findRepsIn('deadlift', dl)[0]
    const j = { ...dl.j, shoulder: dl.j.shoulder.map((p, i) => (Math.abs(i - r.b) <= 2 ? { ...dl.j.knee[i], x: dl.j.knee[i].x + 0.01 } : p)) }
    const v = measureRep('deadlift', { ...dl, j }, r)
    expect(v.depth!).toBeGreaterThan(30)
    expect(v.depth!).toBeLessThan(90)
  })
  it('바닥까지 깊게 숙여도 코스 끝에서 찍은 달리기로 보지 않음', () => {
    const deep = series(5, (t) => {
      const d = ease(t < 2.5 ? t / 2.5 : (5 - t) / 2.5)
      const hip = { x: -0.15 * d, y: 0.5 + 0.06 * d }
      const shoulder = { x: hip.x + 0.33 * d, y: hip.y - 0.3 + 0.36 * d }
      return {
        shoulder, elbow: { x: shoulder.x, y: shoulder.y + 0.15 }, wrist: { x: shoulder.x, y: shoulder.y + 0.3 }, hip,
        knee: { x: 0.01 + 0.03 * d, y: 0.75 }, ankle: { x: 0, y: 1 }, heel: { x: -0.03, y: 1 }, toe: { x: 0.08, y: 1 },
      }
    })
    expect(courseSignal(deep).view).toBe('side')
    expect(looksShuttle(deep)).toBe(false)
  })
  it('바닥에서 오래 멈춰 몸통이 누워 있어도 팔굽혀펴기로 보지 않음', () => {
    // 0.5초 만에 숙이고 6초 머문 뒤 일어나기를 2번 (설명하며 멈추는 영상)
    const hold = series(15, (t) => {
      const c = t % 7.5
      const d = c < 0.5 ? 0 : c < 1 ? ease((c - 0.5) / 0.5) : c < 7 ? 1 : ease((7.5 - c) / 0.5)
      const hip = { x: -0.15 * d, y: 0.5 + 0.06 * d }
      const shoulder = { x: hip.x + 0.33 * d, y: hip.y - 0.3 + 0.3 * d }
      return {
        shoulder, elbow: { x: shoulder.x, y: shoulder.y + 0.15 }, wrist: { x: shoulder.x, y: shoulder.y + 0.3 }, hip,
        knee: { x: 0.01 + 0.03 * d, y: 0.75 }, ankle: { x: 0, y: 1 }, heel: { x: -0.03, y: 1 }, toe: { x: 0.08, y: 1 },
      }
    })
    expect(guessKind(hold)).not.toMatch(/pushup|kneePushup/i)
  })
})

describe('메디신볼 요강 참고값', () => {
  // 손목을 2.5초에 빠르게 앞 · 위로 뻗어 던짐. overhead면 처음부터 손이 머리 위
  const thrower = (overhead: boolean) => series(4, (t) => {
    const p = body(0, 0.5)
    const go = 1 / (1 + Math.exp(-(t - 2.5) * 40))
    p.elbow.x += 0.3 * go
    p.wrist.x += 0.55 * go
    p.wrist.y -= (overhead ? 0.45 : 0) + 0.32 * go
    return p
  })
  it('가슴 앞: 손이 어깨보다 아래, 발은 바닥, 몸통은 거의 안 움직임', () => {
    const s = thrower(false)
    const c = mballCheck(s, throwAnalysis(s)[0])
    expect(c.handOverShoulder).toBeLessThan(0)
    expect(Math.abs(c.footLift)).toBeLessThan(0.02)
    expect(c.trunkMove!).toBeLessThan(5)
  })
  it('머리 위: 손이 어깨보다 위', () => {
    const s = thrower(true)
    expect(mballCheck(s, throwAnalysis(s)[0]).handOverShoulder).toBeGreaterThan(0)
  })
})
