/**
 * 반복 운동 자세 분석 (2026-12-16): 스쿼트 · 팔굽혀펴기를 회차로 나누고 회차마다 잰다.
 * 구성 참고: AI PT(moodmode.ai 공개 웹앱)와 교사가 보낸 인스타 릴스 — 회차 칩 · 회차마다 내리기 · 올리기 시간 · 체크 · 한 줄 코칭.
 * 그쪽의 합격선(예: 무릎 앞 10cm)과 100점 점수는 근거가 적혀 있지 않아 가져오지 않는다(6-35 결정과 같음).
 * 고칠 점은 ① 선생님 기준 ② 같은 학생의 앞 회차와 뒤 회차 비교(지침 신호)로만 고른다.
 * 좌표는 poseSeries의 Series(가로세로비 반영, y 아래로 +). 각도 정의는 motion.ts 그대로.
 */
import { jointAngle, tilt } from './motion'
import type { Series } from './poseSeries'

const median = (a: number[]) => {
  const s = [...a].sort((p, q) => p - q)
  return s.length ? s[Math.floor(s.length / 2)] : NaN
}

export type RepKind = 'squat' | 'deadlift' | 'pushup' | 'kneePushup'
export type RepMetricId = 'depth' | 'knee' | 'thigh' | 'trunk' | 'body' | 'down' | 'up' | 'lockout'
/** 시작 · 가장 깊은 장면 · 끝 (Series 장면 번호) */
export interface Rep { s: number; b: number; e: number }
export type RepValues = Record<RepMetricId, number | null>
export type RepTargets = Partial<Record<string, { min?: number; max?: number; tip?: string }>>

interface MetricDef { label: string; unit: '°' | '초'; up: string; down: string }
const TIME = (label: string): MetricDef => ({ label, unit: '초', up: '느려졌어요', down: '빨라졌어요' })

export const REP_KINDS: Record<RepKind, { label: string; joint: 'knee' | 'hip' | 'elbow'; metrics: Partial<Record<RepMetricId, MetricDef>>; shoot: string[] }> = {
  squat: {
    label: '스쿼트',
    joint: 'knee',
    metrics: {
      depth: { label: '가장 깊을 때 무릎 각도', unit: '°', up: '얕아졌어요', down: '깊어졌어요' },
      thigh: { label: '가장 깊을 때 허벅지(수평 0°, 엉덩이가 위면 +)', unit: '°', up: '덜 앉았어요', down: '더 앉았어요' },
      trunk: { label: '몸통 숙임(세로에서)', unit: '°', up: '더 숙였어요', down: '덜 숙였어요' },
      down: TIME('내려가는 시간'),
      up: TIME('올라오는 시간'),
      lockout: { label: '일어섰을 때 무릎 펴기', unit: '°', up: '더 폈어요', down: '덜 폈어요' },
    },
    shoot: ['몸 옆에서, 폰을 허리 높이에 세워 고정', '머리부터 발끝까지 화면에 다 들어오게', '한 세트 3~10회, 회차 사이에 끝까지 일어서기'],
  },
  // 데드리프트 (2026-12-21 교사 '체대입시 보강훈련: 스쿼트, 데드리프트'): 엉덩이를 접는 운동이라 기준 관절 = 엉덩이(어깨–엉덩이–무릎)
  deadlift: {
    label: '데드리프트',
    joint: 'hip',
    metrics: {
      depth: { label: '가장 숙였을 때 엉덩이 각도', unit: '°', up: '덜 숙였어요', down: '더 숙였어요' },
      knee: { label: '그때 무릎 각도', unit: '°', up: '무릎을 덜 굽혔어요', down: '무릎을 더 굽혔어요' },
      trunk: { label: '몸통 숙임(세로에서)', unit: '°', up: '더 숙였어요', down: '덜 숙였어요' },
      down: TIME('내려가는 시간'),
      up: TIME('올라오는 시간'),
      lockout: { label: '일어섰을 때 엉덩이 펴기', unit: '°', up: '더 폈어요', down: '덜 폈어요' },
    },
    shoot: ['몸 옆에서, 폰을 허리 높이에 세워 고정', '머리부터 발끝 · 바벨(케틀벨)까지 화면에 다 들어오게', '한 세트 3~8회, 회차마다 끝까지 일어서기', '등이 둥글게 굽는지는 몸 점으로 잴 수 없어요 — 영상으로 꼭 보세요'],
  },
  pushup: {
    label: '팔굽혀펴기',
    joint: 'elbow',
    metrics: {
      depth: { label: '가장 내려갔을 때 팔꿈치 각도', unit: '°', up: '얕아졌어요', down: '깊어졌어요' },
      body: { label: '몸 꺾임(어깨–엉덩이–발목, + 처짐 · − 엉덩이 듦)', unit: '°', up: '더 처졌어요', down: '엉덩이가 더 들렸어요' },
      down: TIME('내려가는 시간'),
      up: TIME('올라오는 시간'),
      lockout: { label: '올라왔을 때 팔꿈치 펴기', unit: '°', up: '더 폈어요', down: '덜 폈어요' },
    },
    shoot: ['몸 옆에서, 폰을 바닥 가까이 세워 고정 (가로 화면이 좋아요)', '머리부터 발끝까지 화면에 다 들어오게', '한 세트 3~10회'],
  },
  kneePushup: {
    label: '무릎 대고 팔굽혀펴기',
    joint: 'elbow',
    metrics: {
      depth: { label: '가장 내려갔을 때 팔꿈치 각도', unit: '°', up: '얕아졌어요', down: '깊어졌어요' },
      body: { label: '몸 꺾임(어깨–엉덩이–무릎, + 처짐 · − 엉덩이 듦)', unit: '°', up: '더 처졌어요', down: '엉덩이가 더 들렸어요' },
      down: TIME('내려가는 시간'),
      up: TIME('올라오는 시간'),
      lockout: { label: '올라왔을 때 팔꿈치 펴기', unit: '°', up: '더 폈어요', down: '덜 폈어요' },
    },
    shoot: ['몸 옆에서, 폰을 바닥 가까이 세워 고정 (가로 화면이 좋아요)', '머리부터 무릎 · 발끝까지 화면에 다 들어오게', '한 세트 3~10회'],
  },
}

