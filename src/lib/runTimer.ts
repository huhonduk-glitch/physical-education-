/**
 * 폰으로 기록 측정 (2026-12-27 지시서): 삼각대에 세운 폰으로 찍은 영상에서 왕복달리기 시간을 잰다.
 * agility.ts(동작 분석)와 달리 교사가 화면에 맞춘 출발선 · 반환선을 기준으로 잰다.
 * - 선 = 바닥의 두 점. 옆에서 찍으면 바닥 선이 화면에서 비스듬하므로, 발이 닿은 높이에서 선의 가로 자리를 구해 몸통과 견준다
 * - 몸통 = 두 어깨 · 두 엉덩이의 가운데. 손 · 팔은 쓰지 않는다 (강남대 · 고려대 요강: 손으로 먼저 통과하면 파울)
 * - 결승 = 정한 횟수만큼 왕복한 뒤 출발선을 지날 때. 중간에 출발선 쪽으로 돌아온 것은 결승이 아니다
 * - 인식이 끊긴 자리는 채우지 않고 기록을 내지 않는다 (교사가 장면을 보고 직접 정할 수 있음)
 */
import { courseSignal } from './agility'
import type { Pt } from './motion'
import { buildSeries, butterworth, fillGaps, LM, type PoseFrame } from './poseSeries'

/** 바닥에 그은 선: 카메라에서 가까운 점 · 먼 점 (화면 비율 0~1) */
export interface FloorLine { near: Pt; far: Pt }
export interface CourseLines { start: FloorLine; turn: FloorLine }

export interface RunTimes {
  /** 출발 · 반환 1 … · 결승 시각(영상 초). 못 정한 것은 null */
  marks: (number | null)[]
  /** 달리는 동안(모르면 영상 전체) 사람을 못 찾은 장면의 비율 0~1 */
  lost: number
  /** 기록을 내지 못한 까닭 (냈으면 null) */
  problem: string | null
  /** 장면마다 발이 닿은 바닥 높이 (그리기용, 화면 비율) */
  ground: number[]
}

/** 바닥 높이 y에서 선의 가로 자리. 화면에서 가로로 누운 선은 정할 수 없어 null */
export function lineX(l: FloorLine, y: number): number | null {
  const dy = l.near.y - l.far.y
  return Math.abs(dy) < 0.005 ? null : l.far.x + ((l.near.x - l.far.x) * (y - l.far.y)) / dy
}

/**
 * 선이 화면에서 누운 정도(가로 ÷ 세로). 인식한 발은 실제 바닥보다 몇 cm 높게 찍히고, 그 오차가 이만큼 곱해져 선 자리가 밀린다.
 * 폰이 선의 연장선 위에 있으면 0. 정답을 아는 시험 영상에서 코스 가운데(약 4)는 0.14초, 연장선 위(0)는 0.01초 안 (2026-12-27)
 */
export const lineSlant = (l: FloorLine, aspect: number) => (Math.abs(l.near.x - l.far.x) * aspect) / Math.max(1e-6, Math.abs(l.near.y - l.far.y))
export const SLANT_WARN = 1
export const SLANT_MAX = 2

const FEET = [LM.lAnkle, LM.rAnkle, LM.lHeel, LM.rHeel, LM.lToe, LM.rToe]
const MAX_GAP = 0.5 // 초. 이보다 오래 놓치면 그사이 무엇을 했는지 모른다
export const NEAR = 0.1 // 초. 선을 지나는 순간 앞뒤로 이만큼은 모든 장면에서 보여야 한다

/** 장면마다 가장 낮은 발의 높이 */
export const footY = (frames: PoseFrame[]) =>
  frames.map((f) => {
    const ys = f.pts ? FEET.filter((i) => f.pts![i].v >= 0.5).map((i) => f.pts![i].y) : []
    return ys.length ? Math.max(...ys) : null
  })
/** 장면마다 몸통(두 어깨 · 두 엉덩이 가운데)의 가로 자리 */
export const torsoX = (frames: PoseFrame[]) =>
  frames.map((f) => {
    const p = f.pts
    if (!p || Math.max(p[LM.lShoulder].v, p[LM.rShoulder].v) < 0.5 || Math.max(p[LM.lHip].v, p[LM.rHip].v) < 0.5) return null
    return (p[LM.lShoulder].x + p[LM.rShoulder].x + p[LM.lHip].x + p[LM.rHip].x) / 4
  })

