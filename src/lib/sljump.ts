/**
 * 제자리멀리뛰기 자세 분석 (2026-12-11): 순간 찾기 · 측정 · 고칠 점.
 * 좌표는 poseSeries의 Series(앞 = +x, y 아래로 +). 각도 정의는 motion.ts 그대로.
 * 목표 범위 기본값은 없다(공개 근거를 못 찾음) — 교사가 정한 기준(PoseTargets)과
 * 원문으로 확인한 팔 흔들기 근거만으로 고칠 점을 고른다. 점수 · 달성률은 만들지 않는다.
 */
import { jointAngle, segmentAngle, tilt } from './motion'
import type { Joint, Series } from './poseSeries'

export interface Phases { lowest: number | null; takeoff: number | null; apex: number | null; landing: number | null }

export type MetricId =
  | 'kneeLow' | 'hipLow' | 'ankleLow' | 'trunkLow' | 'armBack'
  | 'kneeTo' | 'hipTo' | 'leanTo' | 'armFwd' | 'toAngle'
  | 'flight' | 'landReach' | 'fallBack'

export interface Metric { id: MetricId; label: string; value: number | null; unit: '°' | '초' | '다리' | ''; at: keyof Phases }

export const METRIC_INFO: Record<MetricId, { label: string; unit: Metric['unit'] }> = {
  kneeLow: { label: '앉을 때 무릎 각도', unit: '°' },
  hipLow: { label: '앉을 때 엉덩이 각도', unit: '°' },
  ankleLow: { label: '앉을 때 발목 각도', unit: '°' },
  trunkLow: { label: '앉을 때 몸통 기울기', unit: '°' },
  armBack: { label: '팔 뒤로 빼기', unit: '°' },
  kneeTo: { label: '이륙 때 무릎 펴기', unit: '°' },
  hipTo: { label: '이륙 때 엉덩이 펴기', unit: '°' },
  leanTo: { label: '이륙 때 몸 기울기(바닥에서)', unit: '°' },
  armFwd: { label: '이륙 때 팔 높이(수평에서)', unit: '°' },
  toAngle: { label: '이륙 방향', unit: '°' },
  flight: { label: '체공 시간', unit: '초' },
  landReach: { label: '착지 때 발 앞으로 뻗기', unit: '다리' },
  fallBack: { label: '착지 뒤 뒤로 무너짐', unit: '' },
}

export type PoseTargets = Partial<Record<MetricId, { min?: number; max?: number; tip?: string }>>

export interface Feedback { id: MetricId | 'armSwing'; say: string; why: string; off: number }

export const ARM_SWING_WHY = '팔을 흔든 점프가 평균 21.2% 더 멀리 — Ashby & Heegaard (2002) J Biomech 35:1631–1637 · Zhou 외 (2020) 리뷰'
export const TO_ANGLE_NOTE = '29~38°가 최적으로 여겨져 왔지만 이유는 분명하지 않고, 이륙 속도가 더 중요해요 — Zhou 외 (2020) ← Wakai & Linthorne (2005)'

const AIR = 0.03 // 발이 바닥에서 다리 길이의 3% 넘게 뜨면 떠 있음
const argBy = (from: number, to: number, f: (i: number) => number, better: (a: number, b: number) => boolean) => {
  let best = from
  for (let i = from + 1; i < to; i++) if (better(f(i), f(best))) best = i
  return best
}

export function findPhases(s: Series): Phases {
  const n = s.t.length
  const foot = (i: number) => Math.max(s.j.heel[i].y, s.j.toe[i].y) // 아래쪽 발 (y 아래로 +)
  // 바닥 = 앞 30% 장면의 발 높이 가운데값 (도움닫기 전에는 발이 바닥에 있음)
  const head = Array.from({ length: Math.max(1, Math.floor(n * 0.3)) }, (_, i) => foot(i)).sort((a, b) => a - b)
  const floor = head[Math.floor(head.length / 2)]
  const air = Array.from({ length: n }, (_, i) => foot(i) < floor - AIR * s.leg)

  let best: [number, number] | null = null
  for (let i = 0; i < n; ) {
    if (!air[i]) { i++; continue }
    let k = i
    while (k < n && air[k]) k++
    if (!best || k - i > best[1] - best[0]) best = [i, k]
    i = k
  }
  const hipY = (i: number) => s.j.hip[i].y
  if (!best || best[1] - best[0] < Math.max(2, Math.round(0.1 * s.fps))) {
    return { lowest: argBy(0, n, hipY, (a, b) => a > b), takeoff: null, apex: null, landing: null }
  }
  const [takeoff, end] = best
  const apex = argBy(takeoff, end, hipY, (a, b) => a < b)
  let landing: number | null = null
  if (end < n) {
    // 모래에 발이 묻히거나 착지 자리가 화면에서 높이가 달라 처음 바닥으로는 착지가 1~2장면 어긋난다(실제 영상: 다리 길이 6% 낮음) → 착지 뒤 0.5초 발 높이로 다시 본다
    const after = Array.from({ length: Math.min(n - end, Math.round(0.5 * s.fps)) }, (_, i) => foot(end + i)).sort((a, b) => a - b)
    const floor2 = after[Math.floor(after.length / 2)]
    landing = end
    for (let i = apex + 1; i < n; i++) if (foot(i) >= floor2 - AIR * s.leg) { landing = i; break }
  }
  return { lowest: argBy(0, Math.max(1, takeoff), hipY, (a, b) => a > b), takeoff, apex, landing }
}

