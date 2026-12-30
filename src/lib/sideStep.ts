/**
 * 사이드스텝 횟수 (2026-12-27 지시서 2단계): 선 3개를 정면에서 찍은 영상에서 발이 선을 넘은 때를 센다.
 * - 규칙(경북대 2027 수시 요강 방식): 중앙 → 옆 선을 넘으면 1회, 다시 중앙선을 넘으면 1회. 밟기만 하면 세지 않는다
 * - 두 발은 왼발 · 오른발이 아니라 화면 왼쪽 발 · 오른쪽 발로 나눈다 (인식기가 두 발을 자주 바꿔 부른다)
 * - 넘었는지 애매한 것(close)은 따로 표시해 교사가 장면을 보고 정한다
 */
import { buildSeries, butterworth, fillGaps, LM, type LmPt, type PoseFrame } from './poseSeries'
import { lineSlant, lineX, type FloorLine } from './runTimer'

/** 화면에서 본 왼쪽 · 가운데 · 오른쪽 선 */
export interface SideLines { left: FloorLine; center: FloorLine; right: FloorLine }
export interface Step {
  /** 선을 넘은 때(영상 초). 못 넘었으면 가장 가까이 간 때 */
  t: number
  line: keyof SideLines
  /** 앱이 1회로 셌는지 */
  counted: boolean
  /** 장면을 보고 확인할 것 */
  close: boolean
}
export interface SideSteps {
  /** 시작한 때(영상 초) */
  start: number | null
  /** 제한 시간 안의 것만 */
  steps: Step[]
  lost: number
  problem: string | null
}

/** 발 점은 발 가운데에 찍힌다 → 발 너비 반 + 선 너비 반쯤 더 가야 발 전체가 넘은 것 (m) */
export const OVER = 0.07
/** 넘은 기준에서 이만큼 안이면 애매한 것 (m). shortcut: 실제 촬영 전이라 어림값, 촬영 비교표가 나오면 맞춘다 */
export const CLOSE = 0.1
const MAX_GAP = 0.2 // 초. 한 번 넘는 데 0.4초쯤이라 이보다 오래 놓치면 하나를 빠뜨릴 수 있다
/** 옆 선의 누운 정도 = 선 간격 ÷ 폰 높이. 발 높이 오차가 이만큼 곱해진다 */
export const SIDE_SLANT_WARN = 1.5
export const SIDE_SLANT_MAX = 2.5

export const sideSlant = (l: SideLines, aspect: number) => Math.max(lineSlant(l.left, aspect), lineSlant(l.right, aspect))

