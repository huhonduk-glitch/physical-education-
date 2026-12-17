/**
 * 10m 왕복달리기 영상 분석 (2026-12-16 교사 '10m 왕복달리기도 넣어줘').
 * 왕복 횟수는 기관마다 달라서(국민체력100 '10m 4회 왕복', 대학 실기 요강마다 다름) 정해 두지 않고, 영상에서 방향을 바꾼 횟수로 센다.
 * - 출발 = 엉덩이가 움직이기 시작한 때(출발 신호는 영상에서 알 수 없음), 끝 = 출발 자리를 다시 지난 때
 * - 구간마다 걸린 시간 · 가장 빠른 속도, 방향 바꾸기마다 걸린 시간 · 낮춘 깊이 · 무릎 각도
 * - m/s는 키를 넣으면 키로, 없으면 '방향 바꾼 두 자리 사이 = 구간 거리'로 어림한다 (엉덩이는 선까지 가지 않으므로 거칠다)
 * - 코스 끝(앞 · 뒤)에서 찍은 영상(몸 크기가 p95/p5로 1.6배 넘게 바뀜)은 재지 않는다 (2026-12-17 센서 기록이 있는 실제 입시 영상 3개로 확인:
 *   멀리 가면 사람이 작아져 1~2초씩 놓치고, 결승선을 지나는 순간이 화면 밖이고, 원근 때문에 거리가 고르지 않아 1.24초 · 8.77초(센서 7.32 · 7.86) 같은 틀린 값이 나왔다)
 * 기록(초)은 스톱워치 · 전자계측이 우선이다. 점수 · 등급은 만들지 않는다.
 */
import { jointAngle } from './motion'
import type { Series } from './poseSeries'

export interface ShuttleTurn {
  /** 방향을 바꾼 장면 (엉덩이가 가장 멀리 간 때) */
  at: number
  /** 엉덩이 가로 속도가 앞 구간 최고의 40% 아래였던 시간 = 멈췄다 다시 나가는 시간 (초) */
  time: number
  /** 서 있을 때보다 엉덩이를 낮춘 깊이 (다리 길이 배수) */
  lower: number
  /** 방향 바꿀 때 가장 굽힌 무릎 각도 */
  knee: number | null
}
export interface ShuttleLeg { from: number; to: number; time: number; peak: number }
export interface Shuttle {
  start: number
  /** 출발 자리를 다시 지난 장면 (못 지났으면 null) */
  finish: number | null
  total: number | null
  legs: ShuttleLeg[]
  turns: ShuttleTurn[]
  /** 엉덩이 가로 이동 1단위 = 몇 m (어림) */
  mPerUnit: number
  scaleBy: 'height' | 'course'
}

const r2 = (x: number) => Math.round(x * 100) / 100
const pct = (a: number[], p: number) => {
  const q = [...a].sort((x, y) => x - y)
  return q[Math.min(q.length - 1, Math.floor(p * q.length))]
}

/**
 * 코스 위 자리 신호: 옆에서 찍었으면 엉덩이 가로 자리, 끝에서 찍었으면 발 높이(몸 크기가 크게 바뀌면 끝에서 찍은 것).
 * unit = 문턱 단위 (옆 = 다리 길이, 끝 = 신호 폭의 1/10 — shortcut: 10m 코스를 다리 약 10개로 본 어림, 다른 거리면 문턱이 어긋날 수 있음)
 */
export function courseSignal(s: Series): { pos: number[]; view: 'side' | 'end'; unit: number } {
  const size = s.t.map((_, i) => Math.hypot(s.j.shoulder[i].x - s.j.ankle[i].x, s.j.shoulder[i].y - s.j.ankle[i].y))
  if (pct(size, 0.95) > 1.6 * pct(size, 0.05)) {
    // 거리는 발이 바닥에 닿은 화면 높이로 (멀수록 화면 위). 예전 '1 / 몸 크기'는 선을 짚으려 숙이면 몸이 작아져 멀리 간 것처럼 튀었다 (2026-12-17 실제 입시 영상)
    const pos = s.t.map((_, i) => -Math.max(s.j.ankle[i].y, s.j.heel[i].y, s.j.toe[i].y))
    return { pos, view: 'end', unit: (Math.max(...pos) - Math.min(...pos)) / 10 }
  }
  return { pos: s.j.hip.map((p) => p.x), view: 'side', unit: s.leg }
}

const velOf = (s: Series, pos: number[]) =>
  pos.map((_, i) => {
    const a = Math.max(0, i - 1)
    const b = Math.min(pos.length - 1, i + 1)
    return (pos[b] - pos[a]) / (s.t[b] - s.t[a] || 1)
  })

/** 코스 위를 다리 길이 3배(끝에서 찍었으면 몸 크기 1.6배) 넘게 오가며 방향을 한 번 넘게 바꿨으면 왕복달리기로 본다 */
export function looksShuttle(s: Series): boolean {
  const { pos, view } = courseSignal(s)
  const wide = view === 'end' || Math.max(...pos) - Math.min(...pos) > 3 * s.leg
  return wide && turnsOf(pos).length >= 1
}