/** 몸통 아래 방향(어깨→엉덩이)에서 팔(어깨→손목)까지 부호 있는 각, 뒤로 = +, (−180, 180] */
export function armTrunk(s: Series, i: number): number | null {
  const sh = s.j.shoulder[i]
  const d = { x: s.j.hip[i].x - sh.x, y: s.j.hip[i].y - sh.y }
  const a = { x: s.j.wrist[i].x - sh.x, y: s.j.wrist[i].y - sh.y }
  if ((!d.x && !d.y) || (!a.x && !a.y)) return null
  const deg = Math.round((Math.atan2(d.x * a.y - d.y * a.x, d.x * a.x + d.y * a.y) * 1800) / Math.PI) / 10
  return deg === -180 ? 180 : deg + 0
}

const r2 = (x: number) => Math.round(x * 100) / 100
const r1 = (x: number) => Math.round(x * 10) / 10

/** 팔 뒤로 빼기: 팔이 머리 위를 지나면 ±180에서 부호가 뒤집히므로, 팔이 몸통에 가장 가까운 장면부터 이어 붙여 가장 뒤로 간 각 */
function armBackMax(s: Series, from: number, to: number): number | null {
  const a: number[] = []
  for (let i = from; i <= to; i++) {
    const v = armTrunk(s, i)
    if (v !== null) a.push(v)
  }
  if (!a.length) return null
  const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180
  let k = 0
  for (let i = 1; i < a.length; i++) if (Math.abs(a[i]) < Math.abs(a[k])) k = i
  const u = [...a]
  if (Math.abs(a[k]) > 90 && a[k] > 0) u[k] = a[k] - 360 // 팔을 몸통 아래쪽으로 한 번도 안 내렸으면 머리 위(앞쪽)로 본다
  for (let i = k + 1; i < a.length; i++) u[i] = u[i - 1] + wrap(a[i] - a[i - 1])
  for (let i = k - 1; i >= 0; i--) u[i] = u[i + 1] - wrap(a[i + 1] - a[i])
  return r1(Math.max(...u))
}

/** 비행 중 엉덩이 궤적에 x = a + b·t, y = c + d·t + e·t² 를 맞춰 이륙 순간 방향(°, 위가 +). 이륙 직후 몸이 펴지는 흔들림에 덜 휘둘린다 */
function flightAngle(s: Series, from: number, to: number): number | null {
  if (to - from < 5) return null
  const T: number[] = [], X: number[] = [], Y: number[] = []
  for (let i = from; i <= to; i++) (T.push(s.t[i] - s.t[from]), X.push(s.j.hip[i].x), Y.push(s.j.hip[i].y))
  const S = (f: (i: number) => number) => T.reduce((acc, _, i) => acc + f(i), 0)
  const [n, t1, t2, t3, t4] = [T.length, S((i) => T[i]), S((i) => T[i] ** 2), S((i) => T[i] ** 3), S((i) => T[i] ** 4)]
  const vx = (n * S((i) => T[i] * X[i]) - t1 * S((i) => X[i])) / (n * t2 - t1 * t1)
  const det = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  const M = [[n, t1, t2], [t1, t2, t3], [t2, t3, t4]]
  const rhs = [S((i) => Y[i]), S((i) => T[i] * Y[i]), S((i) => T[i] ** 2 * Y[i])]
  const D = det(M)
  if (!D || !vx) return null
  const d = det(M.map((row, i) => row.map((v, j) => (j === 1 ? rhs[i] : v)))) / D // y의 처음 속도 (아래로 +)
  return r1((Math.atan2(-d, vx) * 180) / Math.PI)
}

