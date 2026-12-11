/**
 * 자세 분석: 장면마다 찍힌 몸 점(MediaPipe 33점)을 계산하기 좋은 시계열로 바꾼다 (2026-12-11).
 * - 카메라 쪽 몸(왼쪽/오른쪽)과 뛰는 방향을 정하고, 앞 = +x로 맞춘다
 * - 안 보이거나 튄 장면은 빈칸으로 보고 앞뒤로 채운다
 * - 흔들림은 4차 Butterworth 저역(6 Hz, 앞뒤 한 번씩)으로 거른다 — Sports2D(BSD-3)의 기본값과 같은 방식, 코드는 새로 씀
 */
import type { Pt } from './motion'

/** MediaPipe Pose 번호 (왼쪽이 홀수) */
export const LM = {
  lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16,
  lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28, lHeel: 29, rHeel: 30, lToe: 31, rToe: 32,
} as const

/** 0~1 정규화 좌표(y는 아래로 +), v = 보임 정도 0~1 */
export interface LmPt { x: number; y: number; v: number }
/** t = 영상 시각(초), 사람을 못 찾은 장면은 pts null */
export interface PoseFrame { t: number; pts: LmPt[] | null }

export type Joint = 'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle' | 'heel' | 'toe'
export const JOINTS: Joint[] = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'heel', 'toe']
const IDX: Record<Joint, [l: number, r: number]> = {
  shoulder: [LM.lShoulder, LM.rShoulder], elbow: [LM.lElbow, LM.rElbow], wrist: [LM.lWrist, LM.rWrist],
  hip: [LM.lHip, LM.rHip], knee: [LM.lKnee, LM.rKnee], ankle: [LM.lAnkle, LM.rAnkle],
  heel: [LM.lHeel, LM.rHeel], toe: [LM.lToe, LM.rToe],
}

/** 앞 = +x(가로세로비 반영), y 아래로 +. 장면 번호는 들어온 PoseFrame과 1:1 */
export interface Series {
  t: number[]
  fps: number
  side: 'l' | 'r'
  dir: 1 | -1
  /** 엉덩이–발목 거리 가운데값 (문턱을 몸 크기에 맞추려고) */
  leg: number
  j: Record<Joint, Pt[]>
}

const MIN_V = 0.5
const median = (a: number[]) => {
  const s = [...a].sort((p, q) => p - q)
  return s.length ? s[Math.floor(s.length / 2)] : NaN
}

/** 빈칸을 선형으로 채운다. 양 끝은 가장 가까운 값, 다 비었으면 0 */
export function fillGaps(vals: (number | null)[]): number[] {
  const known = vals.flatMap((v, i) => (v === null ? [] : [i]))
  if (!known.length) return vals.map(() => 0)
  return vals.map((v, i) => {
    if (v !== null) return v
    const next = known.find((k) => k > i)
    const prev = [...known].reverse().find((k) => k < i)
    if (prev === undefined) return vals[next!] as number
    if (next === undefined) return vals[prev] as number
    const a = vals[prev] as number
    const b = vals[next] as number
    return a + ((b - a) * (i - prev)) / (next - prev)
  })
}

/** 2차 구간 하나 (Direct Form II transposed), 첫 값에서 정상 상태로 시작해 끝 흔들림을 줄임 */
function biquad(x: number[], b0: number, b1: number, b2: number, a1: number, a2: number): number[] {
  const u = x[0]
  let z1 = u * (1 - b0)
  let z2 = u * (b2 - a2)
  return x.map((xi) => {
    const y = b0 * xi + z1
    z1 = b1 * xi - a1 * y + z2
    z2 = b2 * xi - a2 * y
    return y
  })
}

