/**
 * 자세 분석 영상 위 그림 (2026-12-14, 참고 릴처럼): 뼈대 + 번호 배지(① 무릎 ② 엉덩이 ③ 몸통 ④ 팔) · 무릎 · 엉덩이 각도 호 ·
 * 엉덩이 궤적(단계 색) · 바닥선 · 구름선 · 착지 자리와 어림 기록 화살표. 저장 영상에는 위에 숫자판(drawHud)을 더 그린다.
 */
import type { LmPt, Series } from '../../../lib/poseSeries'
import { STAGES, stageAt, type JumpNumbers, type liveAt } from '../../../lib/sljump'
import type { Pt } from '../../../lib/motion'
import { drawSkeleton } from './skeleton'

/** 단계 색 (준비 · 웅크리기 · 밀기 · 비행 · 착지) — 어두운 판과 영상 위 모두에서 보이는 밝은 색 */
export const STAGE_COLORS = ['#9aa3b5', '#ffb020', '#ff4f9a', '#2fd3f0', '#b6f23d']
export const BADGE = { knee: '#b6f23d', hip: '#ffb020', trunk: '#2fd3f0', arm: '#b69cff' } as const

export interface OverlayCtx {
  s: Series
  aspect: number
  starts: (number | null)[]
  nums: JumpNumbers
  cm: number | null
}