export function runTimes(frames: PoseFrame[], aspect: number, lines: CourseLines, opt: { legs: number; legM: number; signalAt?: number }): RunTimes {
  const { legs, legM, signalAt } = opt
  const marks: (number | null)[] = Array(legs + 1).fill(null)
  if (signalAt !== undefined) marks[0] = signalAt
  const t = frames.map((f) => f.t)

  const feet = footY(frames)
  let x = torsoX(frames)
  const lostIn = (a: number, b: number) => {
    const part = x.filter((_, i) => t[i] >= a && t[i] <= b)
    return part.length ? part.filter((v) => v === null).length / part.length : 1
  }
  const out = (problem: string | null, ground: number[] = []): RunTimes => ({
    marks,
    lost: lostIn(marks[0] ?? -Infinity, marks[legs] ?? Infinity),
    problem,
    ground,
  })

  const series = buildSeries(frames, aspect)
  if (!series || feet.filter((v) => v !== null).length < 10) return out('사람을 충분히 찾지 못했어요. 머리부터 발끝까지 보이게, 조금 더 가까이에서 찍어 주세요.')
  if (courseSignal(series).view === 'end') return out('사람 크기가 크게 바뀌어요. 코스 끝에서 찍은 영상은 재지 않아요 — 코스 옆, 더 멀리에서 찍어 주세요.')

  // 바닥 높이: 뛰면 발이 뜨므로 앞뒤 0.25초 안에서 가장 낮게 내려온 발
  const fps = series.fps
  const fy = butterworth(fillGaps(feet), fps)
  const w = Math.round(0.25 * fps)
  const ground = fy.map((_, i) => Math.max(...fy.slice(Math.max(0, i - w), i + w + 1)))

  // 1초에 20m보다 빨리 옮긴 장면은 다른 사람 · 잘못 읽은 것 → 놓친 것으로
  const mid = [...ground].sort((a, b) => a - b)[Math.floor(ground.length / 2)]
  const [s0, r0] = [lineX(lines.start, mid), lineX(lines.turn, mid)]
  if (s0 === null || r0 === null || Math.abs(r0 - s0) < 0.15) return out('출발선 · 반환선을 다시 맞춰 주세요. 선마다 가까운 점과 먼 점을 바닥 선 위에 놓아요.', ground)
  if (lineSlant(lines.start, aspect) > SLANT_MAX) return out('출발선이 화면에서 너무 비스듬해요. 이대로는 0.1초 넘게 틀릴 수 있어 기록을 내지 않아요. 폰을 출발선을 옆으로 늘인 줄 위로 옮겨 다시 찍어 주세요.', ground)
  const perM = Math.abs(r0 - s0) / legM
  let last = -1
  x = x.map((v, i) => {
    if (v === null || (last >= 0 && Math.abs(v - x[last]!) > 20 * perM * (t[i] - t[last]))) return null
    last = i
    return v
  })
  const seen = x.map((v) => v !== null)
  const xs = butterworth(fillGaps(x), fps)
  // 코스 위 자리: 0 = 출발선, 1 = 반환선
  const u = xs.map((v, i) => {
    const a = lineX(lines.start, ground[i])!
    return (v - a) / (lineX(lines.turn, ground[i])! - a)
  })
  const after = (from: number, ok: (v: number, i: number) => boolean) => u.findIndex((v, i) => i >= from && ok(v, i))
  /** i−1 → i 사이에서 출발선(u = 0)을 지난 시각 */
  const crossAt = (i: number) => t[i - 1] + ((0 - u[i - 1]) / (u[i] - u[i - 1])) * (t[i] - t[i - 1])
  const clear = (at: number) => t[0] <= at - NEAR && t[t.length - 1] >= at + NEAR && t.every((v, i) => Math.abs(v - at) > NEAR || seen[i])

  let i = after(0, (v, k) => (signalAt === undefined ? v < 0 : t[k] >= signalAt && v < 0.3))
  if (i < 0) return out(signalAt === undefined ? '출발선 뒤에 선 모습을 찾지 못했어요. 출발선 1m 뒤에서 출발해야 해요. 선이 맞는지도 봐 주세요.' : '신호음이 울릴 때 출발선 쪽에 있는 사람을 찾지 못했어요.', ground)
  // 반환할 때마다: 반환선 쪽(0.7 넘음)과 출발선 쪽(0.3 아래)을 번갈아, 그 사이 가장 멀리 간 장면이 반환
  let first = -1
  for (let k = 1; k < legs; k++) {
    const far = k % 2 === 1
    const a = after(i, (v) => (far ? v > 0.7 : v < 0.3))
    if (a < 0) return out(`${k - 1}구간까지만 찾았어요. 왕복 횟수와 선을 확인해 주세요.`, ground)
    if (k === 1) first = a
    const b = after(a, (v) => (far ? v < 0.3 : v > 0.7))
    if (b < 0) return out(`${k}구간 뒤에 돌아오는 모습을 찾지 못했어요. 왕복 횟수와 선을 확인해 주세요.`, ground)
    let ext = a
    for (let q = a; q <= b; q++) if (far ? u[q] > u[ext] : u[q] < u[ext]) ext = q
    marks[k] = t[ext]
    i = b
  }
  if (signalAt === undefined) {
    let c = first
    while (!(u[c - 1] < 0 && u[c] >= 0)) c--
    const at = crossAt(c)
    if (!clear(at)) return out('출발선을 지나는 순간 사람을 놓쳤어요. 다시 찍거나, 장면을 보고 출발을 직접 정해 주세요.', ground)
    marks[0] = at
  }
  const f = after(i, (v) => v <= 0)
  if (f < 0) return out('결승선(출발선)을 지나는 모습이 없어요. 결승선을 2m 넘게 지나 달린 뒤 멈춰야 해요.', ground)
  const at = crossAt(f)
  if (!clear(at)) return out('결승선을 지나는 순간 사람을 놓쳤어요. 다시 찍거나, 장면을 보고 결승을 직접 정해 주세요.', ground)
  // 달리는 중 오래 끊기면 왕복 횟수를 믿을 수 없다
  let prev = marks[0]!
  for (let q = 0; q < t.length; q++) {
    if (t[q] <= marks[0]! || !seen[q]) continue
    if (t[q] - prev > MAX_GAP) return out(`달리는 중 ${prev.toFixed(1)}초부터 ${(t[q] - prev).toFixed(1)}초 동안 사람을 놓쳤어요. 다시 찍어 주세요.`, ground)
    prev = t[q]
    if (t[q] > at) break
  }
  marks[legs] = at
  return out(null, ground)
}

