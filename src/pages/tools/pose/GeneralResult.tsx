import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../../components/Icon'
import {
  ANGLES, autoPrompt, chainBreaks, generalAnalysis, KIND_NAME, mballCheck, throwAnalysis,
} from '../../../lib/motionAuto'
import { buildSeries, type PoseFrame } from '../../../lib/poseSeries'
import { cmPerUnit } from '../../../lib/sljump'
import AiCoach from './AiCoach'
import { drawSkeleton } from './skeleton'

const C = '#2fd3f0'
const PINK = '#ff4f9a'

/** 종목 상관없이: 던지기 · 치기(놓는 순간 · 손 속도 · 각도 · 힘 이어짐) 또는 일반 동작(관절 범위 · 가장 빠른 순간 · 반복) */
export default function GeneralResult({ kind, url, frames, aspect, label, name, height, onHeight, onNext }: {
  kind: 'throw' | 'mball' | 'general'
  url: string
  frames: PoseFrame[]
  aspect: number
  label: string
  name: string
  height: string
  onHeight: (h: string) => void
  onNext: () => void
}) {
  const series = useMemo(() => buildSeries(frames, aspect), [frames, aspect])
  const throws = useMemo(() => (series && kind !== 'general' ? throwAnalysis(series) : []), [series, kind])
  const gen = useMemo(() => (series ? generalAnalysis(series) : null), [series])
  const [angleId, setAngleId] = useState(kind === 'general' ? 'knee' : 'elbow')
  const angles = useMemo(() => {
    const d = ANGLES.find((x) => x.id === angleId)!
    return series ? series.t.map((_, i) => d.at(series, i)) : []
  }, [series, angleId])
  const [ti, setTi] = useState(0)
  const [fi, setFi] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const cm = series ? cmPerUnit(series, Number(height)) : null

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
    const u = Math.max(2, Math.round(Math.min(c.width, c.height) / 200))
    const text = ANGLES.slice(0, 3).map((d) => `${d.label} ${Math.round(d.at(series, k) ?? 0)}°`).join(' · ')
    ctx.font = `bold ${u * 8}px system-ui, sans-serif`
    ctx.textBaseline = 'middle'
    const isRelease = throws.some((r) => Math.abs(r.release - k) <= 1)
    const w = ctx.measureText(text).width + u * 8
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(u * 4, u * 4, w, u * 13)
    ctx.fillStyle = isRelease ? PINK : '#ffffff'
    ctx.fillText(isRelease ? `놓는 순간 · ${text}` : text, u * 8, u * 10.5)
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

  if (!series || !gen) {
    return (
      <section className="card space-y-3">
        <p className="card-title">사람을 찾지 못했어요</p>
        <p className="hint">머리부터 발끝까지 다 보이게, 옆에서 다시 찍어 주세요.</p>
        <button type="button" className="btn btn-primary w-full" onClick={onNext}>다시 찍기</button>
      </section>
    )
  }

  // 단위: 키가 있으면 m/s · cm, 없으면 다리 길이 기준
  const spd = (v: number) => (cm ? `${((v * series.leg * cm) / 100).toFixed(1)} m/s` : `${v.toFixed(1)} 다리/초`)
  const len = (v: number) => (cm ? `${Math.round(v * series.leg * cm)} cm` : `다리 ${v.toFixed(2)}배`)
  const th = throws[Math.min(ti, throws.length - 1)]
  const mb = kind === 'mball' && th ? mballCheck(series, th) : null
  const title = name.trim() || KIND_NAME[kind]

  const W = 600
  const H = 130
  const n = series.t.length
  const X = (i: number) => (i / Math.max(1, n - 1)) * W
  const known = angles.filter((a): a is number => a !== null)
  const aMin = Math.min(...known, 90) - 5
  const aMax = Math.max(...known, 180)
  const Y = (a: number) => 6 + ((aMax - a) / (aMax - aMin || 1)) * (H - 12)
  const path = angles.map((a, i) => (a === null ? '' : `${i && angles[i - 1] !== null ? 'L' : 'M'}${X(i).toFixed(1)},${Y(a).toFixed(1)}`)).join('')
  const i = Math.min(fi, n - 1)
  const seek = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    goFrame(Math.round(((e.clientX - r.left) / r.width) * (n - 1)))
  }

  const promptLines = [
    ...throws.map((r, k) => `${k + 1}번째 놓는 순간: 손 속도 ${spd(r.handSpeed)}, 손이 나가는 각도 ${r.angle}°(수평 0°), 놓는 높이 ${len(r.height)}, 그 전 무릎 가장 굽힘 ${r.kneeBend ?? '—'}°, 놓을 때 엉덩이 각도 ${r.hipAtRelease ?? '—'}°, 마디가 가장 빨랐던 때(놓는 때 기준) ${r.chain.map((c) => `${c.label} ${c.dt}초`).join(' · ')}`),
    ...(mb ? [`놓을 때 손목이 어깨보다 ${len(Math.abs(mb.handOverShoulder))} ${mb.handOverShoulder >= 0 ? '위' : '아래'}, 보이는 쪽 발이 바닥에서 ${len(mb.footLift)} 뜸, 놓기 1초 전부터 몸통 기울기가 ${mb.trunkMove ?? '—'}° 움직임`] : []),
    ...gen.ranges.map((r) => `${r.label} 각도 범위: ${r.min}° ~ ${r.max}° (움직인 범위 ${r.range}°)`),
    ...gen.peaks.map((p) => `${p.label} 가장 빠를 때: ${spd(p.speed)} (${series.t[p.at].toFixed(2)}초)`),
    ...(gen.repeat ? [`같은 움직임 ${gen.repeat.times.length}회(${gen.repeat.by}로 셈), 회차마다 걸린 시간 ${gen.repeat.times.join(' / ')}초`] : []),
  ]

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl bg-[#1c1e2a] p-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-extrabold tracking-tight">{title}</p>
            <p className="text-[0.85rem] text-white/60">{KIND_NAME[kind]}로 분석 · {label}</p>
          </div>
          {th && (
            <div className="text-right">
              <p className="text-4xl font-extrabold tabular-nums leading-none">{spd(th.handSpeed).split(' ')[0]}<span className="ml-1 text-base text-white/60">{cm ? 'm/s' : '다리/초'}</span></p>
              <p className="text-[0.78rem] text-white/60">놓는 순간 손 속도</p>
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[0.9rem]">
          <span className="font-bold">키</span>
          <input className="w-20 rounded-lg bg-white/10 px-2 py-1 text-right font-bold tabular-nums outline-none focus:ring-2 focus:ring-[#2fd3f0]" inputMode="decimal" placeholder="예: 170" value={height} onChange={(e) => onHeight(e.target.value)} aria-label="학생 키(cm)" />
          <span className="shrink-0">cm</span>
          <span className="ml-auto text-[0.78rem] text-white/55">{cm ? '속도 · 높이를 m/s · cm로 어림해요' : '넣으면 m/s · cm로 보여 줘요'}</span>
        </label>

        {kind !== 'general' && (throws.length ? (
          <div className="space-y-3">
            {throws.length > 1 && (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="던진 회차">
                {throws.map((r, k) => (
                  <button key={k} type="button" onClick={() => (setTi(k), goFrame(r.release))} aria-pressed={ti === k} className="rounded-lg px-2.5 py-1.5 text-[0.85rem] font-bold" style={ti === k ? { background: PINK, color: '#fff' } : { background: 'rgba(255,255,255,0.08)' }}>
                    {k + 1}번째 {spd(r.handSpeed)}
                  </button>
                ))}
              </div>
            )}
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4">
              {([
                ['손이 나가는 각도', `${th.angle}°`],
                ['놓는 높이(바닥에서)', len(th.height)],
                ['그 전 무릎 가장 굽힘', th.kneeBend === null ? '—' : `${Math.round(th.kneeBend)}°`],
                ['놓을 때 엉덩이 각도', th.hipAtRelease === null ? '—' : `${Math.round(th.hipAtRelease)}°`],
              ] as const).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[0.75rem] text-white/55">{k}</dt>
                  <dd className="text-lg font-extrabold tabular-nums leading-tight">{v}</dd>
                </div>
              ))}
            </dl>
            <div>
              <p className="mb-1 text-[0.85rem] font-bold">힘이 이어진 순서 (마디마다 가장 빨랐던 때)</p>
              <ol className="flex flex-wrap items-center gap-1 text-[0.85rem]">
                {[...th.chain].sort((a, b) => a.dt - b.dt).map((c, k) => (
                  <li key={c.joint} className="flex items-center gap-1">
                    {k > 0 && <span className="text-white/40">→</span>}
                    <span className="rounded-md bg-white/10 px-2 py-0.5 font-bold">{c.label} <span className="font-normal tabular-nums text-white/60">{c.dt === 0 ? '0' : `${c.dt > 0 ? '+' : ''}${c.dt}`}초</span></span>
                  </li>
                ))}
              </ol>
              {(() => {
                const br = chainBreaks(th.chain, series.fps)
                return (
                  <p className={`mt-1 rounded-xl px-3 py-2 text-[0.9rem] font-bold ${br.length ? 'bg-[#ff4f9a]' : 'bg-[#b6f23d] text-[#111]'}`}>
                    {br.length ? `${br.join(' · ')} 빨라졌어요 — 다리 · 몸통을 먼저 쓰는지 영상으로 확인해 보세요.` : `몸통에서 팔 끝 쪽으로 이어졌어요(${Math.round(2500 / series.fps)}ms 안 차이는 같이 움직인 것으로 봐요).`}
                  </p>
                )
              })()}
            </div>
            {mb && (
              <div className="space-y-1.5">
                <p className="text-[0.85rem] font-bold">요강 파울 참고 (판정 아님 — 놓는 순간 장면으로 확인하세요)</p>
                <ul className="space-y-1.5 text-[0.88rem]">
                  <li className="rounded-xl bg-white/5 px-3 py-2">
                    <b>서서 머리 위로</b> · 놓을 때 손목이 어깨보다 <b className="tabular-nums">{len(Math.abs(mb.handOverShoulder))} {mb.handOverShoulder >= 0 ? '위' : '아래'}</b>, 보이는 쪽 발이 바닥에서 <b className="tabular-nums">{len(Math.max(0, mb.footLift))}</b> 떴어요
                    <span className="block text-[0.78rem] text-white/55">국민대 2026 정시 요강: 오버헤드만 허용 · 머리 위치보다 아래에서 던지거나 던질 때 발이 지면에서 완전히 떨어지면 파울. 머리 높이는 몸 점으로 재지 않아 어깨로 어림해요.</span>
                  </li>
                  <li className="rounded-xl bg-white/5 px-3 py-2">
                    <b>앉아서 가슴 앞으로</b> · 놓기 1초 전부터 몸통 기울기가 <b className="tabular-nums">{mb.trunkMove === null ? '—' : `${mb.trunkMove}°`}</b> 움직였어요
                    <span className="block text-[0.78rem] text-white/55">숭실대 2026 정시 요강: 등받이에서 등이 떨어지거나 몸의 반동을 쓰면 파울. 몸통이 크게 움직였으면 영상으로 등을 확인하세요.</span>
                  </li>
                </ul>
                <p className="text-[0.78rem] text-white/55">공 무게 · 던지는 방법 · 파울은 대학마다 달라요. 지원 대학 요강을 따르세요.</p>
              </div>
            )}
            <p className="text-[0.78rem] text-white/55">공은 인식하지 못해요. 손목이 가장 빠른 순간을 '놓는 순간'으로 어림하고, 손 속도는 공 속도가 아니에요.</p>
          </div>
        ) : (
          <p className="rounded-xl bg-white/10 px-3 py-2 text-[0.92rem]">손이 빠르게 나가는 순간을 찾지 못했어요. 아래 일반 동작 값을 보세요.</p>
        ))}

        <div>
          <div className="mb-1 flex flex-wrap gap-1" role="group" aria-label="그래프 관절">
            {ANGLES.map((d) => (
              <button key={d.id} type="button" onClick={() => setAngleId(d.id)} aria-pressed={angleId === d.id} className="rounded-md px-2 py-1 text-[0.78rem] font-bold" style={angleId === d.id ? { background: C, color: '#111' } : { background: 'rgba(255,255,255,0.08)' }}>
                {d.label}
              </button>
            ))}
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full cursor-pointer touch-none" role="img" aria-label="관절 각도 그래프, 누르면 그 장면으로" onPointerDown={seek}>
            {throws.map((r, k) => <line key={k} x1={X(r.release)} x2={X(r.release)} y1={0} y2={H} stroke={PINK} strokeWidth={2} strokeDasharray="4 3" />)}
            {gen.repeat?.starts.map((s0, k) => <line key={`r${k}`} x1={X(s0)} x2={X(s0)} y1={H - 10} y2={H} stroke="white" strokeOpacity={0.6} />)}
            <path d={path} fill="none" stroke={C} strokeWidth={2.5} />
            <line x1={X(i)} x2={X(i)} y1={0} y2={H} stroke="white" strokeWidth={1.5} />
          </svg>
          <p className="mt-1 flex justify-between text-[0.85rem]">
            <span>지금 <b className="text-lg tabular-nums" style={{ color: C }}>{angles[i] === null ? '—' : `${Math.round(angles[i] as number)}°`}</b></span>
            <span className="tabular-nums text-white/60">{series.t[i].toFixed(2)} / {series.t[n - 1].toFixed(1)}초{throws.length > 0 && ' · 분홍 = 놓는 순간'}</span>
          </p>
        </div>

        <div>
          <p className="mb-1 text-[0.85rem] font-bold">가장 빠른 순간 (누르면 그 장면)</p>
          <div className="flex flex-wrap gap-1.5">
            {gen.peaks.map((p) => (
              <button key={p.joint} type="button" onClick={() => goFrame(p.at)} className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[0.85rem]">
                {p.label} <b className="tabular-nums">{spd(p.speed)}</b>
              </button>
            ))}
          </div>
        </div>

        {gen.repeat && (
          <p className="text-[0.9rem]">
            같은 움직임 <b className="text-lg">{gen.repeat.times.length}회</b> <span className="text-white/60">({gen.repeat.by}로 셈)</span> · 한 번에 {gen.repeat.times.join(' / ')}초
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-[0.85rem]">
            <thead>
              <tr className="text-left text-white/60">
                <th className="py-1 pr-2">관절 각도(°)</th>
                <th className="px-1 py-1 text-right">가장 굽힘</th>
                <th className="px-1 py-1 text-right">가장 폄</th>
                <th className="px-1 py-1 text-right">움직인 범위</th>
              </tr>
            </thead>
            <tbody>
              {gen.ranges.map((r) => (
                <tr key={r.id} className="border-t border-white/10">
                  <td className="py-1 pr-2">{r.label}</td>
                  <td className="px-1 py-1 text-right"><button type="button" className="font-bold tabular-nums underline decoration-white/30" onClick={() => goFrame(r.atMin)}>{Math.round(r.min)}</button></td>
                  <td className="px-1 py-1 text-right"><button type="button" className="font-bold tabular-nums underline decoration-white/30" onClick={() => goFrame(r.atMax)}>{Math.round(r.max)}</button></td>
                  <td className="whitespace-nowrap px-1 py-1 text-right font-bold tabular-nums">{Math.round(r.range)}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
          옆에서 찍은 영상의 2차원 어림값이에요. 이 동작을 '잘했는지'는 종목마다 기준이 달라 판정하지 않아요 — 값을 보고 선생님이 판단하거나, 아래 질문을 AI에게 물어보세요.
          {series.fps < 50 && ' 빠른 동작은 60fps로 찍어야 놓는 순간 · 속도가 정확해요.'}
        </p>
      </section>

      <AiCoach build={(memo) => autoPrompt(title, kind, promptLines, memo)} />

      <button type="button" className="btn btn-primary w-full" onClick={onNext}>다음 영상 찍기</button>
    </div>
  )
}
