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
  armFwd: { label: '이륙 때 팔 앞으로 뻗기', unit: '°' },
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
  return {
    lowest: argBy(0, Math.max(1, takeoff), hipY, (a, b) => a > b),
    takeoff,
    apex: argBy(takeoff, end, hipY, (a, b) => a < b),
    landing: end < n ? end : null,
  }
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

export function measure(s: Series, p: Phases): Metric[] {
  const at = (i: number | null, f: (i: number) => number | null) => (i === null ? null : f(i))
  const J = (i: number, a: Joint, b: Joint, c: Joint) => jointAngle(s.j[a][i], s.j[b][i], s.j[c][i])
  const { lowest, takeoff, landing } = p

  let armBack: number | null = null
  if (lowest !== null) {
    const from = Math.max(0, lowest - Math.round(0.5 * s.fps))
    const to = takeoff ?? s.t.length - 1
    for (let i = from; i <= to; i++) {
      const v = armTrunk(s, i)
      if (v !== null && (armBack === null || v > armBack)) armBack = v
    }
  }
  const armTo = at(takeoff, (i) => armTrunk(s, i))
  const k = Math.max(1, Math.round(0.05 * s.fps))
  const n = s.t.length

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
    m('armFwd', armTo === null ? null : armTo === 180 ? 180 : -armTo, 'takeoff'),
    m('toAngle', at(takeoff, (i) => segmentAngle(s.j.hip[i], s.j.hip[Math.min(n - 1, i + k)])), 'takeoff'),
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
