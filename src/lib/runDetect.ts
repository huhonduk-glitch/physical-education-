/**
 * 멀리 있는 달리는 사람 찾기. 인식기는 화면 전체를 작게 줄여 보므로 10m 밖 사람(화면 높이의 1/5)을 한 장면도 못 찾는다
 * (2026-12-27 사람 크기를 맞춘 시험 영상으로 확인). 그래서 교사가 맞춘 선으로 사람 크기를 어림하고, 그 둘레만 잘라 크게 보여 준다.
 * 폰이 고정되어 있으므로 0.12초 전 장면과 달라진 곳 = 움직이는 사람.
 */
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { LM, type LmPt, type PoseFrame } from './poseSeries'
import type { CourseLines } from './runTimer'
import { ZIG, type ZigForm, type ZigLines } from './zigzag'

/** person = 사람 키, side = 자를 정사각형 한 변, y = 가운데 높이 (모두 화면 높이에 대한 비율), ground = 바닥 높이 */
export function courseBox(l: CourseLines, aspect: number, legM: number): { person: number; side: number; y: number; ground: number } {
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  const s = mid(l.start.near, l.start.far)
  const r = mid(l.turn.near, l.turn.far)
  const person = (Math.abs(r.x - s.x) * aspect * 1.75) / legM
  const ground = (s.y + r.y) / 2
  return { person, side: Math.min(1, person * 2.6), y: ground - person / 2, ground }
}

/** 두 장면 사이에 가장 많이 달라진 세로 띠의 가로 자리(0~1). band = 볼 칸(화면 비율), win = 띠 너비(점). 거의 안 달라졌으면 null */
export function motionPeak(a: Uint8Array, b: Uint8Array, w: number, h: number, band: { x0: number; x1: number; y0: number; y1: number }, win: number): number | null {
  const lim = (v: number, n: number) => Math.max(0, Math.min(n, Math.round(v * n)))
  const [x0, x1, y0, y1] = [lim(band.x0, w), lim(band.x1, w), lim(band.y0, h), lim(band.y1, h)]
  const col = Array.from({ length: Math.max(0, x1 - x0) }, (_, c) => {
    let n = 0
    for (let y = y0; y < y1; y++) if (Math.abs(a[y * w + x0 + c] - b[y * w + x0 + c]) > 20) n++
    return n
  })
  let sum = 0
  let best = 0
  let at = 0
  col.forEach((v, c) => {
    sum += v - (c >= win ? col[c - win] : 0)
    if (sum > best) (best = sum), (at = c)
  })
  if (best < 0.02 * win * (y1 - y0)) return null
  // 띠 안에서 달라진 점들의 가운데
  let m = 0
  let n = 0
  for (let c = Math.max(0, at - win + 1); c <= at; c++) (m += c * col[c]), (n += col[c])
  return (x0 + m / n + 0.5) / w
}

const SMALL_W = 320
const CROP = 384

/** 작은 흑백 그림 만들기 + 정사각형으로 잘라 한 사람 읽기 (cx = 가운데 가로 자리, cy · side = 화면 높이에 대한 비율) */
function reader(lm: PoseLandmarker, aspect: number) {
  const smallH = Math.round(SMALL_W / aspect)
  const mk = (w: number, h: number) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return { c, x: c.getContext('2d', { willReadFrequently: w === SMALL_W })! }
  }
  const small = mk(SMALL_W, smallH)
  const crop = mk(CROP, CROP)
  return {
    smallH,
    gray: (v: HTMLVideoElement) => {
      small.x.drawImage(v, 0, 0, SMALL_W, smallH)
      const d = small.x.getImageData(0, 0, SMALL_W, smallH).data
      const g = new Uint8Array(SMALL_W * smallH)
      for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8
      return g
    },
    look: (v: HTMLVideoElement, cx: number, cy: number, side: number): LmPt[] | null => {
      const s = side * v.videoHeight
      const x0 = cx * v.videoWidth - s / 2
      const y0 = cy * v.videoHeight - s / 2
      crop.x.fillStyle = '#808080'
      crop.x.fillRect(0, 0, CROP, CROP)
      crop.x.drawImage(v, x0, y0, s, s, 0, 0, CROP, CROP)
      const p = lm.detect(crop.c).landmarks[0]
      return p ? p.map((q) => ({ x: (x0 + q.x * s) / v.videoWidth, y: (y0 + q.y * s) / v.videoHeight, v: q.visibility ?? 0 })) : null
    },
  }
}