export function measure(s: Series, p: Phases): Metric[] {
  const at = (i: number | null, f: (i: number) => number | null) => (i === null ? null : f(i))
  const J = (i: number, a: Joint, b: Joint, c: Joint) => jointAngle(s.j[a][i], s.j[b][i], s.j[c][i])
  const { lowest, takeoff, landing } = p

  const n = s.t.length
  // 앉는 동안 팔을 뒤로 빼는 데 1초 가까이 걸리기도 해서(실제 영상: 최저점 0.63초 전) 최저점 1초 전부터 본다
  const armBack = lowest === null ? null : armBackMax(s, Math.max(0, lowest - Math.round(1 * s.fps)), takeoff ?? n - 1)

  let fallBack: number | null = null
  if (landing !== null) {
    const heelX = s.j.heel[landing].x
    const end = Math.min(n - 1, landing + Math.round(0.5 * s.fps))
    fallBack = 0
    for (let i = landing; i <= end; i++) if (s.j.hip[i].x < heelX) fallBack = 1
  }

  const m = (id: MetricId, value: number | null, ph: keyof Phases): Metric => ({ id, ...METRIC_INFO[id], value, at: ph })
  return [
    m('kneeLow', at(lowest, (i) => J(i, 'hip', 'knee', 'ankle')), 'lowest'),
    m('hipLow', at(lowest, (i) => J(i, 'shoulder', 'hip', 'knee')), 'lowest'),
    m('ankleLow', at(lowest, (i) => J(i, 'knee', 'ankle', 'toe')), 'lowest'),
    m('trunkLow', at(lowest, (i) => {
      const t = tilt(s.j.hip[i], s.j.shoulder[i])
      return t === null ? null : Math.round((90 - t) * 10) / 10
    }), 'lowest'),
    m('armBack', armBack, 'lowest'),
    m('kneeTo', at(takeoff, (i) => J(i, 'hip', 'knee', 'ankle')), 'takeoff'),
    m('hipTo', at(takeoff, (i) => J(i, 'shoulder', 'hip', 'knee')), 'takeoff'),
    m('leanTo', at(takeoff, (i) => tilt(s.j.ankle[i], s.j.shoulder[i])), 'takeoff'),
    m('armFwd', at(takeoff, (i) => segmentAngle(s.j.shoulder[i], s.j.wrist[i])), 'takeoff'),
    m('toAngle', at(takeoff, (i) => flightAngle(s, i, landing ?? n - 1)), 'takeoff'),
    m('flight', takeoff !== null && landing !== null && landing > takeoff ? r2(s.t[landing] - s.t[takeoff]) : null, 'landing'),
    m('landReach', at(landing, (i) => r2((s.j.toe[i].x - s.j.hip[i].x) / s.leg)), 'landing'),
    m('fallBack', fallBack, 'landing'),
  ]
}

const ARM_ABSENT = 20 // 없음 감지 문턱(목표가 아님): 팔이 몸통 뒤로 20°도 안 가면 팔 흔들기가 거의 없다고 본다

const rangeText = (t: { min?: number; max?: number }, unit: string) =>
  t.min !== undefined && t.max !== undefined ? `${t.min}~${t.max}${unit}` : t.min !== undefined ? `${t.min}${unit} 이상` : `${t.max}${unit} 이하`

/** 고칠 점 최대 2개, 많이 벗어난 것부터. 이륙 방향은 고르지 않는다(참고 값) */
export function pickFeedback(metrics: Metric[], targets: PoseTargets): Feedback[] {
  const out: Feedback[] = []
  const arm = metrics.find((x) => x.id === 'armBack')?.value
  if (arm !== null && arm !== undefined && arm < ARM_ABSENT) {
    out.push({ id: 'armSwing', say: '팔을 뒤로 크게 흔들었다가 앞위로 뻗어요', why: ARM_SWING_WHY, off: 1 })
  }
  for (const x of metrics) {
    const t = targets[x.id]
    if (!t || x.value === null || x.id === 'toAngle' || (t.min === undefined && t.max === undefined)) continue
    const outside = t.min !== undefined && x.value < t.min ? t.min - x.value : t.max !== undefined && x.value > t.max ? x.value - t.max : 0
    if (outside <= 0) continue
    const width = t.min !== undefined && t.max !== undefined ? t.max - t.min : 10
    const range = rangeText(t, x.unit)
    out.push({
      id: x.id,
      say: t.tip?.trim() || `${x.label} ${x.value}${x.unit} → 목표 ${range}`,
      why: `${x.label} ${x.value}${x.unit} · 선생님 기준 ${range}`,
      off: outside / Math.max(1, width),
    })
  }
  return out.sort((a, b) => b.off - a.off).slice(0, 2)
}