export const metricIds = (k: RepKind) => Object.keys(REP_KINDS[k].metrics) as RepMetricId[]
export const targetKey = (k: RepKind, id: RepMetricId) => `${k}.${id}`

/** 회차를 셀 신호: 클수록 깊다 (y 아래로 +) — 스쿼트는 엉덩이, 데드리프트(엉덩이는 조금만 내려감) · 팔굽혀펴기는 어깨 */
export const repSignal = (k: RepKind, s: Series) => (k === 'squat' ? s.j.hip : s.j.shoulder).map((p) => p.y)
/** 한 회차로 볼 최소 움직임 (다리 길이 대비) */
const MIN_RANGE: Record<RepKind, number> = { squat: 0.15, deadlift: 0.2, pushup: 0.08, kneePushup: 0.06 }

/**
 * 히스테리시스로 회차 나누기: 아래 10% · 위 5%를 뺀 움직임 폭의 55%를 넘으면 들어가고 30% 아래로 오면 끝.
 * 시작 · 끝은 그 앞뒤로 신호가 바닥(12%) 근처까지 내려가는 곳. 영상이 회차 중간에 시작하거나 끝나면 그 회차는 뺀다.
 */
export function findReps(sig: number[], minRange: number): Rep[] {
  if (sig.length < 5) return []
  const sorted = [...sig].sort((a, b) => a - b)
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]
  const lo = q(0.1)
  const r = q(0.95) - lo
  if (r < minRange) return []
  const enter = lo + 0.55 * r
  const exit = lo + 0.3 * r
  const base = lo + 0.12 * r
  const reps: Rep[] = []
  let s = -1
  let b = 0
  for (let i = 0; i < sig.length; i++) {
    if (s < 0 && sig[i] > enter) {
      s = i
      while (s > 0 && sig[s - 1] < sig[s] && sig[s - 1] > base) s--
      b = i
    }
    if (s < 0) continue
    if (sig[i] > sig[b]) b = i
    if (sig[i] < exit) {
      let e = i
      while (e < sig.length - 1 && sig[e + 1] < sig[e] && sig[e + 1] > base) e++
      if (b - s >= 2 && !(s === 0 && sig[0] > base)) reps.push({ s, b, e })
      s = -1
    }
  }
  return reps
}

