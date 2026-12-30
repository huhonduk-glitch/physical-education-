import { useEffect, useRef } from 'react'
import Icon from '../../../components/Icon'
import type { PoseFrame } from '../../../lib/poseSeries'
import type { FloorLine } from '../../../lib/runTimer'
import { drawSkeleton } from './skeleton'

/** 바닥 선 하나를 그린다 (ctx 크기 = 영상 크기) */
export function strokeFloorLine(ctx: CanvasRenderingContext2D, { near, far }: FloorLine, color: string) {
  const { width: w, height: h } = ctx.canvas
  ctx.strokeStyle = color
  ctx.beginPath()
  ctx.moveTo(near.x * w, near.y * h)
  ctx.lineTo(far.x * w, far.y * h)
  ctx.stroke()
}

/** 기록 측정 결과에서 한 장면씩 넘겨 보기. draw = 장면 위에 그릴 선, button = 앞 · 뒤 버튼 사이에 놓을 것 */
export default function FrameView({ a, fi, onFrame, draw, button }: { a: { url: string; aspect: number; fps: number; frames: PoseFrame[] }; fi: number; onFrame: (i: number) => void; draw: (ctx: CanvasRenderingContext2D) => void; button: React.ReactNode }) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const go = (i: number) => onFrame(Math.max(0, Math.min(a.frames.length - 1, i)))
  // 장면 시작 시각에 딱 맞추면 앞 장면이 나올 수 있어 조금 뒤로
  const seek = () => {
    if (video.current) video.current.currentTime = a.frames[fi].t + 0.4 / (a.fps || 30)
  }
  const paint = () => {
    const v = video.current
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!v?.videoWidth || !c || !ctx) return
    c.width = v.videoWidth
    c.height = v.videoHeight
    const pts = a.frames[fi].pts
    if (pts) drawSkeleton(ctx, pts, c.width, c.height, 'r')
    ctx.lineWidth = Math.max(2, c.height / 360)
    draw(ctx)
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- 장면 번호가 바뀔 때만 옮긴다
  useEffect(seek, [fi])
  useEffect(paint)

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: String(a.aspect) }}>
        <video ref={video} src={a.url} className="absolute inset-0 h-full w-full" playsInline muted preload="auto" onLoadedData={seek} onSeeked={paint} />
        <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
      </div>
      <input type="range" className="w-full" min={0} max={a.frames.length - 1} value={fi} onChange={(e) => go(Number(e.target.value))} aria-label="장면 넘기기" />
      <div className="flex gap-2">
        <button type="button" className="btn btn-ghost" aria-label="한 장면 앞" onClick={() => go(fi - 1)}><Icon name="chevronLeft" /></button>
        {button}
        <button type="button" className="btn btn-ghost" aria-label="한 장면 뒤" onClick={() => go(fi + 1)}><Icon name="chevronRight" /></button>
      </div>
    </>
  )
}