/** 앱 신호음(audio.ts 'long') 높이 */
const BEEP_HZ = 988

/**
 * 녹화된 소리에서 앱 신호음이 시작된 때(초). 소리를 내라고 시킨 때가 아니라 실제로 들린 때를 쓰므로 폰의 소리 지연이 기록에 섞이지 않는다.
 * 0.02초 창마다 988 Hz가 차지하는 몫을 보고, 0.4초 넘게 이어진 첫 구간의 시작을 고른다.
 */
export function findBeep(s: Float32Array, rate: number): number | null {
  const N = Math.round(rate * 0.02)
  const hop = Math.round(rate * 0.0025)
  const c = 2 * Math.cos((2 * Math.PI * BEEP_HZ) / rate)
  const amp: number[] = []
  const on: boolean[] = []
  for (let at = 0; at + N <= s.length; at += hop) {
    let a = 0
    let b = 0
    let e = 0
    for (let k = at; k < at + N; k++) {
      const z = s[k] + c * a - b
      b = a
      a = z
      e += s[k] * s[k]
    }
    const p = a * a + b * b - c * a * b
    amp.push(Math.sqrt(Math.max(0, p)))
    on.push(e / N > 1e-8 && (2 * p) / (N * e) > 0.3)
  }
  const need = Math.round((0.4 * rate) / hop)
  for (let i = 0; i < on.length; i++) {
    if (!on[i]) continue
    let end = i
    while (end < on.length && on[end]) end++
    if (end - i >= need) {
      // 창이 신호음과 반쯤 겹칠 때 크기가 절반 → 그 창의 가운데가 시작
      const half = [...amp.slice(i, end)].sort((p, q) => p - q)[Math.floor((end - i) / 2)] / 2
      let k = i
      while (k > 0 && amp[k] > half) k--
      while (amp[k] < half) k++
      return (k * hop + N / 2) / rate
    }
    i = end
  }
  return null
}
