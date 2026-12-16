import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../../components/Icon'
import { copyText } from '../../../lib/download'
import { buildSeries, type PoseFrame } from '../../../lib/poseSeries'
import {
  findRepsIn, jointAt, measureRep, metricIds, REP_KINDS, repFeedback, repPrompt, targetKey, valueOf, type RepKind, type RepTargets,
} from '../../../lib/reps'
import { drawSkeleton } from './skeleton'

const REP_COLOR = '#2fd3f0'

/** 반복 운동 한 세트의 결과: 회차 칩 · 관절 각도 그래프 · 회차 표 · 고칠 점 · 영상과 뼈대 · AI 질문 복사 */
export default function RepResult({ kind, url, frames, aspect, targets, label, onNext }: {
  kind: RepKind
  url: string
  frames: PoseFrame[]
  aspect: number
  targets: RepTargets
  label: string
  onNext: () => void
}) {
  const info = REP_KINDS[kind]
  const series = useMemo(() => buildSeries(frames, aspect), [frames, aspect])
  const reps = useMemo(() => (series ? findRepsIn(kind, series) : []), [series, kind])
  const rows = useMemo(() => (series ? reps.map((r) => measureRep(kind, series, r)) : []), [series, reps, kind])
  const angles = useMemo(() => (series ? series.t.map((_, i) => jointAt(kind, series, i)) : []), [series, kind])
  const notes = repFeedback(kind, rows, targets)
  const ids = metricIds(kind)
  const [fi, setFi] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [memo, setMemo] = useState('')
  const [copied, setCopied] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  const nearest = (t: number) => {
    let k = 0
    for (let i = 1; i < frames.length; i++) if (Math.abs(frames[i].t - t) < Math.abs(frames[k].t - t)) k = i
    return k
  }
  const repAt = (i: number) => reps.findIndex((r) => i >= r.s && i <= r.e)

  const paint = () => {
    const v = video.current
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!v || !c || !ctx || !series || !v.videoWidth) return
    c.width = v.videoWidth
    c.height = v.videoHeight
    const k = nearest(v.currentTime)
    const pts = frames[k].pts
    if (pts) drawSkeleton(ctx, pts, c.width, c.height, series.side)
    const n = repAt(k)
    const a = angles[k]
    const u = Math.max(2, Math.round(Math.min(c.width, c.height) / 200))
    ctx.font = `bold ${u * 9}px system-ui, sans-serif`
    const text = `${n >= 0 ? `${n + 1}회` : reps.some((r) => r.e < k) ? `${reps.filter((r) => r.e < k).length}회 끝` : '준비'}${a === null ? '' : ` · ${info.joint === 'knee' ? '무릎' : '팔꿈치'} ${Math.round(a)}°`}`
    const w = ctx.measureText(text).width + u * 8
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(u * 4, u * 4, w, u * 14)
    ctx.fillStyle = n >= 0 ? REP_COLOR : '#ffffff'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, u * 8, u * 11)
    setFi(k)
  }
  useEffect(() => {
    const v = video.current
    if (!v) return
    let raf = 0
    const loop = () => (paint(), (raf = v.paused ? 0 : requestAnimationFrame(loop)))
    const onPlay = () => (setPlaying(true), loop())
    const onPause = () => (setPlaying(false), paint())
    v.addEventListener('play', onPlay)
    v.addEventListener('pause', onPause)
    v.addEventListener('seeked', paint)
    v.addEventListener('loadeddata', paint)
    if (v.paused) paint()
    else loop()
    return () => {
      cancelAnimationFrame(raf)
      v.removeEventListener('play', onPlay)
      v.removeEventListener('pause', onPause)
      v.removeEventListener('seeked', paint)
      v.removeEventListener('loadeddata', paint)
    }
  })
  useEffect(() => {
    if (video.current) video.current.playbackRate = speed
  }, [speed])

  const goFrame = (i: number) => {
    const k = Math.max(0, Math.min(frames.length - 1, i))
    setFi(k)
    const v = video.current
    if (v) {
      v.pause()
      v.currentTime = frames[k].t
    }
  }

  if (!series) {
    return (
      <section className="card space-y-3">
        <p className="card-title">사람을 찾지 못했어요</p>
        <p className="hint">옆에서, 머리부터 발끝까지 다 보이게 다시 찍어 주세요.</p>
        <button type="button" className="btn btn-primary w-full" onClick={onNext}>다시 찍기</button>
      </section>
    )
  }

  // 그래프: 관절 각도(작을수록 깊음 → 아래로), 회차마다 띠
  const W = 600
  const H = 140
  const n = series.t.length
  const X = (i: number) => (i / Math.max(1, n - 1)) * W
  const known = angles.filter((a): a is number => a !== null)
  const aMin = Math.min(60, ...known)
  const aMax = Math.max(180, ...known)
  const Y = (a: number) => 8 + ((aMax - a) / (aMax - aMin)) * (H - 16)
  const path = angles.map((a, i) => (a === null ? '' : `${i && angles[i - 1] !== null ? 'L' : 'M'}${X(i).toFixed(1)},${Y(a).toFixed(1)}`)).join('')
  const i = Math.min(fi, n - 1)
  const cur = repAt(i)
  const seek = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    goFrame(Math.round(((e.clientX - r.left) / r.width) * (n - 1)))
  }
  const jointName = info.joint === 'knee' ? '무릎' : '팔꿈치'

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl bg-[#1c1e2a] p-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-extrabold tracking-tight">{info.label}</p>
            <p className="text-[0.85rem] text-white/60">옆에서 · {label}</p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-extrabold tabular-nums leading-none">{reps.length}<span className="ml-1 text-base text-white/60">회</span></p>
            <p className="text-[0.78rem] text-white/60">자동으로 센 회차</p>
          </div>
        </div>

        {reps.length > 0 ? (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="회차">
            {reps.map((r, k) => (
              <button key={k} type="button" onClick={() => goFrame(r.b)} aria-pressed={cur === k}
                className="rounded-lg px-2.5 py-1.5 text-[0.85rem] font-bold tabular-nums"
                style={cur === k ? { background: REP_COLOR, color: '#111' } : { background: 'rgba(255,255,255,0.08)' }}>
                {k + 1}회 {valueOf(rows[k].depth, '°')}
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-white/10 px-3 py-2 text-[0.92rem]">회차를 찾지 못했어요. 옆에서 찍었는지, 한 번 동작할 때마다 끝까지 {kind === 'squat' ? '일어섰는지' : '팔을 폈는지'} 확인해 주세요.</p>
        )}

        <div>
          <div className="mb-1 flex items-baseline justify-between text-[0.85rem]">
            <span className="font-bold">{jointName} 각도 (아래로 갈수록 깊음)</span>
            <span className="tabular-nums text-white/60">{series.t[i].toFixed(2)} / {series.t[n - 1].toFixed(1)}초</span>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full cursor-pointer touch-none" role="img" aria-label={`${jointName} 각도 그래프, 누르면 그 장면으로`} onPointerDown={seek}>
            {reps.map((r, k) => <rect key={k} x={X(r.s)} y={0} width={X(r.e) - X(r.s)} height={H} fill={REP_COLOR} opacity={cur === k ? 0.22 : 0.09} />)}
            {[90, 180].map((a) => a >= aMin && a <= aMax && (
              <g key={a}>
                <line x1={0} x2={W} y1={Y(a)} y2={Y(a)} stroke="white" strokeOpacity={0.25} strokeDasharray="3 4" />
                <text x={4} y={Y(a) - 4} fill="white" fillOpacity={0.5} fontSize={12}>{a}°</text>
              </g>
            ))}
            <path d={path} fill="none" stroke={REP_COLOR} strokeWidth={2.5} />
            <line x1={X(i)} x2={X(i)} y1={0} y2={H} stroke="white" strokeWidth={1.5} />
          </svg>
          <p className="mt-1 text-[0.85rem]">
            지금 <b className="text-lg tabular-nums" style={{ color: REP_COLOR }}>{angles[i] === null ? '—' : `${Math.round(angles[i] as number)}°`}</b>
            {cur >= 0 && <span className="ml-2 text-white/70">{cur + 1}회 · {i <= reps[cur].b ? '내려가는 중 ▼' : '올라오는 중 ▲'}</span>}
          </p>
        </div>

        <div className={`rounded-xl px-3 py-2.5 font-bold ${notes[0] ? 'bg-[#ff4f9a] text-white' : 'bg-white/10'}`}>
          {notes[0] ? (
            <>
              <p className="text-lg leading-snug">{notes[0].say}</p>
              <p className="text-[0.8rem] font-normal opacity-90">{notes[0].why}{notes[0].reps.length > 0 && ` · ${notes[0].reps.join(', ')}회`}</p>
              {notes[1] && <p className="mt-1 text-[0.85rem] font-normal">다음에: {notes[1].say}</p>}
            </>
          ) : (
            <p className="font-normal">{rows.length >= 4 ? '앞 회차와 뒤 회차가 고르게 비슷해요.' : '4회 넘게 찍으면 앞 · 뒤 회차를 비교해 줘요.'} [기준 정하기]에 목표를 넣으면 그 기준으로도 골라 줘요.</p>
          )}
        </div>

        {rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-[0.85rem]">
              <thead>
                <tr className="text-left text-white/60">
                  <th className="py-1 pr-2">항목</th>
                  {rows.map((_, k) => <th key={k} className="px-1 py-1 text-right tabular-nums">{k + 1}회</th>)}
                </tr>
              </thead>
              <tbody>
                {ids.map((id) => {
                  const d = info.metrics[id]!
                  const t = targets[targetKey(kind, id)]
                  return (
                    <tr key={id} className="border-t border-white/10">
                      <td className="py-1 pr-2">{d.label} ({d.unit})</td>
                      {rows.map((r, k) => {
                        const v = r[id]
                        const off = t && v !== null && ((t.min !== undefined && v < t.min) || (t.max !== undefined && v > t.max))
                        return <td key={k} className="whitespace-nowrap px-1 py-1 text-right font-bold tabular-nums" style={off ? { color: '#ff4f9a' } : undefined}>{v ?? '—'}</td>
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <div className="relative overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: String(aspect) }}>
          <video ref={video} src={url} className="absolute inset-0 h-full w-full object-contain" playsInline muted preload="auto" />
          <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-ghost" aria-label="한 장 앞" onClick={() => goFrame(i - 1)}><Icon name="chevronLeft" /></button>
          <button type="button" className="btn btn-ghost" aria-label={playing ? '멈춤' : '재생'} onClick={() => (video.current?.paused ? void video.current.play() : video.current?.pause())}>
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <button type="button" className="btn btn-ghost" aria-label="한 장 뒤" onClick={() => goFrame(i + 1)}><Icon name="chevronRight" /></button>
          <div className="segment ml-auto shrink-0">
            {[0.25, 0.5, 1].map((s) => (
              <button key={s} type="button" className="px-3 whitespace-nowrap" aria-pressed={speed === s} onClick={() => setSpeed(s)}>{s}×</button>
            ))}
          </div>
        </div>
        <p className="hint">
          옆에서 찍은 영상의 2차원 어림값이에요. 회차 칩 · 그래프를 누르면 그 장면으로 가요. 점수는 매기지 않아요 — 근거가 있는 기준이 없어서, 선생님 기준과 같은 학생의 회차끼리만 비교해요.
          {series.fps < 23 && ` 초당 ${Math.round(series.fps)}장면 영상이라 시간 값이 거칠어요.`}
        </p>
      </section>

      <section className="card space-y-2">
        <p className="card-title">AI에게 물어보기 (복사만)</p>
        <p className="hint">회차별 숫자만 담은 질문을 복사해요. 학생 이름 · 영상은 들어가지 않고, 앱은 어디로도 보내지 않아요. 선생님이 쓰는 AI 챗봇에 붙여 넣으세요.</p>
        <input className="field w-full" placeholder="상황 메모 (선택) 예: 무릎이 아프다고 함" value={memo} onChange={(e) => setMemo(e.target.value)} aria-label="상황 메모" />
        <button type="button" className="btn btn-ghost w-full" disabled={!rows.length} onClick={() => void copyText(repPrompt(kind, rows, memo)).then((ok) => setCopied(ok))}>
          <Icon name="clipboard" /> {copied ? '복사했어요' : '질문 복사'}
        </button>
      </section>

      <button type="button" className="btn btn-primary w-full" onClick={onNext}>다음 세트 찍기</button>
    </div>
  )
}
