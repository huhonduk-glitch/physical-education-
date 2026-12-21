import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../../components/Icon'
import { courseSignal, shuttleAnalysis, shuttleNotes, zigzagAnalysis } from '../../../lib/agility'
import { autoPrompt } from '../../../lib/motionAuto'
import { buildSeries, type PoseFrame } from '../../../lib/poseSeries'
import { cmPerUnit } from '../../../lib/sljump'
import AiCoach from './AiCoach'
import { drawSkeleton } from './skeleton'

const C = '#2fd3f0'
const PINK = '#ff4f9a'

/** 10m 왕복달리기 · 지그재그런: 구간 시간 · 방향 바꾸기(콘 돌기)마다 걸린 시간 · 낮춘 깊이 · 무릎 · 속도 그래프. 기록은 스톱워치 · 센서가 우선 */
export default function ShuttleResult({ kind = 'shuttle10', url, frames, aspect, label, height, onHeight, onNext }: {
  kind?: 'shuttle10' | 'zigzag'
  url: string
  frames: PoseFrame[]
  aspect: number
  label: string
  height: string
  onHeight: (h: string) => void
  onNext: () => void
}) {
  const series = useMemo(() => buildSeries(frames, aspect), [frames, aspect])
  const [legM, setLegM] = useState('10')
  const cm = series ? cmPerUnit(series, Number(height)) : null
  const zig = kind === 'zigzag'
  const turnName = zig ? '콘 돌기' : '방향 바꾸기'
  const r = useMemo(() => (series ? (zig ? zigzagAnalysis(series, cm) : shuttleAnalysis(series, Number(legM) || 10, cm)) : null), [series, legM, cm, zig])
  const notes = r ? shuttleNotes(r, turnName) : []
  const unit = r?.scaleBy === 'leg' ? '다리/초' : 'm/s'
  const [fi, setFi] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  const nearest = (t: number) => {
    let k = 0
    for (let i = 1; i < frames.length; i++) if (Math.abs(frames[i].t - t) < Math.abs(frames[k].t - t)) k = i
    return k
  }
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
    if (r) {
      const u = Math.max(2, Math.round(Math.min(c.width, c.height) / 200))
      const leg = r.legs.findIndex((l) => k >= l.from && k <= l.to)
      const el = k < r.start ? 0 : series.t[k] - series.t[r.start]
      const text = `${leg >= 0 ? `${leg + 1}구간` : k < r.start ? '출발 전' : '끝'} · ${el.toFixed(2)}초`
      ctx.font = `bold ${u * 9}px system-ui, sans-serif`
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fillRect(u * 4, u * 4, ctx.measureText(text).width + u * 8, u * 14)
      ctx.fillStyle = r.turns.some((t) => Math.abs(t.at - k) <= 2) ? PINK : '#ffffff'
      ctx.fillText(text, u * 8, u * 11)
    }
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

  if (!series || !r) {
    const end = !zig && series && courseSignal(series).view === 'end'
    if (zig) {
      return (
        <section className="card space-y-3">
          <p className="card-title">{series ? '콘을 도는 모습을 찾지 못했어요' : '사람을 찾지 못했어요'}</p>
          <p className="hint">코스 전체(출발선 · 콘 5개)가 화면에 들어오게, 코스 긴 쪽 옆에서 멀리 떨어져 폰을 고정하고 찍어 주세요. 사람이 너무 작으면 몸을 놓쳐요.</p>
          <button type="button" className="btn btn-primary w-full" onClick={onNext}>다시 찍기</button>
        </section>
      )
    }
    return (
      <section className="card space-y-3">
        <p className="card-title">{end ? '코스 끝에서 찍은 영상은 시간을 잴 수 없어요' : series ? '왕복한 모습을 찾지 못했어요' : '사람을 찾지 못했어요'}</p>
        {end && <p className="hint">출발선 쪽에서 코스를 따라 찍으면 멀리 간 사람이 작아져 놓치고, 결승선을 지나는 순간이 화면 밖이고, 가까운 1 m와 먼 1 m가 화면에서 달라 시간이 크게 틀려요(센서 기록이 있는 실제 입시 영상으로 확인).</p>}
        <p className="hint">출발선과 반환선이 모두 보이게, 옆에서 멀리(약 8~10 m) 떨어져 폰을 고정하고 찍어 주세요.</p>
        <button type="button" className="btn btn-primary w-full" onClick={onNext}>다시 찍기</button>
      </section>
    )
  }

  // 그래프: 엉덩이 속도, 방향 바꾸기 · 콘 돌기 = 분홍 선
  const n = series.t.length
  const sp = r.speed
  const W = 600
  const H = 120
  const top = Math.max(1, ...sp)
  const X = (i: number) => (i / Math.max(1, n - 1)) * W
  const Y = (v: number) => H - 4 - (v / top) * (H - 10)
  const path = sp.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')
  const i = Math.min(fi, n - 1)
  const seek = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    goFrame(Math.round(((e.clientX - b.left) / b.width) * (n - 1)))
  }
  const promptLines = [
    zig ? `콘 돌기 ${r.turns.length}번(엉덩이가 느려진 곳으로 셈), 코스 옆에서 찍음` : `왕복 구간 ${r.legs.length}개(영상에서 방향을 바꾼 횟수로 셈), 구간 거리 ${legM} m, 옆에서 찍음`,
    r.total === null ? '출발 자리로 돌아온 순간은 영상에 없음' : `움직이기 시작해 출발 자리를 다시 지날 때까지 ${r.total}초(영상 어림, 스톱워치 · 센서 기록이 우선)`,
    `구간마다 걸린 시간: ${r.legs.map((l) => `${l.time}초`).join(' / ')}`,
    `구간마다 가장 빠른 엉덩이 속도: ${r.legs.map((l) => `${l.peak} ${unit}`).join(' / ')} (${r.scaleBy === 'height' ? '키로 어림' : r.scaleBy === 'leg' ? '다리 길이 기준' : '구간 거리로 어림'})`,
    ...r.turns.map((t, k) => `${k + 1}번째 ${turnName}: 느려졌다 다시 나가는 데 ${t.time}초, 엉덩이를 서 있을 때보다 다리 길이의 ${t.lower}배 낮춤, 무릎 가장 굽힘 ${t.knee ?? '—'}°`),
  ]

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl bg-[#1c1e2a] p-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-extrabold tracking-tight">{zig ? '지그재그런' : '10m 왕복달리기'}</p>
            <p className="text-[0.85rem] text-white/60">옆에서 · {label}</p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-extrabold tabular-nums leading-none">{r.total ?? '—'}<span className="ml-1 text-base text-white/60">초</span></p>
            <p className="text-[0.78rem] text-white/60">영상 어림 · {zig ? '센서 · ' : ''}스톱워치가 우선</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[0.9rem]">
          {!zig && <label className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
            <span className="font-bold">구간</span>
            <input className="w-14 rounded-lg bg-white/10 px-2 py-1 text-right font-bold tabular-nums outline-none" inputMode="decimal" value={legM} onChange={(e) => setLegM(e.target.value)} aria-label="구간 거리(m)" />
            <span>m</span>
          </label>}
          <label className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
            <span className="font-bold">키</span>
            <input className="w-16 rounded-lg bg-white/10 px-2 py-1 text-right font-bold tabular-nums outline-none" inputMode="decimal" placeholder="선택" value={height} onChange={(e) => onHeight(e.target.value)} aria-label="학생 키(cm)" />
            <span>cm</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="구간">
          {r.legs.map((l, k) => (
            <button key={k} type="button" onClick={() => goFrame(l.from)} className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[0.85rem] font-bold tabular-nums" style={i >= l.from && i <= l.to ? { background: C, color: '#111' } : undefined}>
              {k + 1}구간 {l.time}초
            </button>
          ))}
        </div>

        <div>
          <p className="mb-1 flex justify-between text-[0.85rem]">
            <span className="font-bold">엉덩이 속도 ({unit} 어림, 분홍 = {turnName})</span>
            <span className="tabular-nums text-white/60">{series.t[i].toFixed(2)}초</span>
          </p>
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full cursor-pointer touch-none" role="img" aria-label="속도 그래프, 누르면 그 장면으로" onPointerDown={seek}>
            {r.turns.map((t, k) => <line key={k} x1={X(t.at)} x2={X(t.at)} y1={0} y2={H} stroke={PINK} strokeWidth={2} strokeDasharray="4 3" />)}
            <line x1={X(r.start)} x2={X(r.start)} y1={0} y2={H} stroke="white" strokeOpacity={0.5} />
            {r.finish !== null && <line x1={X(r.finish)} x2={X(r.finish)} y1={0} y2={H} stroke="white" strokeOpacity={0.5} />}
            <path d={path} fill="none" stroke={C} strokeWidth={2.5} />
            <line x1={X(i)} x2={X(i)} y1={0} y2={H} stroke="white" strokeWidth={1.5} />
          </svg>
        </div>

        {notes.length > 0 ? (
          <div className="rounded-xl bg-[#ff4f9a] px-3 py-2.5 font-bold">
            {notes.map((x) => <p key={x}>{x}</p>)}
          </div>
        ) : (
          <p className="rounded-xl bg-white/10 px-3 py-2 text-[0.9rem]">{turnName}와 구간 시간이 고르게 비슷해요.</p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-[0.85rem]">
            <thead>
              <tr className="text-left text-white/60">
                <th className="py-1 pr-2">{turnName}</th>
                <th className="px-1 py-1 text-right">걸린 시간(초)</th>
                <th className="px-1 py-1 text-right">낮춘 깊이(다리)</th>
                <th className="px-1 py-1 text-right">무릎(°)</th>
              </tr>
            </thead>
            <tbody>
              {r.turns.map((t, k) => (
                <tr key={k} className="border-t border-white/10">
                  <td className="py-1 pr-2"><button type="button" className="font-bold underline decoration-white/30" onClick={() => goFrame(t.at)}>{k + 1}번째</button></td>
                  <td className="px-1 py-1 text-right font-bold tabular-nums">{t.time}</td>
                  <td className="px-1 py-1 text-right font-bold tabular-nums">{t.lower}</td>
                  <td className="px-1 py-1 text-right font-bold tabular-nums">{t.knee === null ? '—' : Math.round(t.knee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-[0.78rem] text-white/55">
            가장 빠른 속도 {r.legs.map((l) => `${l.peak}`).join(' / ')} {unit} — {r.scaleBy === 'height' ? '키로 어림' : r.scaleBy === 'leg' ? '키를 넣으면 m/s로 어림해요(원근 때문에 거칠어요)' : '방향 바꾼 자리 사이를 구간 거리로 보고 어림(엉덩이는 선까지 가지 않아 거칠어요, 키를 넣으면 나아져요)'}.
          </p>
        </div>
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
          {zig
            ? '콘 돌기는 엉덩이가 느려진 곳으로 세요(코스는 대학마다 달라요). 코스가 화면 안쪽으로도 꺾여 속도는 거칠고, 출발은 움직이기 시작한 때라 반응 시간은 빠져요. 기록은 센서 · 스톱워치가 우선이에요.'
            : '왕복 횟수는 영상에서 방향을 바꾼 횟수로 세요(기관마다 규칙이 달라요). 출발은 엉덩이가 움직이기 시작한 때라 신호를 듣고 반응한 시간은 빠져요. 기록은 스톱워치 · 전자계측이 우선이에요.'}
        </p>
      </section>

      <AiCoach build={(memo) => autoPrompt(zig ? '지그재그런' : '10m 왕복달리기', kind, promptLines, memo)} />
      <button type="button" className="btn btn-primary w-full" onClick={onNext}>다음 영상 찍기</button>
    </div>
  )
}