export const findRepsIn = (k: RepKind, s: Series) => findReps(repSignal(k, s), MIN_RANGE[k] * s.leg)

const r1 = (x: number) => Math.round(x * 10) / 10
const r2 = (x: number) => Math.round(x * 100) / 100
const idx = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k)

/** 그 장면의 기준 관절 각도 (스쿼트 = 무릎, 데드리프트 = 엉덩이, 팔굽혀펴기 = 팔꿈치) */
export function jointAt(k: RepKind, s: Series, i: number): number | null {
  const j = s.j
  const by = REP_KINDS[k].joint
  if (by === 'knee') return jointAngle(j.hip[i], j.knee[i], j.ankle[i])
  if (by === 'hip') return jointAngle(j.shoulder[i], j.hip[i], j.knee[i])
  return jointAngle(j.shoulder[i], j.elbow[i], j.wrist[i])
}

/** 몸 꺾임: 180 − 어깨–엉덩이–(발목|무릎) 각. 엉덩이가 어깨–끝 선보다 아래(처짐)면 +, 위(듦)면 − */
export function bodyBend(s: Series, i: number, end: 'ankle' | 'knee'): number | null {
  const a = s.j.shoulder[i]
  const h = s.j.hip[i]
  const c = s.j[end][i]
  const ang = jointAngle(a, h, c)
  if (ang === null || a.x === c.x) return null
  const lineY = a.y + ((c.y - a.y) * (h.x - a.x)) / (c.x - a.x)
  return r1((h.y >= lineY ? 1 : -1) * (180 - ang))
}

export function measureRep(k: RepKind, s: Series, rep: Rep): RepValues {
  const span = idx(rep.s, rep.e)
  // 장면마다 값 대신 앞뒤 0.2초 가운데값: 인식이 잠깐(0.2초쯤) 튀면 가장 깊은 값이 그 장면이 됨 (실제 데드리프트 영상에서 엉덩이 0.8° · 17.8°, 바닥은 60° 남짓, 2026-12-21)
  const w = Math.max(1, Math.round(0.2 * s.fps))
  const vals = (f: (i: number) => number | null) => {
    const raw = span.map(f)
    return raw
      .map((_, k) => median(raw.slice(Math.max(0, k - w), k + w + 1).filter((v): v is number => v !== null)))
      .filter((v) => !Number.isNaN(v))
  }
  const joint = vals((i) => jointAt(k, s, i))
  const near = Math.max(1, Math.round(0.2 * s.fps))
  const lock = idx(Math.max(0, rep.e - near), Math.min(s.t.length - 1, rep.e + near)).map((i) => jointAt(k, s, i)).filter((v): v is number => v !== null)
  const out: RepValues = {
    depth: joint.length ? Math.min(...joint) : null,
    knee: null,
    thigh: null,
    trunk: null,
    body: null,
    down: r2(s.t[rep.b] - s.t[rep.s]),
    up: r2(s.t[rep.e] - s.t[rep.b]),
    lockout: lock.length ? Math.max(...lock) : null,
  }
  if (k === 'squat' || k === 'deadlift') {
    const h = s.j.hip[rep.b]
    const n = s.j.knee[rep.b]
    if (k === 'squat') out.thigh = r1((Math.atan2(n.y - h.y, Math.abs(n.x - h.x) || 1e-9) * 180) / Math.PI)
    else out.knee = jointAngle(h, n, s.j.ankle[rep.b])
    const tr = vals((i) => {
      const t = tilt(s.j.shoulder[i], s.j.hip[i])
      return t === null ? null : 90 - t
    })
    out.trunk = tr.length ? r1(Math.max(...tr)) : null
  } else {
    const b = vals((i) => bodyBend(s, i, k === 'pushup' ? 'ankle' : 'knee'))
    out.body = b.length ? b.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m)) : null
  }
  return out
}

export const valueOf = (v: number | null, unit: string) => (v === null ? '—' : `${v}${unit}`)

export interface RepNote { id: RepMetricId; say: string; why: string; reps: number[] }

