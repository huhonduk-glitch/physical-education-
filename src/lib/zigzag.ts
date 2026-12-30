/**
 * 지그재그런 A형 시간 (2026-12-27 지시서 3단계). 콘 A · B · C를 Z자로 돌아 같은 길로 돌아온다: 출발 → A → B → C → B → A → 출발선.
 * - 기록은 출발선을 지난 두 때(출발 · 결승)의 차이. 콘을 돈 때는 참고값이고, 정한 차례로 다 돌았는지 확인하는 데 쓴다
 * - 코스가 화면 안쪽으로 꺾여 사람 크기가 달라진다 → 구간 길이를 아는 가까운 줄(출발선–A)과 먼 줄(B–C)로 바닥 높이마다 사람 키를 어림한다
 */
import type { Pt } from './motion'
import { butterworth, fillGaps, type PoseFrame } from './poseSeries'
import { footY, lineSlant, lineX, NEAR, SLANT_MAX, torsoX, type FloorLine, type RunTimes } from './runTimer'

/** 콘은 점 하나라 near = far */
export interface ZigLines { start: FloorLine; a: FloorLine; b: FloorLine; c: FloorLine }
/** 도는 차례 */
export const ZIG_ROUTE = ['a', 'b', 'c', 'b', 'a'] as const

const PERSON = 1.75 // m
const REACH = 1.8 // m. 콘에서 이 안에 들어오면 그 콘에 간 것

/** 바닥 높이 y에 선 사람의 키 (화면 높이에 대한 비율). 콘 자리가 말이 안 되면 null */
export function zigPerson(l: ZigLines, aspect: number, legM: number): ((y: number) => number) | null {
  const s = lineX(l.start, l.a.near.y)
  if (s === null) return null
  const near = { y: l.a.near.y, h: (Math.abs(l.a.near.x - s) * aspect * PERSON) / legM }
  const far = { y: (l.b.near.y + l.c.near.y) / 2, h: (Math.abs(l.c.near.x - l.b.near.x) * aspect * PERSON) / legM }
  // 멀수록 화면 위 · 작게. A · C는 출발선에서 보아 B보다 바깥
  const side = Math.sign(l.a.near.x - s)
  if (near.y - far.y < 0.02 || far.h < 0.02 || near.h < far.h * 1.1 || (l.c.near.x - l.b.near.x) * side <= 0) return null
  return (y) => Math.max(far.h * 0.6, far.h + ((near.h - far.h) * (y - far.y)) / (near.y - far.y))
}

