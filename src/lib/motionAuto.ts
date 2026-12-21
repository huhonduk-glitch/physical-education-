/**
 * 종목 상관없이 자세 분석 (2026-12-16 교사 '메디신볼 던지기처럼 없는 종목도 올리면 알아서'):
 * - 종목 이름은 알아맞히지 않는다(영상을 바깥 AI로 보내야 해서 0-4와 부딪힘). 움직임 모양으로 '동작 유형'만 가린다
 * - guessKind: 제자리멀리뛰기 · 팔굽혀펴기 · 무릎 대고 · 스쿼트 · 던지기형 · 일반 동작
 * - throwAnalysis: 손목이 가장 빠른 순간 = 놓는 때로 어림. 공은 몸 인식 모델이 못 봐서 공 속도 · 거리는 재지 않는다
 * - generalAnalysis: 관절별 움직임 범위 · 가장 빠른 순간 · 반복 횟수 (어떤 동작에도)
 * 좌표는 poseSeries의 Series(가로세로비 반영, y 아래로 +). 점수 · 판정은 만들지 않는다.
 */
import { jointAngle, tilt } from './motion'
import type { Joint, Series } from './poseSeries'
import { findReps, findRepsIn, type RepKind } from './reps'
import { findPhases } from './sljump'
import { looksShuttle } from './agility'

/** zigzag · mball은 고를 때만 (움직임 모양으로는 왕복달리기 · 던지기와 가려지지 않음) */
export type AutoKind = 'sljump' | RepKind | 'shuttle10' | 'zigzag' | 'throw' | 'mball' | 'general'

const r1 = (x: number) => Math.round(x * 10) / 10
const r2 = (x: number) => Math.round(x * 100) / 100
const median = (a: number[]) => {
  const s = [...a].sort((p, q) => p - q)
  return s.length ? s[Math.floor(s.length / 2)] : NaN
}

/** 관절의 1초당 이동(다리 길이 배수), 앞뒤 장면 차이 */
export function speedOf(s: Series, j: Joint): number[] {
  const n = s.t.length
  return s.t.map((_, i) => {
    const a = Math.max(0, i - 1)
    const b = Math.min(n - 1, i + 1)
    const dt = s.t[b] - s.t[a]
    return dt > 0 ? Math.hypot(s.j[j][b].x - s.j[j][a].x, s.j[j][b].y - s.j[j][a].y) / dt / s.leg : 0
  })
}

export interface AngleDef { id: string; label: string; at: (s: Series, i: number) => number | null }
export const ANGLES: AngleDef[] = [
  { id: 'knee', label: '무릎', at: (s, i) => jointAngle(s.j.hip[i], s.j.knee[i], s.j.ankle[i]) },
  { id: 'hip', label: '엉덩이', at: (s, i) => jointAngle(s.j.shoulder[i], s.j.hip[i], s.j.knee[i]) },
  { id: 'elbow', label: '팔꿈치', at: (s, i) => jointAngle(s.j.shoulder[i], s.j.elbow[i], s.j.wrist[i]) },
  { id: 'shoulder', label: '어깨(몸통–팔)', at: (s, i) => jointAngle(s.j.hip[i], s.j.shoulder[i], s.j.elbow[i]) },
  {
    id: 'trunk', label: '몸통 기울기(세로에서)', at: (s, i) => {
      const t = tilt(s.j.shoulder[i], s.j.hip[i])
      return t === null ? null : r1(90 - t)
    },
  },
]

