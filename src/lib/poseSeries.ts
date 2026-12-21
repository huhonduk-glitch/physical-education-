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
/** t = 영상 시각(초), 사람을 못 찾은 장면은 pts null. people = 여러 명을 찾았을 때 모두 (pickJumper가 한 명으로 줄임) */
export interface PoseFrame {
  t: number
  pts: LmPt[] | null
  people?: LmPt[][]
  /** 카메라 움직임 재기용 작은 흑백 그림 (withCamera가 bg로 바꾸고 버림) */
  g?: Uint8Array
  /** 첫 장면보다 배경이 밀린 양 (화면 비율) — 실제 자리 = 화면 자리 − bg */
  bg?: { x: number; y: number }
}

const hipMid = (p: LmPt[]) => ({ x: (p[LM.lHip].x + p[LM.rHip].x) / 2, y: (p[LM.lHip].y + p[LM.rHip].y) / 2 })

/**
 * 여러 명이 찍힌 영상에서 뛴 사람만 남긴다: 장면마다 사람을 가까운 엉덩이끼리 이어 사람별 줄을 만들고,
 * 엉덩이가 가로로 가장 많이 움직인 줄(= 멀리뛰기 한 사람)을 고른다. 한 명만 찍힌 장면만 있으면 그대로.
 * axis 'y' = 세로로 가장 많이 움직인 사람 (스쿼트 · 팔굽혀펴기처럼 제자리 반복 운동), 'xy' = 가로 + 세로 (종목을 모를 때)
 */
export function pickJumper(frames: PoseFrame[], axis: 'x' | 'y' | 'xy' = 'x'): PoseFrame[] {
  if (!frames.some((f) => f.people)) return frames
  const STEP = 0.12 // 한 장면에 엉덩이가 이만큼(화면 비율) 넘게 옮기면 다른 사람으로 본다
  // 놓친 사이를 장면 수가 아니라 시간으로 (예전 '15장면'은 60fps에서 0.25초라 잠깐 놓쳐도 같은 사람이 끊겼다 — 2026-12-17 실제 영상)
  const GAP = 0.5
  const tracks: { at: (LmPt[] | null)[]; last: { x: number; y: number }; seen: number }[] = []
  const world = (p: LmPt[], f: PoseFrame) => {
    const h = hipMid(p)
    return { x: h.x - (f.bg?.x ?? 0), y: h.y - (f.bg?.y ?? 0) }
  }
  frames.forEach((f, i) => {
    const cands = f.people ?? (f.pts ? [f.pts] : [])
    const used = new Set<number>()
    const taken: { x: number; y: number }[] = []
    for (const p of cands) {
      const h = world(p, f)
      // 같은 사람을 두 번 잡은 겹친 결과는 버린다 (실제 영상에서 이것 때문에 따라가던 학생이 둘로 끊겼다)
      if (taken.some((q) => Math.hypot(q.x - h.x, q.y - h.y) < 0.06)) continue
      taken.push(h)
      let best = -1
      let bestD = STEP
      tracks.forEach((tr, k) => {
        const d = Math.hypot(tr.last.x - h.x, tr.last.y - h.y)
        if (!used.has(k) && tr.at[i] === undefined && f.t - frames[tr.seen].t <= GAP && d < bestD) (best = k), (bestD = d)
      })
      if (best < 0) {
        tracks.push({ at: Array(frames.length).fill(undefined), last: h, seen: i })
        best = tracks.length - 1
      }
      used.add(best)
      tracks[best].at[i] = p
      tracks[best].last = h
      tracks[best].seen = i
    }
  })
  const spread = (tr: (typeof tracks)[number]) => {
    const pts = tr.at.flatMap((p, i) => (p ? [world(p, frames[i])] : []))
    const range = (k: 'x' | 'y') => Math.max(...pts.map((q) => q[k])) - Math.min(...pts.map((q) => q[k]))
    return pts.length < 10 ? -1 : axis === 'xy' ? range('x') + range('y') : range(axis)
  }
  const jumper = tracks.reduce((a, b) => (spread(b) > spread(a) ? b : a))
  // 놓쳤다가 다시 잡혀 조각난 같은 사람을 앞뒤로 이어 붙인다 (빈틈 2초 · 엉덩이 거리 0.15 안 — 실제 왕복달리기 영상에서 0.6초 넘게 놓친 뒤 같은 사람이 다시 잡혔다)
  const span = (at: (LmPt[] | null | undefined)[]) => {
    const idx = at.flatMap((p, i) => (p ? [i] : []))
    return idx.length ? { a: idx[0], b: idx[idx.length - 1] } : null
  }
  const joins = (i: number, pi: LmPt[], j: number, pj: LmPt[]) => {
    const u = world(pi, frames[i])
    const w = world(pj, frames[j])
    return frames[j].t - frames[i].t <= 2 && Math.hypot(u.x - w.x, u.y - w.y) < 0.15
  }
  for (let grew = true; grew; ) {
    grew = false
    const J = span(jumper.at)!
    for (const tr of tracks) {
      const T = tr === jumper ? null : span(tr.at)
      if (!T) continue
      const after = T.a > J.b && joins(J.b, jumper.at[J.b]!, T.a, tr.at[T.a]!)
      const before = T.b < J.a && joins(T.b, tr.at[T.b]!, J.a, jumper.at[J.a]!)
      if (!after && !before) continue
      tr.at.forEach((p, i) => { if (p) jumper.at[i] = p })
      tr.at = []
      grew = true
      break
    }
  }
  return frames.map((f, i) => ({ t: f.t, pts: jumper.at[i] ?? null, ...(f.bg && { bg: f.bg }) }))
}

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
  /** 장면마다 배경 밀림(화면 비율). 그릴 때 화면 자리 = 값 + bg */
  bg: { x: number; y: number }[]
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

/**
 * 어깨 너비 ÷ 몸통 길이(가운데값). 옆에서 찍으면 두 어깨가 겹쳐 작고(대개 0.3 아래), 앞 · 뒤에서 찍으면 0.6 넘게 큼.
 * 앞뒤로 움직이는 동작은 화면에서 작게 보여 각도 · 속도가 틀리므로 알려 주려고 (실제 메디신볼 영상을 뒤에서 찍어 던진 순간을 놓침, 2026-12-21)
 */
export function shoulderSpread(frames: PoseFrame[], aspect: number): number | null {
  const r = frames.flatMap((f) => {
    if (!f.pts) return []
    const [ls, rs, lh, rh] = [f.pts[LM.lShoulder], f.pts[LM.rShoulder], f.pts[LM.lHip], f.pts[LM.rHip]]
    const torso = Math.hypot(((ls.x + rs.x - lh.x - rh.x) / 2) * aspect, (ls.y + rs.y - lh.y - rh.y) / 2)
    return torso > 0 ? [Math.hypot((ls.x - rs.x) * aspect, ls.y - rs.y) / torso] : []
  })
  return r.length >= 10 ? median(r) : null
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
    // 손으로 따라 찍어 카메라가 움직였으면 배경 밀림만큼 빼서 바닥에 붙은 자리로
    return p && p.v >= MIN_V ? { x: (p.x - (f.bg?.x ?? 0)) * aspect, y: p.y - (f.bg?.y ?? 0) } : null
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

  const bg = frames.map((f) => f.bg ?? { x: 0, y: 0 })
  return { t, fps, side: s ? 'r' : 'l', dir, leg, j, bg }
}