export function drawOverlay(ctx: CanvasRenderingContext2D, o: OverlayCtx, i: number, pts: LmPt[] | null, w: number, h: number) {
  const { s, aspect, starts, nums } = o
  const u = Math.max(2, Math.round(Math.min(w, h) / 200))
  // Series 자리는 카메라 움직임을 뺀 값 → 지금 장면 화면에는 그 장면의 배경 밀림을 더해 그린다
  const bg = s.bg[i] ?? { x: 0, y: 0 }
  const px = (p: Pt) => ({ x: ((p.x * s.dir) / aspect + bg.x) * w, y: (p.y + bg.y) * h })
  const xOf = (x: number) => ((x * s.dir) / aspect + bg.x) * w
  ctx.save()
  ctx.font = `bold ${u * 7}px system-ui, sans-serif`
  ctx.textBaseline = 'middle'

  // 바닥선
  const fy = (nums.floorY + bg.y) * h
  dashed(ctx, [0, fy], [w, fy], 'rgba(255,255,255,0.75)', u)
  label(ctx, '바닥', u * 4, fy - u * 6, 'left', u)

  // 구름선 · 착지 자리 · 어림 기록
  if (nums.lineX !== null) {
    const lx = xOf(nums.lineX)
    dashed(ctx, [lx, fy - h * 0.25], [lx, fy + u * 4], '#ffffff', u)
    label(ctx, '구름선', lx, fy + u * 10, 'center', u)
    if (nums.landX !== null && o.starts[4] !== null && i >= (o.starts[4] as number)) {
      const hx = xOf(nums.landX)
      dashed(ctx, [hx, fy - h * 0.25], [hx, fy + u * 4], BADGE.knee, u)
      const y = fy + u * 18
      ctx.strokeStyle = BADGE.knee
      ctx.lineWidth = u * 1.5
      ctx.beginPath()
      ctx.moveTo(lx, y)
      ctx.lineTo(hx, y)
      ctx.stroke()
      for (const [x, d] of [[lx, 1], [hx, -1]] as const) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + d * s.dir * u * 5, y - u * 3)
        ctx.lineTo(x + d * s.dir * u * 5, y + u * 3)
        ctx.closePath()
        ctx.fillStyle = BADGE.knee
        ctx.fill()
      }
      if (nums.distance !== null) label(ctx, `≈ ${nums.distance} cm`, (lx + hx) / 2, y + u * 9, 'center', u * 1.4, BADGE.knee)
    }
  }

  // 엉덩이 궤적: 지금까지 지나온 자리를 단계 색 점으로
  for (let k = 0; k <= i; k += Math.max(1, Math.round(s.fps / 30))) {
    const p = px(s.j.hip[k])
    ctx.fillStyle = STAGE_COLORS[stageAt(starts, k)]
    ctx.globalAlpha = 0.35 + 0.65 * (k / Math.max(1, i))
    ctx.beginPath()
    ctx.arc(p.x, p.y, u * 1.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  if (pts) drawSkeleton(ctx, pts, w, h, s.side)

  // 각도 호 (카메라 쪽 몸, 거른 값)
  const arc = (a: Pt, b: Pt, c: Pt, color: string) => {
    const [A, B, C] = [px(a), px(b), px(c)]
    let a1 = Math.atan2(A.y - B.y, A.x - B.x)
    let a2 = Math.atan2(C.y - B.y, C.x - B.x)
    let d = a2 - a1
    while (d > Math.PI) d -= 2 * Math.PI
    while (d < -Math.PI) d += 2 * Math.PI
    if (d < 0) [a1, a2] = [a2, a1]
    ctx.strokeStyle = color
    ctx.lineWidth = u * 1.5
    ctx.beginPath()
    ctx.arc(B.x, B.y, u * 9, a1, a1 + Math.abs(d))
    ctx.stroke()
  }
  const J = s.j
  arc(J.hip[i], J.knee[i], J.ankle[i], BADGE.knee)
  arc(J.shoulder[i], J.hip[i], J.knee[i], BADGE.hip)

  // 번호 배지
  const badge = (p: Pt, n: number, color: string, dx: number) => {
    const q = px(p)
    const x = q.x + dx * u * 12
    ctx.strokeStyle = color
    ctx.lineWidth = u
    ctx.beginPath()
    ctx.moveTo(q.x, q.y)
    ctx.lineTo(x, q.y)
    ctx.stroke()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, q.y, u * 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#111'
    ctx.textAlign = 'center'
    ctx.fillText(String(n), x, q.y + u * 0.3)
  }
  const back = -s.dir // 배지는 몸 뒤쪽으로
  badge(J.knee[i], 1, BADGE.knee, -back)
  badge(J.hip[i], 2, BADGE.hip, back)
  badge({ x: (J.hip[i].x + J.shoulder[i].x) / 2, y: (J.hip[i].y + J.shoulder[i].y) / 2 }, 3, BADGE.trunk, back)
  badge(J.wrist[i], 4, BADGE.arm, -back)
  ctx.restore()
}

/** 저장 영상 위 숫자판 */
export function drawHud(ctx: CanvasRenderingContext2D, o: OverlayCtx, i: number, live: ReturnType<typeof liveAt>, title: string, w: number, h: number) {
  const u = Math.max(2, Math.round(Math.min(w, h) / 200))
  const st = stageAt(o.starts, i)
  const rows: [string, string, string][] = [
    ['①', '무릎', live.knee === null ? '—' : `${Math.round(live.knee)}°`],
    ['②', '엉덩이', live.hip === null ? '—' : `${Math.round(live.hip)}°`],
    ['③', '몸통 기울기', live.trunk === null ? '—' : `${Math.round(live.trunk)}°`],
    ['④', '팔(몸통 기준)', live.arm === null ? '—' : `${Math.round(live.arm)}°`],
  ]
  if (live.speed !== null) rows.push(['', '엉덩이 속도', `${live.speed.toFixed(2)} m/s`])
  const bw = u * 92
  const bh = u * (30 + rows.length * 11)
  ctx.save()
  ctx.fillStyle = 'rgba(20,22,32,0.82)'
  roundRect(ctx, u * 4, u * 4, bw, bh, u * 4)
  ctx.fill()
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#ffffff'
  ctx.font = `800 ${u * 8}px system-ui, sans-serif`
  ctx.fillText(title, u * 9, u * 8)
  ctx.fillStyle = STAGE_COLORS[st]
  ctx.font = `bold ${u * 7}px system-ui, sans-serif`
  ctx.fillText(STAGES[st], u * 9, u * 19)
  const colors = [BADGE.knee, BADGE.hip, BADGE.trunk, BADGE.arm, '#ffffff']
  rows.forEach(([n, name, v], k) => {
    const y = u * (31 + k * 11)
    ctx.fillStyle = colors[k]
    ctx.textAlign = 'left'
    ctx.fillText(`${n} ${name}`, u * 9, y)
    ctx.textAlign = 'right'
    ctx.fillText(v, u * 4 + bw - u * 5, y)
  })
  if (o.nums.distance !== null) {
    ctx.textAlign = 'right'
    ctx.font = `800 ${u * 14}px system-ui, sans-serif`
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#000'
    ctx.lineWidth = u * 1.5
    const t = `≈ ${o.nums.distance} cm`
    ctx.strokeText(t, w - u * 6, u * 6)
    ctx.fillText(t, w - u * 6, u * 6)
  }
  ctx.restore()
}

function dashed(ctx: CanvasRenderingContext2D, a: [number, number], b: [number, number], color: string, u: number) {
  ctx.save()
  ctx.setLineDash([u * 2, u * 3])
  ctx.strokeStyle = color
  ctx.lineWidth = u
  ctx.beginPath()
  ctx.moveTo(...a)
  ctx.lineTo(...b)
  ctx.stroke()
  ctx.restore()
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, align: CanvasTextAlign, u: number, color = '#ffffff') {
  ctx.save()
  ctx.font = `bold ${u * 6}px system-ui, sans-serif`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.lineWidth = u * 1.5
  ctx.strokeStyle = 'rgba(0,0,0,0.85)'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
  ctx.restore()
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