/** 무엇으로 보이는지: 아는 동작이면 그 분석으로, 손이 한 번 크게 빨라지면 던지기형, 아니면 일반 동작 */
export function guessKind(s: Series): AutoKind {
  // 달리기에도 두 발이 뜨는 때가 있어 점프보다 먼저 본다
  if (looksShuttle(s)) return 'shuttle10'
  const ph = findPhases(s)
  // 걷기도 한쪽 발이 잠깐 앞으로 날아가므로, 엉덩이가 다리 길이 10% 넘게 떠올라야 점프로 본다
  if (ph.takeoff !== null && ph.apex !== null && s.j.hip[ph.takeoff].y - s.j.hip[ph.apex].y > 0.1 * s.leg) return 'sljump'
  const trunk = median(s.t.map((_, i) => tilt(s.j.shoulder[i], s.j.hip[i]) ?? 90))
  // 팔굽혀펴기는 다리도 누움(발목 ≈ 엉덩이 높이). 데드리프트 바닥에서 오래 멈추면 몸통만 누워 팔굽혀펴기로 잘못 봄 (2026-12-21 실제 영상)
  const legsUp = median(s.t.map((_, i) => (s.j.ankle[i].y - s.j.hip[i].y) / s.leg))
  if (trunk < 40 && legsUp < 0.5) {
    const reps = findRepsIn('pushup', s)
    if (reps.length) {
      const knee = median(reps.map((r) => jointAngle(s.j.hip[r.s], s.j.knee[r.s], s.j.ankle[r.s]) ?? 180))
      return knee < 140 ? 'kneePushup' : 'pushup'
    }
  }
  const w = speedOf(s, 'wrist')
  const peak = Math.max(...w)
  const throwy = peak > 3.5 && peak > 3 * median(w)
  if (trunk >= 45) {
    const reps = findRepsIn('squat', s)
    const deep = reps.some((r) => (jointAngle(s.j.hip[r.b], s.j.knee[r.b], s.j.ankle[r.b]) ?? 180) < 140)
    // 한 번 앉았다가 손을 세게 뻗으면 던지기(메디신볼 머리 위 던지기에서 '스쿼트 1회'로 잘못 본 것, 2026-12-16)
    if (deep && (reps.length >= 2 || (reps.length === 1 && !throwy))) return 'squat'
    // 데드리프트: 어깨로 센 회차에서 엉덩이는 깊게 접고(130° 아래) 무릎은 덜 굽힘(130° 넘음)
    const dl = findRepsIn('deadlift', s)
    const at = (r: { b: number }, f: (i: number) => number | null) => f(r.b) ?? 180
    if (dl.length >= 2 && !throwy && median(dl.map((r) => at(r, (i) => jointAngle(s.j.shoulder[i], s.j.hip[i], s.j.knee[i])))) < 130 && median(dl.map((r) => at(r, (i) => jointAngle(s.j.hip[i], s.j.knee[i], s.j.ankle[i])))) > 130) return 'deadlift'
  }
  if (throwy) return 'throw'
  return 'general'
}

export const KIND_NAME: Record<AutoKind, string> = {
  sljump: '제자리멀리뛰기', shuttle10: '10m 왕복달리기', zigzag: '지그재그런', mball: '메디신볼 던지기', squat: '스쿼트', deadlift: '데드리프트', pushup: '팔굽혀펴기', kneePushup: '무릎 대고 팔굽혀펴기', throw: '던지기 · 치기', general: '일반 동작',
}

// ---------- 던지기 · 치기 ----------

export interface ThrowRep {
  /** 손목이 가장 빠른 장면 = 놓는 때(어림) */
  release: number
  /** 손 속도 (다리 길이/초, 키를 넣으면 m/s로 바꿔 보여 줌) */
  handSpeed: number
  /** 손이 나가는 방향, 수평 0° · 위 + */
  angle: number
  /** 놓는 높이: 바닥에서 손목까지 (다리 길이 배수) */
  height: number
  /** 놓기 전 1.5초 안 가장 굽힌 무릎 각도 */
  kneeBend: number | null
  /** 놓을 때 엉덩이(몸통–넓적다리) 각도 — 180에 가까울수록 몸을 폄 */
  hipAtRelease: number | null
  /** 놓기 전 1초 안 마디마다 가장 빨랐던 때 (놓는 때 기준 초, − = 앞) */
  chain: { joint: Joint; label: string; dt: number }[]
}

const CHAIN: [Joint, string][] = [['hip', '엉덩이'], ['shoulder', '어깨'], ['elbow', '팔꿈치'], ['wrist', '손목']]

/** 바닥 = 발(뒤꿈치 · 발끝 아래쪽)이 가장 낮은 자리들의 가운데값 */
export function floorY(s: Series): number {
  const f = s.t.map((_, i) => Math.max(s.j.heel[i].y, s.j.toe[i].y)).sort((a, b) => b - a)
  return median(f.slice(0, Math.max(1, Math.floor(f.length * 0.3))))
}

