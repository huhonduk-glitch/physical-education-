import { describe, expect, it } from 'vitest'
import { bodyBend, findReps, findRepsIn, measureRep, repFeedback, repPrompt, type RepValues } from '../src/lib/reps'
import type { Series } from '../src/lib/poseSeries'
import type { Pt } from '../src/lib/motion'

const FPS = 30
/** 지어낸 스쿼트: 서 있다가(1초) period초마다 한 번씩 앉았다 일어남. depthOf(n) = n번째 회차 깊이(0~1) */
function squat(reps: number, period = 2, depthOf = (_n: number) => 1): Series {
  const n = Math.round((1 + reps * period + 1) * FPS)
  const t = Array.from({ length: n }, (_, i) => i / FPS)
  const d = t.map((x) => {
    if (x < 1 || x >= 1 + reps * period) return 0
    const k = Math.floor((x - 1) / period)
    return depthOf(k) * (1 - Math.cos((2 * Math.PI * (x - 1 - k * period)) / period)) / 2
  })
  const at = (f: (v: number) => Pt) => d.map(f)
  const ankle = at(() => ({ x: 0, y: 1 }))
  const knee = at((v) => ({ x: 0.12 * v + 0.02, y: 0.75 + 0.03 * v }))
  const hip = at((v) => ({ x: -0.22 * v, y: 0.5 + 0.3 * v }))
  const shoulder = at((v) => ({ x: -0.22 * v + 0.2 * v, y: 0.2 + 0.32 * v }))
  return {
    t, fps: FPS, side: 'r', dir: 1, leg: 0.5,
    j: { shoulder, elbow: shoulder, wrist: shoulder, hip, knee, ankle, heel: ankle, toe: at(() => ({ x: 0.1, y: 1 })) },
    bg: t.map(() => ({ x: 0, y: 0 })),
  }
}

describe('findReps', () => {
  it('사인 신호 4번 → 4회, 내려가기 ≈ 올라오기 ≈ 반 주기', () => {
    const s = squat(4)
    const reps = findRepsIn('squat', s)
    expect(reps).toHaveLength(4)
    for (const r of reps) {
      expect(s.t[r.b] - s.t[r.s]).toBeGreaterThan(0.6)
      expect(s.t[r.b] - s.t[r.s]).toBeLessThan(1.1)
      expect(s.t[r.e] - s.t[r.b]).toBeGreaterThan(0.6)
    }
  })
  it('움직임이 작으면 회차 없음', () => {
    expect(findReps(Array.from({ length: 90 }, (_, i) => 0.5 + 0.001 * Math.sin(i)), 0.05)).toEqual([])
  })
  it('영상이 회차 중간(깊은 자리)에서 시작하면 그 회차는 뺀다', () => {
    const sig = Array.from({ length: 200 }, (_, i) => Math.cos((2 * Math.PI * i) / 60)) // 0에서 가장 깊음
    const reps = findReps(sig, 0.5)
    expect(reps.every((r) => r.s > 0)).toBe(true)
    expect(reps.length).toBe(3)
  })
})

describe('measureRep', () => {
  it('스쿼트: 가장 깊을 때 무릎 각도 · 허벅지 · 몸통 숙임 · 시간', () => {
    const s = squat(3)
    const [r] = findRepsIn('squat', s)
    const v = measureRep('squat', s, r)
    expect(v.depth!).toBeLessThan(110)
    expect(v.lockout!).toBeGreaterThan(170)
    expect(v.thigh!).toBeLessThan(5) // 엉덩이가 무릎 높이 가까이
    expect(v.trunk!).toBeGreaterThan(0)
    expect(v.down! + v.up!).toBeGreaterThan(1.4)
  })
  it('몸 꺾임: 엉덩이가 처지면 +, 들리면 −', () => {
    const mk = (hipY: number): Series => {
      const one = (p: Pt) => [p]
      return {
        t: [0], fps: 30, side: 'r', dir: 1, leg: 0.5,
        j: { shoulder: one({ x: 0, y: 0.5 }), elbow: one({ x: 0, y: 0.6 }), wrist: one({ x: 0, y: 0.7 }), hip: one({ x: 0.4, y: hipY }), knee: one({ x: 0.6, y: 0.6 }), ankle: one({ x: 0.8, y: 0.7 }), heel: one({ x: 0.8, y: 0.7 }), toe: one({ x: 0.85, y: 0.7 }) },
        bg: [{ x: 0, y: 0 }],
      }
    }
    expect(bodyBend(mk(0.66), 0, 'ankle')!).toBeGreaterThan(5)
    expect(bodyBend(mk(0.5), 0, 'ankle')!).toBeLessThan(-5)
    expect(Math.abs(bodyBend(mk(0.6), 0, 'ankle')!)).toBeLessThan(1)
  })
})

describe('repFeedback', () => {
  it('선생님 기준을 벗어난 회차가 가장 많은 항목부터', () => {
    const s = squat(4)
    const rows = findRepsIn('squat', s).map((r) => measureRep('squat', s, r))
    const notes = repFeedback('squat', rows, { 'squat.down': { min: 2, tip: '천천히 2초 세며 내려가요' }, 'squat.depth': { max: 200 } })
    expect(notes[0].id).toBe('down')
    expect(notes[0].say).toBe('천천히 2초 세며 내려가요')
    expect(notes[0].reps).toEqual([1, 2, 3, 4])
  })
  it('기준이 없으면 앞 · 뒤 회차 비교: 뒤로 갈수록 얕아짐', () => {
    const s = squat(6, 2, (n) => (n < 3 ? 1 : 0.55))
    const rows = findRepsIn('squat', s).map((r) => measureRep('squat', s, r))
    expect(rows).toHaveLength(6)
    const notes = repFeedback('squat', rows, {})
    expect(notes.length).toBeGreaterThan(0)
    expect(notes.map((x) => x.say).join(' ')).toContain('얕아졌어요')
  })
  it('기준도 없고 바뀐 것도 없으면 빈 목록', () => {
    const s = squat(6)
    const rows = findRepsIn('squat', s).map((r) => measureRep('squat', s, r))
    expect(repFeedback('squat', rows, {})).toEqual([])
  })
})

it('AI 질문: 회차 값만, 이름 칸 없음', () => {
  const rows: RepValues[] = [{ depth: 80, knee: null, thigh: null, trunk: null, body: 4, down: 0.6, up: 0.5, lockout: 170 }]
  const p = repPrompt('pushup', rows, '어깨가 아프다고 함')
  expect(p).toContain('팔굽혀펴기 1회')
  expect(p).toContain('1회 80°')
  expect(p).toContain('선생님 메모: 어깨가 아프다고 함')
  expect(p).not.toMatch(/이름|학번/)
})