export function zigzagTimes(frames: PoseFrame[], aspect: number, lines: ZigLines, opt: { legM: number; signalAt?: number }): RunTimes {
  const { legM, signalAt } = opt
  const last = ZIG_ROUTE.length + 1
  const marks: (number | null)[] = Array(last + 1).fill(null)
  if (signalAt !== undefined) marks[0] = signalAt
  const t = frames.map((f) => f.t)
  const feet = footY(frames)
  let x = torsoX(frames)
  const out = (problem: string | null, ground: number[] = []): RunTimes => {
    const part = x.filter((_, i) => t[i] >= (marks[0] ?? -Infinity) && t[i] <= (marks[last] ?? Infinity))
    return { marks, lost: part.length ? part.filter((v) => v === null).length / part.length : 1, problem, ground }
  }
  if (feet.filter((v) => v !== null).length < 10 || x.filter((v) => v !== null).length < 10) return out('사람을 충분히 찾지 못했어요. 머리부터 발끝까지 보이게, 밝은 곳에서 다시 찍어 주세요.')
  const person = zigPerson(lines, aspect, legM)
  if (!person) return out('출발선과 콘 A · B · C를 다시 맞춰 주세요. A는 출발선과 나란한 가까운 줄, B와 C는 먼 줄에 있어야 해요.')
  if (lineSlant(lines.start, aspect) > SLANT_MAX) return out('출발선이 화면에서 너무 비스듬해요. 이대로는 0.1초 넘게 틀릴 수 있어 기록을 내지 않아요. 폰을 출발선을 옆으로 늘인 줄 위로 옮겨 다시 찍어 주세요.')

  const fps = (t.length - 1) / (t[t.length - 1] - t[0])
  const fy = butterworth(fillGaps(feet), fps)
  const w = Math.round(0.25 * fps)
  const ground = fy.map((_, i) => Math.max(...fy.slice(Math.max(0, i - w), i + w + 1)))
  /** 화면에서 가로로 이만큼 = 몇 m (그 자리 사람 키로) */
  const metres = (dx: number, y: number) => (dx * aspect * PERSON) / person(y)
  // 1초에 20m보다 빨리 옮긴 장면은 다른 사람 · 잘못 읽은 것 → 놓친 것으로
  let k = -1
  x = x.map((v, i) => {
    if (v === null || (k >= 0 && metres(Math.abs(v - x[k]!), ground[i]) > 20 * (t[i] - t[k]))) return null
    k = i
    return v
  })
  const seen = x.map((v) => v !== null)
  const xs = butterworth(fillGaps(x), fps)
  const dir = Math.sign(lines.a.near.x - lineX(lines.start, lines.a.near.y)!)
  /** 출발선에서 코스 쪽으로 간 거리(m) */
  const u = xs.map((v, i) => dir * metres(v - lineX(lines.start, ground[i])!, ground[i]))
  // 앞뒤 거리는 키로 어림한다(화면 세로 = 바닥 1.2배쯤 되는 보통 폰 렌즈). 발 높이 오차에 흔들리므로 절반만 친다.
  // 이것이 없으면 B에서 A로 갈 때 화면에서 C 옆을 지나 C에 간 것으로 본다
  const depth = (y: number) => (PERSON * 1.2) / person(y)
  const gap = (c: Pt) => xs.map((v, i) => Math.hypot(metres(v - c.x, ground[i]), (depth(ground[i]) - depth(c.y)) / 2))
  const near = { a: gap(lines.a.near), b: gap(lines.b.near), c: gap(lines.c.near) }

  const crossAt = (i: number) => t[i - 1] + ((0 - u[i - 1]) / (u[i] - u[i - 1])) * (t[i] - t[i - 1])
  const clear = (at: number) => t[0] <= at - NEAR && t[t.length - 1] >= at + NEAR && t.every((v, i) => Math.abs(v - at) > NEAR || seen[i])

  let i = u.findIndex((v, q) => (signalAt === undefined ? v < 0 : t[q] >= signalAt && v < 0.3 * legM))
  if (i < 0) return out(signalAt === undefined ? '출발선 뒤에 선 모습을 찾지 못했어요. 출발선 1m 뒤에서 출발해야 해요. 선이 맞는지도 봐 주세요.' : '신호음이 울릴 때 출발선 쪽에 있는 사람을 찾지 못했어요.', ground)
  for (let n = 0; n < ZIG_ROUTE.length; n++) {
    const d = near[ZIG_ROUTE[n]]
    const a = d.findIndex((v, q) => q >= i && v < REACH && seen[q])
    if (a < 0) return out(`${n + 1}번째로 돌 콘 ${ZIG_ROUTE[n].toUpperCase()}에 간 모습을 찾지 못했어요. 도는 차례와 콘 자리를 확인하거나, 장면을 보고 출발 · 결승을 직접 정해 주세요.`, ground)
    let best = a
    for (let q = a; q < t.length && d[q] < REACH * 1.3; q++) if (d[q] < d[best]) best = q
    if (n === 0 && signalAt === undefined) {
      let c = a
      while (c > 0 && !(u[c - 1] < 0 && u[c] >= 0)) c--
      if (!c || !clear(crossAt(c))) return out('출발선을 지나는 순간 사람을 놓쳤어요. 다시 찍거나, 장면을 보고 출발을 직접 정해 주세요.', ground)
      marks[0] = crossAt(c)
    }
    marks[n + 1] = t[best]
    i = best
  }
  const f = u.findIndex((v, q) => q > i && v <= 0)
  if (f < 0) return out('결승선(출발선)을 지나는 모습이 없어요. 결승선을 2m 넘게 지나 달린 뒤 멈춰야 해요.', ground)
  if (!clear(crossAt(f))) return out('결승선을 지나는 순간 사람을 놓쳤어요. 다시 찍거나, 장면을 보고 결승을 직접 정해 주세요.', ground)
  marks[last] = crossAt(f)
  return out(null, ground)
}