/** 던진 횟수만큼: 손목 속도 꼭대기 중 가장 큰 것의 60% 넘고 1초 넘게 떨어진 것 */
export function throwAnalysis(s: Series): ThrowRep[] {
  const w = speedOf(s, 'wrist')
  const n = w.length
  const top = Math.max(...w)
  const gap = Math.round(s.fps)
  const peaks: number[] = []
  const order = w.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0])
  for (const [v, i] of order) {
    if (v < 0.6 * top || v < 2) break
    if (i < 1 || i > n - 2) continue
    if (peaks.every((p) => Math.abs(p - i) > gap)) peaks.push(i)
  }
  peaks.sort((a, b) => a - b)
  const fy = floorY(s)
  const spd = Object.fromEntries(CHAIN.map(([j]) => [j, speedOf(s, j)])) as Record<Joint, number[]>
  return peaks.map((p) => {
    const a = s.j.wrist[Math.max(0, p - 1)]
    const b = s.j.wrist[Math.min(n - 1, p + 1)]
    const angle = r1((Math.atan2(a.y - b.y, Math.abs(b.x - a.x)) * 180) / Math.PI)
    const from = Math.max(0, p - Math.round(1.5 * s.fps))
    const knees = Array.from({ length: p - from + 1 }, (_, k) => jointAngle(s.j.hip[from + k], s.j.knee[from + k], s.j.ankle[from + k])).filter((x): x is number => x !== null)
    const win = Math.max(0, p - gap)
    const chain = CHAIN.map(([j, label]) => {
      let best = win
      for (let i = win; i <= Math.min(n - 1, p + 1); i++) if (spd[j][i] > spd[j][best]) best = i
      return { joint: j, label, dt: r2(s.t[best] - s.t[p]) }
    })
    return {
      release: p,
      handSpeed: r2(w[p]),
      angle,
      height: r2((fy - s.j.wrist[p].y) / s.leg),
      kneeBend: knees.length ? Math.min(...knees) : null,
      hipAtRelease: jointAngle(s.j.shoulder[p], s.j.hip[p], s.j.knee[p]),
      chain,
    }
  })
}

/**
 * 몸통에서 팔 끝 쪽(엉덩이 → 어깨 → 팔꿈치 → 손목) 순서를 뚜렷하게 거스른 곳: 바깥쪽 마디가 안쪽 마디보다 tol초 넘게 먼저 빨라진 쌍.
 * tol = 2.5장면(30fps면 0.083초) — 그보다 작은 차이는 재는 오차 안이라 '거의 같이'로 본다 (실제 영상에서 2장면 차이로 '순서 다름'이 나왔음)
 */
export function chainBreaks(c: ThrowRep['chain'], fps: number): string[] {
  const tol = 2.5 / fps // 2장면까지는 같이 (dt는 0.01초로 반올림돼 2장면이 0.07로 보일 수 있음)
  const out: string[] = []
  for (let a = 0; a < c.length; a++) for (let b = a + 1; b < c.length; b++) if (c[b].dt < c[a].dt - tol) out.push(`${c[b].label}이(가) ${c[a].label}보다 먼저`)
  return out
}

/**
 * 메디신볼 요강 파울 참고값 (판정 아님 — 영상으로 확인할 곳을 알려 줌). 근거 원문:
 * - 국민대 2026 정시 모집요강 23쪽(서서): 오버헤드만 허용, 머리 위치보다 아래에서 던지면 파울, 던질 때 발이 지면에서 완전히 떨어지면 파울
 * - 숭실대 2026 정시 모집요강 24쪽(앉아서 체스트 스로우): 등받이에서 등이 떨어지는 경우 · 몸의 반동을 사용하는 경우 파울
 */
export interface MballCheck {
  /** 놓을 때 손목이 어깨보다 위(+) · 아래(−), 다리 길이 배수 — 머리 높이는 몸 점으로 재지 않아 어깨로 어림 */
  handOverShoulder: number
  /** 놓을 때 보이는 쪽 발(뒤꿈치 · 발끝 중 낮은 쪽)이 바닥에서 뜬 높이, 다리 길이 배수 */
  footLift: number
  /** 놓기 1초 전 ~ 0.2초 뒤 몸통 기울기가 움직인 폭(°) */
  trunkMove: number | null
}

export function mballCheck(s: Series, r: ThrowRep): MballCheck {
  const p = r.release
  const fy = floorY(s)
  const tr = s.t
    .map((_, i) => i)
    .filter((i) => i >= p - Math.round(s.fps) && i <= p + Math.round(0.2 * s.fps))
    .map((i) => tilt(s.j.shoulder[i], s.j.hip[i]))
    .filter((v): v is number => v !== null)
  return {
    handOverShoulder: r2((s.j.shoulder[p].y - s.j.wrist[p].y) / s.leg),
    footLift: r2((fy - Math.max(s.j.heel[p].y, s.j.toe[p].y)) / s.leg),
    trunkMove: tr.length ? r1(Math.max(...tr) - Math.min(...tr)) : null,
  }
}

