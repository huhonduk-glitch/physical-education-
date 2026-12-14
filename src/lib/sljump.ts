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

const MOVING = 1.2 // 발이 1초에 다리 길이 1.2배 넘게 앞뒤로 움직이면 떠 있음 (비행 중 발은 약 4배, 서 있는 발은 0 가까이)
const argBy = (from: number, to: number, f: (i: number) => number, better: (a: number, b: number) => boolean) => {
  let best = from
  for (let i = from + 1; i < to; i++) if (better(f(i), f(best))) best = i
  return best
}

export function findPhases(s: Series): Phases {
  const n = s.t.length
  // 떠 있음 = 발이 앞으로 움직이는 중. 바닥에 닿은 발은 앞뒤로 안 움직인다.
  // 높이로 보면 실제 체육관 영상에서 착지 자리가 원근 때문에 화면에서 더 높아 착지를 못 찾았다(2026-12-14) → 가로 속도로 본다
  // 밀 때는 뒤꿈치가 들려도 발끝이 바닥에 붙어 있고, 착지 때는 뒤꿈치가 먼저 닿는다 → 둘 다 움직일 때만 떠 있음
  const speed = (pt: Series['j'][Joint], i: number) => {
    const a = Math.max(0, i - 1)
    const b = Math.min(n - 1, i + 1)
    return Math.abs(pt[b].x - pt[a].x) / (s.t[b] - s.t[a]) / s.leg
  }
  const air = Array.from({ length: n }, (_, i) => Math.min(speed(s.j.heel, i), speed(s.j.toe, i)) > MOVING)

  // 뜬 구간 후보: 0.15~1.0초 (제자리멀리뛰기 체공은 이 안). 영상 끝에서 끊긴 구간은 짧아도 후보
  // 그중 엉덩이가 앞으로 가장 많이 간 구간 = 멀리뛰기 (걸음 · 제자리 깡충은 앞으로 조금만 감)
  const runs: [number, number][] = []
  for (let i = 0; i < n; ) {
    if (!air[i]) { i++; continue }
    let k = i
    while (k < n && air[k]) k++
    const sec = s.t[k - 1] - s.t[i]
    if (sec <= 1 && (sec >= 0.15 || (k === n && k - i >= 2))) runs.push([i, k])
    i = k
  }
  const hipY = (i: number) => s.j.hip[i].y
  const gain = ([i, k]: [number, number]) => s.j.hip[k - 1].x - s.j.hip[i].x
  const best = runs.filter((r) => gain(r) > 0.2 * s.leg).reduce<[number, number] | null>((a, r) => (!a || gain(r) > gain(a) ? r : a), null)
  if (!best) return { lowest: argBy(0, n, hipY, (a, b) => a > b), takeoff: null, apex: null, landing: null }
  // 걸러 낸 값은 빠른 순간이 2~3장면 번져서(실제 영상: 이륙이 3장면 일찍 잡힘) 그 근처에서 발이 바닥(가장 낮은 자리)에 붙어 있는 마지막 · 처음 장면으로 다시 맞춘다
  const foot = (i: number) => Math.max(s.j.heel[i].y, s.j.toe[i].y) // 아래쪽 발 (y 아래로 +)
  const near = Math.round(0.2 * s.fps)
  const onFloor = (from: number, to: number) => {
    const idx = Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k)
    const m = Math.max(...idx.map(foot))
    return idx.filter((i) => foot(i) >= m - 0.02 * s.leg)
  }
  const [rawTo, end] = best
  const takeoff = Math.min(end - 1, (onFloor(Math.max(0, rawTo - near), Math.min(end, rawTo + 2)).pop() ?? rawTo - 1) + 1)
  const apex = argBy(takeoff, end, hipY, (a, b) => a < b)
  const landing: number | null = end < n ? Math.max(apex + 1, onFloor(Math.max(apex + 1, end - 2), Math.min(n, end + near))[0] ?? end) : null
  // 최저점 = 이륙 전 1.5초 안 엉덩이가 가장 낮은 때 (앞쪽 팔 흔들기 · 다른 움직임은 빼고)
  const from = Math.max(0, takeoff - Math.round(1.5 * s.fps))
  return { lowest: argBy(from, Math.max(from + 1, takeoff), hipY, (a, b) => a > b), takeoff, apex, landing }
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