/** 앞 회차 · 뒤 회차 차이가 이만큼 넘어야 '바뀌었다'고 본다 (영상 각도 흔들림 약 5°보다 크게) */
const TREND = { '°': 10, 초: 0.3 } as const

/**
 * 고칠 점 (최대 2개): ① 선생님 기준이 있으면 벗어난 회차가 많은 항목 ② 없으면 앞 1/3 회차와 뒤 1/3 회차 평균이
 * 많이 바뀐 항목(지친 신호일 수 있음, 4회 이상일 때). 기준이 없고 바뀐 것도 없으면 빈 목록.
 */
export function repFeedback(k: RepKind, rows: RepValues[], targets: RepTargets): RepNote[] {
  const defs = REP_KINDS[k].metrics
  const ids = metricIds(k)
  const out: (RepNote & { w: number })[] = []
  for (const id of ids) {
    const t = targets[targetKey(k, id)]
    if (!t || (t.min === undefined && t.max === undefined)) continue
    const off = rows.flatMap((r, n) => {
      const v = r[id]
      return v !== null && ((t.min !== undefined && v < t.min) || (t.max !== undefined && v > t.max)) ? [n + 1] : []
    })
    if (!off.length) continue
    const d = defs[id]!
    out.push({
      id,
      reps: off,
      w: off.length,
      say: t.tip || `${d.label}: ${rows.length}회 중 ${off.length}회가 기준(${t.min ?? ''}~${t.max ?? ''}${d.unit})을 벗어났어요`,
      why: '선생님 기준',
    })
  }
  if (out.length) return out.sort((a, b) => b.w - a.w).slice(0, 2).map(({ w: _w, ...n }) => n)
  if (rows.length < 4) return []
  const third = Math.max(1, Math.floor(rows.length / 3))
  const avg = (rs: RepValues[], id: RepMetricId) => {
    const v = rs.map((r) => r[id]).filter((x): x is number => x !== null)
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
  }
  for (const id of ids) {
    const d = defs[id]!
    // 몸 꺾임은 크기(절댓값)로 비교하면 처짐 · 듦이 섞여 줄어든 것처럼 보이므로 부호 그대로
    const a = avg(rows.slice(0, third), id)
    const b = avg(rows.slice(-third), id)
    if (a === null || b === null) continue
    const diff = b - a
    if (Math.abs(diff) < TREND[d.unit]) continue
    const f = d.unit === '초' ? r2 : r1
    out.push({
      id,
      reps: [],
      w: Math.abs(diff) / TREND[d.unit],
      say: `${d.label}: 뒤 회차로 갈수록 ${diff > 0 ? d.up : d.down} (앞 ${f(a)}${d.unit} → 뒤 ${f(b)}${d.unit})`,
      why: '같은 학생의 앞 · 뒤 회차 비교 — 지친 신호일 수 있어요',
    })
  }
  return out.sort((a, b) => b.w - a.w).slice(0, 2).map(({ w: _w, ...n }) => n)
}

/** AI에게 물을 질문 (숫자만 — 학생 이름 · 영상 없음). 앱은 보내지 않고 선생님이 복사해 붙여 넣는다 */
export function repPrompt(k: RepKind, rows: RepValues[], memo = ''): string {
  const defs = REP_KINDS[k].metrics
  const lines = [
    `체육 수업에서 학생 한 명이 ${REP_KINDS[k].label} ${rows.length}회를 했어요. 옆에서 찍은 영상을 자세 분석 앱으로 잰 회차별 값이에요(영상으로 잰 어림값).`,
    '',
    ...metricIds(k).map((id) => `- ${defs[id]!.label}: ${rows.map((r, n) => `${n + 1}회 ${valueOf(r[id], defs[id]!.unit)}`).join(' / ')}`),
  ]
  if (memo.trim()) lines.push('', `선생님 메모: ${memo.trim()}`)
  lines.push('', '이 값을 보고 알려 주세요.', '1. 가장 먼저 고칠 것 1가지와 이유', '2. 체육 수업에서 바로 할 수 있는 연습 2가지', '3. 학생에게 해 줄 짧은 한마디', '측정값만으로 단정하지 말고, 통증이 있으면 무리하지 않게 해 주세요.')
  return lines.join('\n')
}
