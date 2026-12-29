import type { ReactNode } from 'react'
import type { PlayScene, TeachFig } from '../data/sportSkills'
import { wrapText } from '../lib/rulePoster'
import { FitBody } from './Body3d'

/** 기술(3D 동작) · 전술(경기장) 장면을 나란히. 앱 슬라이드와 PPT가 같이 쓰는 그림 (1600 × 620, 글자 36 = PPT 약 20pt) */
const H = 620
const GAP = 24
const COLOR: Record<string, string> = { h: '#2563eb', a: '#dc2626', c: '#a16207' }
const LINE: Record<string, [string, string]> = { pass: ['#fef08a', ''], dribble: ['#93c5fd', '1.4 1.4'], run: ['#86efac', '3 1.6'], defense: ['#fca5a5', '1 1'] }

const Label = ({ x, n, main, sub, y, w }: { x: number; n: number; main: string; sub?: string; y: number; w: number }): ReactNode => (
  <>
    <text x={x} y={y} fontSize={40} fontWeight={800} fill="#ffd60a" textAnchor="middle">{`${n} ${main}`}</text>
    {sub && wrapText(sub, w, 34).map((t, i) => <text key={i} x={x} y={y + 48 + i * 42} fontSize={34} fontWeight={600} fill="#e5e7eb" textAnchor="middle">{t}</text>)}
  </>
)

function Court({ s, court }: { s: PlayScene; court: string }) {
  return (
    <>
      <g dangerouslySetInnerHTML={{ __html: court }} />
      {s.d.map(([kind, x1, y1, x2, y2], i) => {
        const [ax, ay, bx, by] = [x1, y1, x2, y2].map(Number)
        if (kind === 'zone') return <rect key={i} x={Math.min(ax, bx)} y={Math.min(ay, by)} width={Math.abs(bx - ax)} height={Math.abs(by - ay)} rx={1.2} fill="rgba(250,204,21,.2)" stroke="#fde68a" strokeWidth={0.6} strokeDasharray="1.5 1" />
        const [c, dash] = LINE[kind as string] ?? LINE.run
        // 화살촉은 선 끝에 세모로 (PPT 그림으로 바꿀 때도 그대로 나오게 marker를 쓰지 않음)
        const run = kind === 'run'
        const [qx, qy] = [(ax + bx) / 2, (ay + by) / 2 - (run ? 5 : 0)]
        const a = Math.atan2(by - qy, bx - qx)
        const [ex, ey] = [bx - Math.cos(a) * 1.8, by - Math.sin(a) * 1.8]
        const tri = [0, 2.5, -2.5].map((t) => (t ? `${bx - Math.cos(a + t * 0.18) * 3.4},${by - Math.sin(a + t * 0.18) * 3.4}` : `${bx},${by}`)).join(' ')
        return (
          <g key={i}>
            <path d={`M${ax} ${ay}Q${qx} ${qy} ${ex} ${ey}`} fill="none" stroke={c} strokeWidth={0.9} strokeDasharray={dash} />
            <polygon points={tri} fill={c} />
          </g>
        )
      })}
      {Object.entries(s.p).map(([k, [x, y]]) => (
        <g key={k}>
          <circle cx={x} cy={y} r={3.2} fill={COLOR[k[0]]} stroke="#fff" strokeWidth={0.45} />
          <text x={x} y={y + 1.4} fontSize={4.1} fontWeight={800} fill="#fff" textAnchor="middle">{k.slice(1)}</text>
        </g>
      ))}
      {s.b && <circle cx={s.b[0]} cy={s.b[1]} r={1.5} fill="#f8fafc" stroke="#0f172a" strokeWidth={0.4} />}
    </>
  )
}

export function TeachFigure({ fig, title }: { fig: TeachFig; title: string }) {
  const n = 'pics' in fig ? fig.pics.length : fig.scenes.length
  const W = n === 1 ? 900 : 1600
  const w = (W - GAP * (n - 1)) / n
  const no = (i: number) => (fig.from ?? 0) + i + 1
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${('pics' in fig ? fig.pics.map((p) => p[1]) : fig.scenes.map((s) => s.label)).join(' → ')}`} style={{ fontFamily: "'Malgun Gothic', sans-serif" }}>
      {'pics' in fig
        ? fig.pics.map(([pose, label], i) => (
            <g key={i}>
              <rect x={i * (w + GAP)} y={0} width={w} height={H} rx={28} fill="#151b25" />
              <FitBody n={pose} x={i * (w + GAP) + 20} y={20} w={w - 40} h={H - 110} />
              <Label x={i * (w + GAP) + w / 2} n={no(i)} main={label} w={w} y={H - 28} />
            </g>
          ))
        : fig.scenes.map((s, i) => {
            const cw = Math.min(w, (H - 120) / 0.6)
            const x = i * (w + GAP) + (w - cw) / 2
            const y = (H - 120 - cw * 0.6) / 2
            return (
              <g key={i}>
                <svg x={x} y={y} width={cw} height={cw * 0.6} viewBox="0 0 100 60">
                  <Court s={s} court={fig.court} />
                </svg>
                <Label x={x + cw / 2} n={no(i)} main={s.label} w={w} sub={s.note} y={y + cw * 0.6 + 54} />
              </g>
            )
          })}
    </svg>
  )
}

/** 폰: 장면마다 한 칸씩 (가로로 나란히 놓으면 글자가 너무 작다) */
export function TeachPanels({ fig, title, className }: { fig: TeachFig; title: string; className: string }) {
  const one: TeachFig[] = 'pics' in fig ? fig.pics.map((p, i) => ({ pics: [p], from: i })) : fig.scenes.map((s, i) => ({ court: fig.court, scenes: [s], from: (fig.from ?? 0) + i }))
  return (
    <div className={className}>
      {one.map((f, i) => (
        <TeachFigure key={i} fig={f} title={title} />
      ))}
    </div>
  )
}
