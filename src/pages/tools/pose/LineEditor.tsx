import { useEffect, useRef, useState } from 'react'
import type { Pt } from '../../../lib/motion'
import type { FloorLine } from '../../../lib/runTimer'
import { ZIG, type Cone, type ZigForm } from '../../../lib/zigzag'

/** point = 콘처럼 점 하나로 맞추는 것 (near = far) */
export interface LineDef<K extends string> { key: K; label: string; color: string; point?: boolean }
export const LINE_COLOR = { start: '#2fd3f0', turn: '#ff4f9a' } as const
export const RUN_LINES = [
  { key: 'start', label: '출발선', color: LINE_COLOR.start },
  { key: 'turn', label: '반환선', color: LINE_COLOR.turn },
] as const
const ZIG_START = { key: 'start', label: '출발선', color: LINE_COLOR.start } as const
const CONE_COLOR: Record<Cone, string> = { a: LINE_COLOR.turn, b: '#ffd23f', c: '#7ee081', d: '#ff9f43', e: '#b197fc' }
const CONE_PLACE: Partial<Record<Cone, string>> = { a: '가운데', b: '먼 줄 출발선 쪽', c: '먼 줄 반대쪽', d: '가까운 줄 반대쪽', e: '출발선 옆' }
export const zigDefs = (form: ZigForm): LineDef<'start' | Cone>[] => [ZIG_START, ...ZIG[form].cones.map((c) => ({ key: c, label: `콘 ${c.toUpperCase()}${form === 'B' ? ` ${CONE_PLACE[c]}` : ''}`, color: CONE_COLOR[c], point: true }))]
const STEP = 0.001
const clamp = (v: number) => Math.max(0, Math.min(1, v))

/**
 * 바닥 선 맞추기 (왕복달리기 2개 · 사이드스텝 3개 · 지그재그런 출발선과 콘). 손가락이 점을 가리지 않게 그림 아무 데나 끌면 고른 점이 같은 만큼 움직이고,
 * 확대 창과 화살표로 조금씩 맞춘다 (폰에서 몇 픽셀 = 바닥 십몇 cm라 기록이 달라진다).
 */
export default function LineEditor<K extends string>({ url, aspect, defs, lines, onChange }: { url: string; aspect: number; defs: readonly LineDef<K>[]; lines: Record<K, FloorLine>; onChange: (l: Record<K, FloorLine>) => void }) {
  const POINTS = defs.flatMap((d) => d.point ? [{ line: d.key, end: 'near' as const, color: d.color, label: d.label }] : [{ line: d.key, end: 'near' as const, color: d.color, label: `${d.label} 가까운 점` }, { line: d.key, end: 'far' as const, color: d.color, label: `${d.label} 먼 점` }])
  const [sel, setSel] = useState(0)
  const video = useRef<HTMLVideoElement>(null)
  const loupe = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number; p: Pt } | null>(null)
  const { line, end, color } = POINTS[sel]
  const pt = lines[line][end]
  const move = (p: Pt) => {
    const q = { x: clamp(p.x), y: clamp(p.y) }
    onChange({ ...lines, [line]: defs.find((d) => d.key === line)?.point ? { near: q, far: q } : { ...lines[line], [end]: q } })
  }

  const paint = () => {
    const v = video.current
    const c = loupe.current
    const ctx = c?.getContext('2d')
    if (!v?.videoWidth || !c || !ctx) return
    const w = v.videoWidth / 10
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(v, pt.x * v.videoWidth - w / 2, pt.y * v.videoHeight - w / 2, w, w, 0, 0, c.width, c.height)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(c.width / 2, 0)
    ctx.lineTo(c.width / 2, c.height)
    ctx.moveTo(0, c.height / 2)
    ctx.lineTo(c.width, c.height / 2)
    ctx.stroke()
  }
  useEffect(paint)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="맞출 점">
        {POINTS.map((p, k) => (
          <button key={p.label} type="button" className="chip" aria-pressed={sel === k} onClick={() => setSel(k)}>
            {p.label}
          </button>
        ))}
      </div>
      <div
        className="relative touch-none overflow-hidden select-none rounded-2xl bg-black"
        style={{ aspectRatio: String(aspect) }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          const b = e.currentTarget.getBoundingClientRect()
          // 점 가까이를 누르면 그 점을 고른다
          const d = POINTS.map((q) => Math.hypot(lines[q.line][q.end].x * b.width - (e.clientX - b.left), lines[q.line][q.end].y * b.height - (e.clientY - b.top)))
          const k = d.indexOf(Math.min(...d))
          const on = d[k] < 24 ? k : sel
          setSel(on)
          drag.current = { x: e.clientX, y: e.clientY, p: lines[POINTS[on].line][POINTS[on].end] }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          const b = e.currentTarget.getBoundingClientRect()
          move({ x: drag.current.p.x + (e.clientX - drag.current.x) / b.width, y: drag.current.p.y + (e.clientY - drag.current.y) / b.height })
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <video ref={video} src={url} className="absolute inset-0 h-full w-full" playsInline muted preload="auto" onLoadedData={(e) => (e.currentTarget.currentTime = 0.05)} onSeeked={paint} />
        <svg viewBox={`0 0 ${1000 * aspect} 1000`} className="absolute inset-0 h-full w-full" aria-hidden>
          {defs.map(({ key: l, color: c }) => (
            <line key={l} x1={lines[l].near.x * 1000 * aspect} y1={lines[l].near.y * 1000} x2={lines[l].far.x * 1000 * aspect} y2={lines[l].far.y * 1000} stroke={c} strokeWidth={6} />
          ))}
          {POINTS.map((p, k) => (
            <circle key={p.label} cx={lines[p.line][p.end].x * 1000 * aspect} cy={lines[p.line][p.end].y * 1000} r={sel === k ? 30 : 20} fill="none" stroke={sel === k ? '#fff' : p.color} strokeWidth={6} />
          ))}
        </svg>
      </div>
      <div className="flex items-center gap-3">
        <canvas ref={loupe} width={240} height={240} className="h-[120px] w-[120px] shrink-0 rounded-xl" aria-label="고른 점 확대" />
        <div className="grid flex-1 grid-cols-2 gap-2">
          {([['←', '왼쪽', -STEP, 0], ['→', '오른쪽', STEP, 0], ['↑', '위', 0, -STEP], ['↓', '아래', 0, STEP]] as const).map(([icon, label, dx, dy]) => (
            <button key={label} type="button" className="btn btn-ghost" aria-label={`${label}으로 조금`} onClick={() => move({ x: pt.x + dx, y: pt.y + dy })}>
              {icon} {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