export function sideSteps(frames: PoseFrame[], aspect: number, lines: SideLines, opt: { gapM: number; limit: number; startAt?: number }): SideSteps {
  const { gapM, limit, startAt } = opt
  const t = frames.map((f) => f.t)
  const feet = frames.map((f) => {
    const p = f.pts
    const ids = [LM.lHeel, LM.lToe, LM.rHeel, LM.rToe]
    if (!p || ids.some((i) => p[i].v < 0.5)) return null
    const l = { heel: p[LM.lHeel], toe: p[LM.lToe] }
    const r = { heel: p[LM.rHeel], toe: p[LM.rToe] }
    return l.heel.x + l.toe.x <= r.heel.x + r.toe.x ? { lo: l, hi: r } : { lo: r, hi: l }
  })
  let start = startAt ?? null
  const out = (problem: string | null, all: Step[] = []): SideSteps => {
    const [a, b] = [start ?? -Infinity, start === null ? Infinity : start + limit]
    const part = feet.filter((_, i) => t[i] >= a && t[i] <= b)
    return { start, steps: all.filter((s) => s.t > a && s.t <= b), lost: part.length ? part.filter((v) => !v).length / part.length : 1, problem }
  }

  const series = buildSeries(frames, aspect)
  if (!series || feet.filter(Boolean).length < 10) return out('두 발을 충분히 찾지 못했어요. 머리부터 발끝까지 보이게, 밝은 곳에서 다시 찍어 주세요.')
  const fps = series.fps

  // 뜬 발은 화면에서 더 먼 바닥처럼 보인다 → 앞뒤 0.25초 안에서 가장 낮게 내려온 높이를 바닥으로.
  // 몸이 조금만 비스듬해도 두 발의 앞뒤 자리가 다르므로 발마다 따로 (2026-12-30 시험 영상에서 한쪽 옆 선을 모두 빠뜨림)
  const w = Math.round(0.25 * fps)
  const floor = (side: 'lo' | 'hi', k: 'heel' | 'toe') => {
    const y = butterworth(fillGaps(feet.map((f) => f && f[side][k].y)), fps)
    return y.map((_, i) => Math.max(...y.slice(Math.max(0, i - w), i + w + 1)))
  }
  const ground = { lo: { heel: floor('lo', 'heel'), toe: floor('lo', 'toe') }, hi: { heel: floor('hi', 'heel'), toe: floor('hi', 'toe') } }
  const mid = [...ground.lo.toe].sort((a, b) => a - b)[Math.floor(t.length / 2)]
  const [l0, c0, r0] = [lineX(lines.left, mid), lineX(lines.center, mid), lineX(lines.right, mid)]
  const half = l0 === null || r0 === null ? 0 : (r0 - l0) / 2
  if (c0 === null || half < 0.05 || Math.abs((c0 - l0!) / half - 1) > 0.2) return out('선 3개를 다시 맞춰 주세요. 가운데 선이 두 옆 선의 한가운데에 와야 해요.')
  if (sideSlant(lines, aspect) > SIDE_SLANT_MAX) return out('폰이 너무 낮아요. 이대로는 선을 넘었는지 알기 어려워 세지 않아요. 폰을 1m 넘는 높이로 올려 다시 찍어 주세요.')

  /** 선에서 떨어진 거리(m, 화면 오른쪽이 +). 뒤꿈치와 발끝 중 덜 간 쪽을 쓰려고 둘 다 */
  const from = (side: 'lo' | 'hi', line: keyof SideLines) => {
    const [heel, toe] = (['heel', 'toe'] as const).map((k) => {
      const x = butterworth(fillGaps(feet.map((f) => (f ? (f[side][k] as LmPt).x : null))), fps)
      return x.map((v, i) => {
        const g = ground[side][k][i]
        return ((v - lineX(lines[line], g)!) * 2 * gapM) / (lineX(lines.right, g)! - lineX(lines.left, g)!)
      })
    })
    return { min: heel.map((v, i) => Math.min(v, toe[i])), max: heel.map((v, i) => Math.max(v, toe[i])) }
  }
  const loC = from('lo', 'center')
  const hiC = from('hi', 'center')
  const past = { right: from('hi', 'right').min, left: from('lo', 'left').max.map((v) => -v) }

  const steps: Step[] = []
  /** a~b 사이에 옆 선까지 갔으면 하나로 (중앙으로 돌아오기 전 여러 번 넘어도 1회) */
  const reach = (a: number, b: number) => {
    const found = (['left', 'right'] as const).flatMap((line): Step[] => {
      let top = a
      for (let i = a; i <= b; i++) if (past[line][i] > past[line][top]) top = i
      const far = past[line][top]
      if (far < OVER - CLOSE) return []
      const counted = far >= OVER
      const at = counted ? past[line].findIndex((v, i) => i >= a && v >= OVER) : top
      return [{ t: t[at], line, counted, close: far < OVER + CLOSE }]
    })
    steps.push(...found.sort((p, q) => p.t - q.t))
  }
  let from0 = 0
  let away = 0 // 두 발 모두 중앙선의 어느 쪽에 있었나 (1 = 오른쪽, −1 = 왼쪽)
  for (let i = 0; i < t.length; i++) {
    const back = (away === 1 && loC.max[i] <= -OVER) || (away === -1 && hiC.min[i] >= OVER)
    if (back) {
      reach(from0, i - 1)
      steps.push({ t: t[i], line: 'center', counted: true, close: false })
      from0 = i
      away = 0
    }
    if (loC.min[i] >= OVER) away = 1
    else if (hiC.max[i] <= -OVER) away = -1
  }
  reach(from0, t.length - 1)

  if (start === null) {
    // 첫 옆 선으로 가기 전, 몸이 중앙선에서 움직이기 시작한 때
    const first = steps.find((s) => s.line !== 'center')
    const body = loC.min.map((v, i) => (v + hiC.max[i]) / 2)
    let i = first ? t.indexOf(first.t) : -1
    while (i > 0 && Math.abs(body[i]) > 0.1) i--
    if (i <= 0) return out('중앙선에서 시작하는 모습을 찾지 못했어요. 장면을 보고 시작을 직접 정해 주세요.', steps)
    start = t[i]
  }
  const end = start + limit
  for (const s of steps) if (Math.abs(s.t - end) < 0.1) s.close = true
  if (t[t.length - 1] < end - 0.1) return out(`시작한 뒤 ${limit}초가 되기 전에 영상이 끝나요. 끝까지 찍은 영상으로 다시 재 주세요.`, steps)
  let prev = start
  for (let i = 0; i < t.length && prev < end; i++) {
    if (t[i] <= start || !feet[i]) continue
    if (Math.min(t[i], end) - prev > MAX_GAP) return out(`시작하고 ${(prev - start).toFixed(1)}초쯤에 발을 놓쳤어요. 빠뜨린 것이 있을 수 있어 횟수를 내지 않아요. 다시 찍거나 장면을 보고 직접 확인해 주세요.`, steps)
    prev = t[i]
  }
  if (end - prev > MAX_GAP) return out('끝나기 전에 발을 놓쳤어요. 다시 찍거나 장면을 보고 직접 확인해 주세요.', steps)
  return out(null, steps)
}
