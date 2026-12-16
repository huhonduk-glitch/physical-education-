import { describe, expect, it } from 'vitest'
import { buildSeries, pickJumper, type LmPt, type PoseFrame } from '../src/lib/poseSeries'
import { checkState, cmPerUnit, findPhases, jumpNumbers, liveAt, measure, stageAt, stageStarts, LEG_OF_HEIGHT } from '../src/lib/sljump'
import { synthJump } from './fixtures/sljumpSynth'

// 지어낸 점프: 넓적다리 · 종아리 0.2씩(다리 0.4), 발목이 0.4 앞으로, 발뒤꿈치 −0.02 · 발끝 +0.05
const j = synthJump()
const s = buildSeries(j.frames, 1)!
const p = findPhases(s)
const H = 170
const cm = cmPerUnit(s, H)!

describe('키로 cm 바꾸기', () => {
  it('다리(넓적다리 + 종아리) = 키 × 0.491', () => {
    expect(cm).toBeCloseTo((H * LEG_OF_HEIGHT) / 0.4, 0)
  })
  it('키가 말이 안 되면 바꾸지 않는다', () => {
    expect(cmPerUnit(s, 0)).toBeNull()
    expect(cmPerUnit(s, 400)).toBeNull()
  })
})

describe('jumpNumbers', () => {
  const k = jumpNumbers(s, p, cm)
  it('어림 기록 = 이륙 때 발끝 → 착지한 발뒤꿈치, ±3%', () => {
    const truth = (0.4 - 0.02 - 0.05) * cm
    expect(Math.abs(k.distance! - truth) / truth).toBeLessThan(0.03)
  })
  it('밀기 시간 ≈ 0.15초, 이륙 속도는 앞으로', () => {
    expect(Math.abs(k.pushTime! - 0.15)).toBeLessThanOrEqual(0.07) // 최저점 · 이륙 각각 ±2장면
    expect(k.takeoffVx!).toBeGreaterThan(0)
    expect(k.takeoffSpeed!).toBeGreaterThan(0)
  })
  it('키가 없으면 cm · m/s 값은 없고 시간만', () => {
    const z = jumpNumbers(s, p, null)
    expect(z.distance).toBeNull()
    expect(z.takeoffSpeed).toBeNull()
    expect(z.pushTime).not.toBeNull()
  })
  it('앉은 깊이는 +, 비행 중 엉덩이는 선 자세보다 높이 오른다', () => {
    expect(k.crouchDepth!).toBeGreaterThan(0)
    expect(k.peakRise!).toBeGreaterThan(0)
  })
})

describe('단계', () => {
  const st = stageStarts(s, p)
  it('준비 → 웅크리기 → 밀기 → 비행 → 착지 순서', () => {
    expect(stageAt(st, 0)).toBe(0)
    expect(stageAt(st, p.lowest!)).toBe(1)
    expect(stageAt(st, p.lowest! + 2)).toBe(2)
    expect(stageAt(st, p.apex!)).toBe(3)
    expect(stageAt(st, s.t.length - 1)).toBe(4)
  })
  it('웅크리기는 지어낸 내려가기 시작(0.5초) 근처', () => {
    expect(Math.abs(s.t[st[1]!] - 0.5)).toBeLessThanOrEqual(0.15)
  })
})

describe('liveAt', () => {
  it('최저점 무릎 ≈ 90°, 비행 꼭대기에서 엉덩이가 오르고 있지 않다', () => {
    expect(Math.abs(liveAt(s, p.lowest!, cm).knee! - 90)).toBeLessThanOrEqual(3)
    expect(liveAt(s, p.apex!, cm).rise!).toBeGreaterThan(0)
    expect(liveAt(s, p.apex!, null).speed).toBeNull()
  })
})

describe('checkState', () => {
  const m = measure(s, p)
  const arm = m.find((x) => x.id === 'armBack')!
  it('기준이 없으면 값만, 팔 흔들기는 근거로 판단', () => {
    expect(checkState(m.find((x) => x.id === 'kneeLow')!, {})).toBe('none')
    expect(checkState(arm, {})).toBe('ok')
    expect(checkState({ ...arm, value: 5 }, {})).toBe('off')
  })
  it('선생님 기준 밖이면 off', () => {
    expect(checkState(m.find((x) => x.id === 'kneeLow')!, { kneeLow: { min: 100 } })).toBe('off')
    expect(checkState(m.find((x) => x.id === 'kneeLow')!, { kneeLow: { min: 80, max: 100 } })).toBe('ok')
  })
})

describe('pickJumper', () => {
  // 가만히 서 있는 다른 사람을 장면마다 앞 순서에 넣어도 뛴 사람을 고른다
  const still = j.frames[0].pts!.map((q) => ({ ...q, x: q.x + 0.5 })) as LmPt[]
  const mixed: PoseFrame[] = j.frames.map((f, i) => ({ t: f.t, pts: still, people: i % 3 ? [still, f.pts!] : [f.pts!, still] }))
  it('엉덩이가 가장 많이 움직인 사람', () => {
    const out = pickJumper(mixed)
    expect(out.every((f, i) => f.pts === j.frames[i].pts)).toBe(true)
    expect(out.some((f) => 'people' in f)).toBe(false)
  })
  it('같은 사람을 두 번 잡은 장면이 있어도 끊기지 않는다 (실제 영상에서 찾은 문제)', () => {
    const dup = j.frames[40].pts!.map((q) => ({ ...q, x: q.x + 0.02, y: q.y - 0.02 })) as LmPt[]
    const frames: PoseFrame[] = j.frames.map((f, i) => ({ t: f.t, pts: f.pts, people: i === 40 ? [f.pts!, dup, still] : [f.pts!, still] }))
    const out = pickJumper(frames)
    expect(out.every((f, i) => f.pts === j.frames[i].pts)).toBe(true)
  })
  it('잠깐 놓쳤다가 다시 잡혀도 앞뒤를 이어 붙인다', () => {
    const frames: PoseFrame[] = j.frames.map((f, i) => ({ t: f.t, pts: f.pts, people: i >= 30 && i < 36 ? [still] : [f.pts!, still] }))
    const out = pickJumper(frames)
    expect(out.filter((f, i) => f.pts === j.frames[i].pts).length).toBe(j.frames.length - 6)
  })
  it('60fps에서 0.33초(20장면) 놓쳐도 이어 붙인다 — 예전엔 장면 수(15)로 재서 끊겼다 (2026-12-17 실제 영상)', () => {
    const frames: PoseFrame[] = j.frames.map((f, i) => ({ t: f.t, pts: f.pts, people: i >= 5 && i < 25 ? [still] : [f.pts!, still] }))
    const out = pickJumper(frames)
    expect(out.filter((f, i) => f.pts === j.frames[i].pts).length).toBe(j.frames.length - 20)
  })
  it('한 명뿐이면 그대로', () => {
    expect(pickJumper(j.frames)).toBe(j.frames)
  })
})