/** 비행 중 엉덩이 궤적에 x = a + b·t, y = c + d·t + e·t² 를 맞춘 이륙 순간 속도 (화면 단위/초, 앞 +, 위 +). 이륙 직후 몸이 펴지는 흔들림에 덜 휘둘린다 */
export function flightFit(s: Series, from: number, to: number): { vx: number; vy: number } | null {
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
  return { vx, vy: -d }
}

function flightAngle(s: Series, from: number, to: number): number | null {
  const v = flightFit(s, from, to)
  return v && r1((Math.atan2(v.vy, v.vx) * 180) / Math.PI)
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

/* ───────── 실제 단위 · 단계 · 지금 값 (2026-12-14, 참고 릴처럼 풍부하게) ───────── */

/**
 * 키(cm)로 화면 크기를 cm로 바꾼다: 넓적다리 + 종아리 = 키의 0.491 (0.245 + 0.246) — Winter, Biomechanics and Motor Control
 * of Human Movement 4판 그림 4.1(Drillis & Contini 1966 인체 분절 길이 비율). 분절은 굽혀도 길이가 같아 장면마다의 가운데값을 쓴다.
 * 옆에서 찍어 다리가 화면과 나란할 때만 맞는 어림값이다. (2026-12-14: 공개 원문 쪽을 열지 못해 비율은 원문 대조 필요 — 실제 영상으로 기록과 대조함)
 */
export const LEG_OF_HEIGHT = 0.491
export function cmPerUnit(s: Series, heightCm: number): number | null {
  if (!(heightCm >= 100 && heightCm <= 230)) return null
  const med = (a: Joint, b: Joint) => {
    const d = s.j[a].map((p, i) => Math.hypot(p.x - s.j[b][i].x, p.y - s.j[b][i].y)).sort((x, y) => x - y)
    return d[Math.floor(d.length / 2)]
  }
  const leg = med('hip', 'knee') + med('knee', 'ankle')
  return leg > 0 ? (heightCm * LEG_OF_HEIGHT) / leg : null
}

/** 선 자세 엉덩이 높이 = 앞 30% 장면 가운데값 (y 아래로 +) */
const standHipY = (s: Series) => {
  const k = Math.max(1, Math.floor(s.t.length * 0.3))
  const a = s.j.hip.slice(0, k).map((p) => p.y).sort((x, y) => x - y)
  return a[Math.floor(a.length / 2)]
}

export const STAGES = ['준비', '웅크리기', '밀기', '비행', '착지'] as const
export type StageId = 0 | 1 | 2 | 3 | 4

/** 단계가 시작하는 장면: 웅크리기 = 최저점 앞에서 엉덩이가 마지막으로 선 높이에 있던 때 */
export function stageStarts(s: Series, p: Phases): (number | null)[] {
  let crouch: number | null = null
  if (p.lowest !== null) {
    const stand = standHipY(s)
    crouch = 0
    for (let i = p.lowest; i >= 0; i--) if (s.j.hip[i].y <= stand + 0.05 * s.leg) { crouch = i; break }
  }
  return [0, crouch, p.lowest === null ? null : p.lowest + 1, p.takeoff, p.landing]
}
export function stageAt(starts: (number | null)[], i: number): StageId {
  let st: StageId = 0
  starts.forEach((v, k) => { if (v !== null && i >= v) st = k as StageId })
  return st
}

/** 엉덩이 속도 (화면 단위/초, 앞 +, 위 +) — 이미 거른 값에서 앞뒤 장면 차이 */
export function hipVel(s: Series, i: number): { vx: number; vy: number } {
  const a = Math.max(0, i - 1)
  const b = Math.min(s.t.length - 1, i + 1)
  const dt = s.t[b] - s.t[a] || 1 / s.fps
  return { vx: (s.j.hip[b].x - s.j.hip[a].x) / dt, vy: -(s.j.hip[b].y - s.j.hip[a].y) / dt }
}

/** 재생과 같이 움직이는 값 (참고 릴의 Live 칸). 번호는 영상 위 배지와 같다 */
export function liveAt(s: Series, i: number, cm: number | null) {
  const J = (a: Joint, b: Joint, c: Joint) => jointAngle(s.j[a][i], s.j[b][i], s.j[c][i])
  const lean = tilt(s.j.hip[i], s.j.shoulder[i])
  const v = hipVel(s, i)
  const stand = standHipY(s)
  return {
    knee: J('hip', 'knee', 'ankle'),
    hip: J('shoulder', 'hip', 'knee'),
    trunk: lean === null ? null : r1(90 - lean),
    arm: armTrunk(s, i),
    /** 엉덩이 속도 m/s (키를 넣었을 때만) · 오르는 중이면 up */
    speed: cm === null ? null : r2((Math.hypot(v.vx, v.vy) * cm) / 100),
    up: v.vy > 0,
    /** 선 자세보다 엉덩이가 얼마나 높은지 cm (아래면 −) */
    rise: cm === null ? null : Math.round((stand - s.j.hip[i].y) * cm),
  }
}

export interface JumpNumbers {
  /** 어림 기록: 이륙 때 발끝 → 착지한 발뒤꿈치 (cm) */
  distance: number | null
  takeoffSpeed: number | null // m/s
  takeoffVx: number | null
  takeoffVy: number | null
  crouchDepth: number | null // cm, 선 자세에서 엉덩이가 내려간 깊이
  peakRise: number | null // cm, 비행 중 엉덩이가 선 자세보다 가장 높이 오른 만큼
  crouchTime: number | null // 초
  pushTime: number | null // 초, 최저점 → 이륙
  /** 그리기용 자리 (Series 좌표): 구름선 x · 착지 발뒤꿈치 x · 바닥 y */
  lineX: number | null
  landX: number | null
  floorY: number
}

/** 키를 넣었을 때 cm · m/s로 바꾼 숫자들. 시간은 키가 없어도 나온다 */
export function jumpNumbers(s: Series, p: Phases, cm: number | null): JumpNumbers {
  const n = s.t.length
  const st = stageStarts(s, p)
  const stand = standHipY(s)
  const { lowest, takeoff, landing } = p
  const time = (a: number | null, b: number | null) => (a !== null && b !== null && b > a ? r2(s.t[b] - s.t[a]) : null)
  const fit = takeoff !== null ? flightFit(s, takeoff, landing ?? n - 1) : null
  let distance: number | null = null
  let lineX: number | null = null
  let landX: number | null = null
  if (takeoff !== null && lowest !== null) {
    // 구름선 = 밀기 동안 발끝 가운데값(발끝은 이륙 전까지 바닥에 붙어 있음), 착지 자리 = 착지 뒤 0.3초 발뒤꿈치 가운데값
    // (거른 값이라 착지 순간 장면은 아직 움직이는 중으로 나옴 → 가장 작은 값을 쓰면 짧게 나왔음)
    const mid = (a: number[]) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)]
    lineX = mid(s.j.toe.slice(lowest, takeoff + 1).map((q) => q.x))
    if (landing !== null && landing > takeoff) {
      landX = mid(s.j.heel.slice(landing, Math.min(n, landing + Math.round(0.3 * s.fps) + 1)).map((q) => q.x))
      if (cm !== null) distance = Math.round((landX - lineX) * cm)
    }
  }
  const feet = s.j.heel.slice(0, Math.max(1, Math.floor(n * 0.3))).map((q, i) => Math.max(q.y, s.j.toe[i].y)).sort((a, b) => a - b)
  const hipMin = takeoff !== null ? Math.min(...s.j.hip.slice(takeoff, (landing ?? n - 1) + 1).map((q) => q.y)) : null
  const ms = (u: number | null | undefined) => (cm === null || u === null || u === undefined ? null : r2((u * cm) / 100))
  return {
    distance,
    takeoffSpeed: fit ? ms(Math.hypot(fit.vx, fit.vy)) : null,
    takeoffVx: fit ? ms(fit.vx) : null,
    takeoffVy: fit ? ms(fit.vy) : null,
    crouchDepth: cm !== null && lowest !== null ? Math.round((s.j.hip[lowest].y - stand) * cm) : null,
    peakRise: cm !== null && hipMin !== null ? Math.round((stand - hipMin) * cm) : null,
    crouchTime: time(st[1], lowest),
    pushTime: time(lowest, takeoff),
    lineX,
    landX,
    floorY: feet[Math.floor(feet.length / 2)],
  }
}

export type CheckState = 'ok' | 'off' | 'none'
/** 체크 목록 색: 선생님 기준(또는 팔 흔들기 근거)이 있을 때만 맞음 · 벗어남, 없으면 값만 */
export function checkState(m: Metric, targets: PoseTargets): CheckState {
  if (m.value === null) return 'none'
  if (m.id === 'armBack' && !targets.armBack) return m.value < ARM_ABSENT ? 'off' : 'ok'
  const t = targets[m.id]
  if (!t || m.id === 'toAngle' || (t.min === undefined && t.max === undefined)) return 'none'
  return (t.min !== undefined && m.value < t.min) || (t.max !== undefined && m.value > t.max) ? 'off' : 'ok'
}