/** 4차 Butterworth 저역을 앞뒤로 한 번씩 (위상 지연 없음). fs < 15면 거르지 않는다 */
export function butterworth(x: number[], fs: number, fc = 6): number[] {
  if (fs < 15 || x.length < 4) return [...x]
  const k = Math.tan((Math.PI * fc) / fs)
  const stage = (v: number[], q: number) => {
    const n = 1 / (1 + k / q + k * k)
    const b0 = k * k * n
    return biquad(v, b0, 2 * b0, b0, 2 * (k * k - 1) * n, (1 - k / q + k * k) * n)
  }
  const pass = (v: number[]) => stage(stage(v, 0.5412), 1.3066)
  // 홀수 반사로 앞뒤를 덧대어 끝 왜곡을 줄인다
  const pad = Math.min(x.length - 1, Math.round((3 * fs) / fc))
  const head = Array.from({ length: pad }, (_, i) => 2 * x[0] - x[pad - i])
  const tail = Array.from({ length: pad }, (_, i) => 2 * x[x.length - 1] - x[x.length - 2 - i])
  const y = pass(pass([...head, ...x, ...tail]).reverse()).reverse()
  return y.slice(pad, pad + x.length)
}

/** 장면들 → 시계열. 사람이 있는 장면이 10개 미만이면 null */
export function buildSeries(frames: PoseFrame[], aspect: number): Series | null {
  const seen = frames.filter((f) => f.pts)
  if (seen.length < 10) return null

  const sideV = (s: 0 | 1) =>
    seen.reduce((sum, f) => sum + JOINTS.reduce((a, j) => a + f.pts![IDX[j][s]].v, 0), 0)
  const s: 0 | 1 = sideV(1) >= sideV(0) ? 1 : 0
  const pick = (f: PoseFrame, j: Joint): Pt | null => {
    const p = f.pts?.[IDX[j][s]]
    return p && p.v >= MIN_V ? { x: p.x * aspect, y: p.y } : null
  }

  const legs = frames.flatMap((f) => {
    const h = pick(f, 'hip')
    const a = pick(f, 'ankle')
    return h && a ? [Math.hypot(h.x - a.x, h.y - a.y)] : []
  })
  const leg = median(legs) || 0.3

  // 엉덩이가 마지막으로 받아들인 자리에서 다리 길이보다 더 튄 장면은 버린다 (5장면 넘게 이어지면 새 자리로 인정)
  let last: Pt | null = null
  let rejected = 0
  const keep = frames.map((f) => {
    const h = pick(f, 'hip')
    if (!h) return false
    if (last && Math.hypot(h.x - last.x, h.y - last.y) > leg && rejected < 5) {
      rejected++
      return false
    }
    last = h
    rejected = 0
    return true
  })

  const raw = Object.fromEntries(
    JOINTS.map((j) => [j, frames.map((f, i) => (keep[i] ? pick(f, j) : null))]),
  ) as Record<Joint, (Pt | null)[]>

  // 한 관절이라도 거의 안 보이면(발이 화면 밖 등) 채운 값으로 지어낸 각도가 나오므로 계산하지 않는다
  if (JOINTS.some((name) => raw[name].filter(Boolean).length < 10)) return null

  const hipX = raw.hip.flatMap((p) => (p ? [p.x] : []))
  const n5 = Math.max(1, Math.floor(hipX.length / 5))
  const mean = (a: number[]) => a.reduce((p, q) => p + q, 0) / a.length
  const dir: 1 | -1 = mean(hipX.slice(-n5)) < mean(hipX.slice(0, n5)) ? -1 : 1

  const t = frames.map((f) => f.t)
  const fps = 1 / median(t.slice(1).map((v, i) => v - t[i]))

  const j = Object.fromEntries(
    JOINTS.map((name) => {
      const xs = butterworth(fillGaps(raw[name].map((p) => (p ? p.x * dir : null))), fps)
      const ys = butterworth(fillGaps(raw[name].map((p) => (p ? p.y : null))), fps)
      return [name, xs.map((x, i) => ({ x, y: ys[i] }))]
    }),
  ) as Record<Joint, Pt[]>

  return { t, fps, side: s ? 'r' : 'l', dir, leg, j }
}
