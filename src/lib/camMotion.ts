/**
 * 손으로 들고 따라 찍은 영상(카메라가 옆으로 움직임)을 바로잡으려고, 장면마다 배경이 얼마나 밀렸는지 잰다 (2026-12-14).
 * 작은 흑백 그림(THUMB_W × THUMB_H) 두 장을 가로 · 세로로 밀어 보며 차이가 가장 작은 자리를 고른다(블록 맞추기).
 * 사람이 있는 칸은 빼고 배경만 본다. 확대 · 축소 · 회전은 바로잡지 않는다.
 */
import type { PoseFrame } from './poseSeries'

export const THUMB_W = 160
export const THUMB_H = 90
const MAX_DX = 10 // 한 장면에 그림 너비의 6% 넘게는 움직이지 않는다고 본다
const MAX_DY = 5

/** a → b 사이 배경이 밀린 양 (그림 너비 · 높이에 대한 비율, 오른쪽 · 아래 +). skip(x, y) = 사람이 있어 빼는 칸 */
export function bgShift(a: Uint8Array, b: Uint8Array, skip: (x: number, y: number) => boolean): { dx: number; dy: number } {
  const W = THUMB_W
  const H = THUMB_H
  const cost = (dx: number, dy: number) => {
    let sum = 0
    let n = 0
    for (let y = MAX_DY; y < H - MAX_DY; y += 1) {
      for (let x = MAX_DX; x < W - MAX_DX; x += 1) {
        if (skip(x, y) || skip(x + dx, y + dy)) continue
        sum += Math.abs(a[y * W + x] - b[(y + dy) * W + x + dx])
        n++
      }
    }
    return n > 200 ? sum / n : Infinity
  }
  let best = { dx: 0, dy: 0, c: cost(0, 0) }
  const table = new Map<string, number>()
  for (let dy = -MAX_DY; dy <= MAX_DY; dy++) {
    for (let dx = -MAX_DX; dx <= MAX_DX; dx++) {
      const c = cost(dx, dy)
      table.set(`${dx},${dy}`, c)
      if (c < best.c) best = { dx, dy, c }
    }
  }
  // 포물선으로 칸 사이 값까지 (한 칸 = 그림 너비의 0.6%)
  const sub = (m: number, z: number, p: number) => (Number.isFinite(m) && Number.isFinite(p) && m + p - 2 * z > 0 ? (m - p) / (2 * (m + p - 2 * z)) : 0)
  const at = (dx: number, dy: number) => table.get(`${dx},${dy}`) ?? Infinity
  const fx = sub(at(best.dx - 1, best.dy), best.c, at(best.dx + 1, best.dy))
  const fy = sub(at(best.dx, best.dy - 1), best.c, at(best.dx, best.dy + 1))
  return { dx: (best.dx + fx) / W, dy: (best.dy + fy) / H }
}

/** 장면별 배경 밀림을 더한 값 (첫 장면 = 0). 가만히 있는 물체의 화면 자리는 이만큼 옮겨 보인다 → 실제 자리 = 화면 자리 − 이 값 */
export function cameraPath(steps: { dx: number; dy: number }[]): { x: number; y: number }[] {
  let x = 0
  let y = 0
  return steps.map((s, i) => (i === 0 ? { x: 0, y: 0 } : ((x += s.dx), (y += s.dy), { x, y })))
}


/** 사람(찾은 모든 사람)의 몸 점을 감싼 상자를 조금 넓혀 뺄 칸으로 */
function personMask(f: PoseFrame): Uint8Array {
  const m = new Uint8Array(THUMB_W * THUMB_H)
  for (const p of f.people ?? (f.pts ? [f.pts] : [])) {
    const xs = p.map((q) => q.x)
    const ys = p.map((q) => q.y)
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const padX = (x1 - x0) * 0.25 + 0.03
    const padY = (y1 - y0) * 0.15 + 0.03
    for (let y = Math.max(0, Math.floor((y0 - padY) * THUMB_H)); y < Math.min(THUMB_H, Math.ceil((y1 + padY) * THUMB_H)); y++)
      for (let x = Math.max(0, Math.floor((x0 - padX) * THUMB_W)); x < Math.min(THUMB_W, Math.ceil((x1 + padX) * THUMB_W)); x++) m[y * THUMB_W + x] = 1
  }
  return m
}

/** 장면마다 배경 밀림(bg)을 붙이고 작은 그림(g)은 버린다. 그림이 없는 장면은 앞 장면 값 그대로 */
export function withCamera(frames: PoseFrame[]): PoseFrame[] {
  const steps = frames.map((f, i) => {
    const prev = frames[i - 1]
    if (!i || !f.g || !prev?.g) return { dx: 0, dy: 0 }
    const ma = personMask(prev)
    const mb = personMask(f)
    return bgShift(prev.g, f.g, (x, y) => x < 0 || y < 0 || x >= THUMB_W || y >= THUMB_H || !!ma[y * THUMB_W + x] || !!mb[y * THUMB_W + x])
  })
  const path = cameraPath(steps)
  return frames.map(({ g: _g, ...f }, i) => ({ ...f, bg: path[i] }))
}