// ---------- 일반 동작 (어떤 동작에도) ----------

export interface RangeRow { id: string; label: string; min: number; max: number; range: number; atMin: number; atMax: number }
export interface PeakRow { joint: Joint; label: string; speed: number; at: number }
export interface General {
  ranges: RangeRow[]
  peaks: PeakRow[]
  /** 같은 움직임을 되풀이했으면: 무엇으로 셌는지 · 회차마다 걸린 시간(초) */
  repeat: { by: string; times: number[]; starts: number[] } | null
}

const PEAK_PARTS: [Joint, string][] = [['wrist', '손'], ['ankle', '발'], ['hip', '엉덩이(몸)']]
const REP_SIGNALS: [string, (s: Series) => number[]][] = [
  ['엉덩이 위아래', (s) => s.j.hip.map((p) => p.y)],
  ['어깨 위아래', (s) => s.j.shoulder.map((p) => p.y)],
  ['손 위아래', (s) => s.j.wrist.map((p) => p.y)],
  ['손 앞뒤', (s) => s.j.wrist.map((p) => p.x)],
  ['발 위아래', (s) => s.j.ankle.map((p) => p.y)],
  ['발 앞뒤', (s) => s.j.ankle.map((p) => p.x)],
]

export function generalAnalysis(s: Series): General {
  const ranges = ANGLES.flatMap((d) => {
    const v = s.t.map((_, i) => d.at(s, i))
    const k = v.flatMap((x, i) => (x === null ? [] : [i]))
    if (!k.length) return []
    const atMin = k.reduce((a, i) => ((v[i] as number) < (v[a] as number) ? i : a))
    const atMax = k.reduce((a, i) => ((v[i] as number) > (v[a] as number) ? i : a))
    const min = v[atMin] as number
    const max = v[atMax] as number
    return [{ id: d.id, label: d.label, min, max, range: r1(max - min), atMin, atMax }]
  })
  const peaks = PEAK_PARTS.map(([joint, label]) => {
    const v = speedOf(s, joint)
    const at = v.reduce((a, x, i) => (x > v[a] ? i : a), 0)
    return { joint, label, speed: r2(v[at]), at }
  })
  // 되풀이: 신호마다 회차를 세어 가장 많이(2번 넘게) 나온 것, 같으면 움직임이 큰 것
  let repeat: General['repeat'] = null
  let bestN = 1
  let bestR = 0
  // 쉬는 자리가 위쪽인지 아래쪽인지 모르므로 신호와 뒤집은 신호를 둘 다 센다
  for (const [by, f] of REP_SIGNALS.flatMap(([b, g]) => [[b, g], [b, (x: Series) => g(x).map((v) => -v)]] as const)) {
    const sig = f(s)
    const reps = findReps(sig, 0.15 * s.leg)
    const range = Math.max(...sig) - Math.min(...sig)
    if (reps.length > bestN || (reps.length === bestN && bestN > 1 && range > bestR)) {
      const times = reps.map((r) => r2(s.t[r.e] - s.t[r.s]))
      // 들쭉날쭉하면(가장 긴 회차가 가장 짧은 회차의 2배 넘음) 되풀이가 아니라 한 동작이 흔들린 것으로 본다
      if (Math.max(...times) > 2 * Math.min(...times)) continue
      bestN = reps.length
      bestR = range
      repeat = { by, times, starts: reps.map((r) => r.s) }
    }
  }
  return { ranges, peaks, repeat }
}

/** AI에게 물을 질문 (숫자만, 이름 · 영상 없음). 앱은 보내지 않는다 */
export function autoPrompt(name: string, kind: AutoKind, lines: string[], memo = ''): string {
  const out = [
    `체육 수업에서 학생 한 명이 '${name.trim() || KIND_NAME[kind]}' 동작을 했어요. 옆에서 찍은 영상을 자세 분석 앱(관절 33곳 인식)으로 잰 값이에요(영상 2차원 어림값, 공은 재지 못함).`,
    `앱이 본 동작 유형: ${KIND_NAME[kind]}`,
    '',
    ...lines.map((l) => `- ${l}`),
  ]
  if (memo.trim()) out.push('', `선생님 메모: ${memo.trim()}`)
  out.push('', '이 동작을 잘하려면 무엇을 봐야 하는지와, 이 값에서 가장 먼저 고칠 것 1가지 · 수업에서 바로 할 연습 2가지 · 학생에게 할 짧은 한마디를 알려 주세요.', '측정값만으로 단정하지 말아 주세요.')
  return out.join('\n')
}