/** 이력 방식 극값: 앞 극값에서 전체 폭의 40% 넘게 되돌아오면 그 사이 가장 먼 곳이 방향을 바꾼 곳 */
function turnsOf(x: number[], from = 0): number[] {
  const span = Math.max(...x) - Math.min(...x)
  const need = 0.4 * span
  const out: number[] = []
  let ext = from
  let dir = 0
  for (let i = from + 1; i < x.length; i++) {
    if (dir === 0) {
      if (Math.abs(x[i] - x[from]) > need) (dir = Math.sign(x[i] - x[from])), (ext = i)
      continue
    }
    if ((x[i] - x[ext]) * dir > 0) ext = i
    else if ((x[ext] - x[i]) * dir > need) {
      out.push(ext)
      dir = -dir
      ext = i
    }
  }
  return out
}

export function shuttleAnalysis(s: Series, legM = 10, cmPerUnit: number | null = null): Shuttle | null {
  const { pos: x, view, unit } = courseSignal(s)
  if (view === 'end') return null // 코스 끝에서 찍은 영상은 믿을 만큼 못 잰다 (맨 위 설명)
  const n = x.length
  const v = velOf(s, x)
  const vmax = Math.max(...v.map(Math.abs))
  if (vmax < 1.5 * unit) return null
  // 출발: 처음으로 빨라진 때(최고의 30%)에서 거꾸로 거의 멈춘 때(다리 0.3배/초)까지
  let start = v.findIndex((q) => Math.abs(q) > 0.3 * vmax)
  while (start > 0 && Math.abs(v[start - 1]) > 0.3 * unit) start--
  const turns = turnsOf(x, start)
  if (!turns.length) return null
  // 끝: 마지막으로 방향 바꾼 뒤 출발 자리를 지난 때 (장면 사이는 직선으로 이어 시각을 어림)
  const x0 = x[start]
  const last = turns[turns.length - 1]
  const back = Math.sign(x0 - x[last])
  let finish: number | null = null
  let total: number | null = null
  for (let i = last + 1; i < n; i++) {
    if ((x[i] - x0) * back >= 0) {
      finish = i
      const f = (x0 - x[i - 1]) / (x[i] - x[i - 1] || 1)
      total = r2(s.t[i - 1] + f * (s.t[i] - s.t[i - 1]) - s.t[start])
      break
    }
  }
  const marks = [start, ...turns, finish ?? n - 1]
  // 축척: 키가 있으면 키로, 없으면 방향 바꾼 자리끼리(또는 출발 ~ 첫 방향 바꾸기) 거리 = 구간 거리
  const dists = turns.length >= 2 ? turns.slice(1).map((t, k) => Math.abs(x[t] - x[turns[k]])) : [Math.abs(x[turns[0]] - x0)]
  const course = dists.reduce((a, b) => a + b, 0) / dists.length
  const mPerUnit = cmPerUnit ? cmPerUnit / 100 : legM / (course || 1)
  const legs = marks.slice(1).map((to, k) => {
    const from = marks[k]
    let peak = 0
    for (let i = from; i <= to; i++) peak = Math.max(peak, Math.abs(v[i]))
    return { from, to, time: r2(s.t[to] - s.t[from]), peak: r2(peak * mPerUnit) }
  })
  const standY = [...s.j.hip.slice(0, Math.max(1, start)).map((p) => p.y)].sort((a, b) => a - b)
  const stand = standY[Math.floor(standY.length / 2)]
  const out: ShuttleTurn[] = turns.map((t, k) => {
    const slow = 0.4 * Math.max(legs[k].peak, legs[k + 1]?.peak ?? 0) / mPerUnit
    let a = t
    let b = t
    while (a > marks[k] && Math.abs(v[a - 1]) < slow) a--
    while (b < marks[k + 2] && Math.abs(v[b + 1]) < slow) b++
    let low = t
    let knee: number | null = null
    for (let i = a; i <= b; i++) {
      if (s.j.hip[i].y > s.j.hip[low].y) low = i
      const kn = jointAngle(s.j.hip[i], s.j.knee[i], s.j.ankle[i])
      if (kn !== null && (knee === null || kn < knee)) knee = kn
    }
    return { at: t, time: r2(s.t[b] - s.t[a]), lower: r2((s.j.hip[low].y - stand) / s.leg), knee }
  })
  return { start, finish, total, legs, turns: out, mPerUnit, scaleBy: cmPerUnit ? 'height' : 'course' }
}

/** 고칠 점 후보 (판정 아님): 다른 방향 바꾸기보다 0.2초 넘게 오래 걸린 곳, 앞 구간보다 뒤 구간이 0.3초 넘게 느려짐 */
export function shuttleNotes(r: Shuttle): string[] {
  const notes: string[] = []
  if (r.turns.length >= 2) {
    const times = r.turns.map((t) => t.time)
    const best = Math.min(...times)
    r.turns.forEach((t, k) => {
      if (t.time - best > 0.2) notes.push(`${k + 1}번째 방향 바꾸기가 가장 빠른 때보다 ${r2(t.time - best)}초 더 걸렸어요`)
    })
  }
  const legs = r.legs.slice(0, r.finish === null ? -1 : undefined)
  if (legs.length >= 3) {
    const mid = legs.slice(1, -1).map((l) => l.time)
    if (mid.length >= 2 && mid[mid.length - 1] - mid[0] > 0.3) notes.push(`가운데 구간이 갈수록 느려졌어요 (${mid.join(' → ')}초)`)
  }
  return notes
}
