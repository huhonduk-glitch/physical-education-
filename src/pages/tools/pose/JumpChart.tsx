import { STAGES } from '../../../lib/sljump'
import { STAGE_COLORS } from './overlay'

/**
 * 시간 그래프: 위 = 엉덩이 높이(선 자세 기준), 아래 = 엉덩이 속도. 단계마다 옅은 띠, 세로선 = 지금 장면.
 * 누르면 그 장면으로 간다. 라이브러리 없이 SVG (PAPS 그래프와 같은 방식).
 */
export default function JumpChart({ t, rise, speed, riseUnit, speedUnit, starts, at, onSeek }: {
  t: number[]
  rise: number[]
  speed: number[]
  riseUnit: string
  speedUnit: string
  starts: (number | null)[]
  at: number
  onSeek: (i: number) => void
}) {
  const W = 600
  const H1 = 120
  const H2 = 44
  const n = t.length
  const X = (i: number) => (i / Math.max(1, n - 1)) * W
  const rMax = Math.max(1, ...rise)
  const rMin = Math.min(0, ...rise)
  const sMax = Math.max(1e-6, ...speed)
  const Y1 = (v: number) => 8 + (1 - (v - rMin) / (rMax - rMin)) * (H1 - 16)
  const Y2 = (v: number) => H1 + H2 - (v / sMax) * (H2 - 4)
  const line = rise.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y1(v).toFixed(1)}`).join('')
  const area = `M0,${H1 + H2}` + speed.map((v, i) => `L${X(i).toFixed(1)},${Y2(v).toFixed(1)}`).join('') + `L${W},${H1 + H2}Z`
  const bands = starts.map((s0, k) => {
    if (s0 === null) return null
    const next = starts.slice(k + 1).find((v) => v !== null) ?? n - 1
    return { k, a: X(s0), b: X(next as number) }
  })
  const seek = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    onSeek(Math.round(((e.clientX - r.left) / r.width) * (n - 1)))
  }
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[0.85rem]">
        <span className="font-bold">엉덩이 높이 (선 자세 기준, {riseUnit})</span>
        <span className="tabular-nums text-white/60">
          {t[at]?.toFixed(2)} / {t[n - 1]?.toFixed(1)}초
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H1 + H2 + 2}`} className="block w-full cursor-pointer touch-none" role="img" aria-label="엉덩이 높이와 속도 그래프, 누르면 그 장면으로" onPointerDown={seek}>
        {bands.map((b) => b && <rect key={b.k} x={b.a} y={0} width={Math.max(0, b.b - b.a)} height={H1 + H2} fill={STAGE_COLORS[b.k]} opacity={0.1} />)}
        <line x1={0} x2={W} y1={Y1(0)} y2={Y1(0)} stroke="white" strokeOpacity={0.25} strokeDasharray="3 4" />
        <path d={area} fill="#ff4f9a" opacity={0.55} />
        <path d={line} fill="none" stroke="#2fd3f0" strokeWidth={2.5} />
        <line x1={X(at)} x2={X(at)} y1={0} y2={H1 + H2} stroke="white" strokeWidth={1.5} />
        <circle cx={X(at)} cy={Y1(rise[at] ?? 0)} r={5} fill="#2fd3f0" stroke="white" strokeWidth={2} />
      </svg>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.78rem] text-white/70">
        <span><i className="mr-1 inline-block h-0.5 w-3 align-middle bg-[#2fd3f0]" />높이</span>
        <span><i className="mr-1 inline-block h-2 w-3 align-middle bg-[#ff4f9a]/60" />속도({speedUnit})</span>
        {STAGES.map((name, k) => starts[k] !== null && (
          <span key={name}><i className="mr-1 inline-block h-2 w-2 rounded-sm align-middle" style={{ background: STAGE_COLORS[k] }} />{name}</span>
        ))}
      </div>
    </div>
  )
}