/** analyzeVideo에 넘길 장면 읽기: 따라가던 사람 둘레 + 움직임이 가장 큰 곳. lm은 IMAGE 방식이어야 한다(자르는 자리가 장면마다 바뀜). firstX = 처음 서 있는 자리(없으면 출발선 1m 뒤) */
export function runnerDetector(lm: PoseLandmarker, lines: CourseLines, aspect: number, legM: number, firstX?: number): (v: HTMLVideoElement, t: number) => PoseFrame {
  const box = courseBox(lines, aspect, legM)
  const { smallH, gray, look } = reader(lm, aspect)
  const past: { t: number; g: Uint8Array }[] = []
  const [sx, rx] = [(lines.start.near.x + lines.start.far.x) / 2, (lines.turn.near.x + lines.turn.far.x) / 2]
  const m = (rx - sx) / legM // 1m (화면 너비 비율, 방향 포함)
  const ends = [sx - 4 * m, rx + 2 * m]
  const band = { x0: Math.min(...ends), x1: Math.max(...ends), y0: box.ground - 1.2 * box.person, y1: box.ground + 0.15 * box.person }
  const win = Math.max(4, Math.round((box.person / aspect) * 0.8 * SMALL_W))
  const half = box.side / aspect / 2 // 자른 칸의 반 너비 (화면 너비 비율)
  let last: number | null = null

  return (v, t) => {
    const g = gray(v)
    while (past.length > 1 && t - past[1].t >= 0.12) past.shift()
    const moving = past.length ? motionPeak(past[0].g, g, SMALL_W, smallH, band, win) : null
    past.push({ t, g })

    const people: LmPt[][] = []
    const centers = [last ?? moving ?? firstX ?? sx - m]
    // 따라가던 사람은 가만히 있고 다른 곳이 움직이면 그쪽도 본다 (누가 달렸는지는 pickJumper가 고름)
    if (moving !== null && Math.abs(moving - centers[0]) > half * 0.6) centers.push(moving)
    let next: number | null = null
    for (const c of centers) {
      const p = look(v, c, box.y, box.side)
      if (!p) continue
      people.push(p)
      next = (p[LM.lHip].x + p[LM.rHip].x) / 2 // 움직이는 쪽(뒤)이 있으면 그쪽을 따라간다
    }
    last = next
    return { t, pts: people[0] ?? null, ...(people.length > 1 && { people }) }
  }
}

/** 지그재그런: 뛰는 사람이 멀어지면 작아지므로, 지금 선 바닥 높이에 맞춰 자르는 크기를 바꿔 가며 따라간다 */
export function zigDetector(lm: PoseLandmarker, form: ZigForm, lines: ZigLines, aspect: number, person: (y: number) => number): (v: HTMLVideoElement, t: number) => PoseFrame {
  const { smallH, gray, look } = reader(lm, aspect)
  const past: { t: number; g: Uint8Array }[] = []
  const { near: [, outer], far: [f0, f1] } = ZIG[form]
  const nearY = lines[outer].near.y
  const farY = (lines[f0].near.y + lines[f1].near.y) / 2
  const sx = (lines.start.near.x + lines.start.far.x) / 2
  const m = ((lines[outer].near.x > sx ? 1 : -1) * person(nearY)) / 1.75 / aspect // 가까운 줄에서 1m
  const xs = [sx - 4 * m, lines[outer].near.x + 2 * m, lines[f1].near.x + 2 * m]
  const band = { x0: Math.min(...xs), x1: Math.max(...xs), y0: farY - 1.2 * person(farY), y1: nearY + 0.15 * person(nearY) }
  const win = Math.max(4, Math.round((person(farY) / aspect) * 0.8 * SMALL_W))
  let last: { x: number; y: number } | null = null

  return (v, t) => {
    const g = gray(v)
    while (past.length > 1 && t - past[1].t >= 0.12) past.shift()
    const moving = past.length ? motionPeak(past[0].g, g, SMALL_W, smallH, band, win) : null
    past.push({ t, g })
    const at = (x: number) => [nearY, (nearY + farY) / 2, farY].map((y) => ({ x, y }))
    // 놓쳤을 때는 움직이는 곳을, 없으면 출발 자리를 거리 셋으로 본다
    let tries = last ? [last] : at(moving ?? sx - m)
    // 따라가던 사람은 가만히 있고 다른 곳이 움직이면 그쪽도 본다 (누가 달렸는지는 pickJumper가 고름)
    if (last && moving !== null && Math.abs(moving - last.x) * aspect > person(last.y)) tries = [last, ...at(moving)]
    const people: LmPt[][] = []
    let next: typeof last = null
    for (const c of tries) {
      const h = person(c.y)
      const p = look(v, c.x, c.y - h / 2, h * 2.6)
      const tall = p && Math.max(p[LM.lHeel].y, p[LM.rHeel].y) - Math.min(p[LM.lShoulder].y, p[LM.rShoulder].y)
      if (!p || !tall || tall < 0.4 * h || tall > 1.3 * h) continue // 그 거리에 있을 수 없는 크기
      people.push(p)
      next = { x: (p[LM.lHip].x + p[LM.rHip].x) / 2, y: Math.max(p[LM.lHeel].y, p[LM.rHeel].y) }
      if (!last) break
    }
    last = next
    return { t, pts: people[0] ?? null, ...(people.length > 1 && { people }) }
  }
}
