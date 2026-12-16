import { useEffect, useMemo, useRef, useState } from 'react'
import Collapse from '../../../components/Collapse'
import Icon from '../../../components/Icon'
import { saveBlob } from '../../../lib/download'
import { buildSeries, type PoseFrame } from '../../../lib/poseSeries'
import {
  checkState, cmPerUnit, findPhases, hipVel, jumpNumbers, liveAt, measure, pickFeedback, stageAt, stageStarts, STAGES, TO_ANGLE_NOTE,
  type Metric, type Phases, type PoseTargets,
} from '../../../lib/sljump'
import { autoPrompt } from '../../../lib/motionAuto'
import AiCoach from './AiCoach'
import JumpChart from './JumpChart'
import { BADGE, drawHud, drawOverlay, STAGE_COLORS, type OverlayCtx } from './overlay'

const CHIPS: [keyof Phases, string][] = [['lowest', '최저점'], ['takeoff', '이륙'], ['apex', '최고점'], ['landing', '착지']]

export const valueText = (m: Pick<Metric, 'id' | 'value' | 'unit'>) =>
  m.value === null ? '—' : m.id === 'fallBack' ? (m.value ? '있음' : '없음') : m.unit === '다리' ? `다리 길이의 ${m.value}배` : `${m.value}${m.unit}`

const targetText = (t: PoseTargets[keyof PoseTargets], unit: string) =>
  !t || (t.min === undefined && t.max === undefined) ? '—' : `${t.min ?? ''}~${t.max ?? ''}${unit}`

const STATE_COLOR = { ok: '#b6f23d', off: '#ff4f9a', none: '#5b6275' } as const
const fileName = (label: string) => label.replace(/[\\/:*?"<>|\s]+/g, '_')

/** 한 시도의 분석 결과: 분석판(단계 · 그래프 · 지금 값 · 체크 · 숫자) + 영상과 그림, 순간 칩, 고칠 점, 측정값 표 */
export default function PoseResult({ url, frames, aspect, targets, label, height, onHeight, onNext }: {
  url: string
  frames: PoseFrame[]
  aspect: number
  targets: PoseTargets
  label: string
  height: string
  onHeight: (h: string) => void
  onNext: () => void
}) {
  const series = useMemo(() => buildSeries(frames, aspect), [frames, aspect])
  const auto = useMemo(() => (series ? findPhases(series) : null), [series])
  const [moved, setMoved] = useState<Partial<Phases>>({})
  const phases = auto && { ...auto, ...moved }
  const pKey = `${phases?.lowest},${phases?.takeoff},${phases?.apex},${phases?.landing}`
  const cm = series ? cmPerUnit(series, Number(height)) : null
  const metrics = useMemo(() => (series && phases ? measure(series, phases) : []), [series, pKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const nums = useMemo(() => (series && phases ? jumpNumbers(series, phases, cm) : null), [series, pKey, cm]) // eslint-disable-line react-hooks/exhaustive-deps
  const starts = useMemo(() => (series && phases ? stageStarts(series, phases) : []), [series, pKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const chart = useMemo(() => {
    if (!series) return null
    const k = series.t.length > 0 ? series.j.hip.slice(0, Math.max(1, Math.floor(series.t.length * 0.3))).map((p) => p.y).sort((a, b) => a - b) : [0]
    const stand = k[Math.floor(k.length / 2)]
    const scale = cm ?? 100 / series.leg // 키가 없으면 다리 길이 대비 %
    return {
      rise: series.j.hip.map((p) => (stand - p.y) * scale),
      speed: series.t.map((_, i) => {
        const v = hipVel(series, i)
        return Math.hypot(v.vx, v.vy) * (cm ? cm / 100 : 1 / series.leg)
      }),
    }
  }, [series, cm])
  const feedback = pickFeedback(metrics, targets)
  const [fi, setFi] = useState(0)
  const [sel, setSel] = useState<keyof Phases | null>(null)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [exporting, setExporting] = useState<number | null>(null)
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const oc: OverlayCtx | null = series && nums ? { s: series, aspect, starts, nums, cm } : null

  const nearest = (t: number) => {
    let k = 0
    for (let i = 1; i < frames.length; i++) if (Math.abs(frames[i].t - t) < Math.abs(frames[k].t - t)) k = i
    return k
  }
  const curFrame = () => (video.current ? nearest(video.current.currentTime) : fi)

  // 지금 영상 시각에 가장 가까운 장면의 그림을 그리고, 분석판 값도 그 장면으로
  const paint = () => {
    const v = video.current
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!v || !c || !ctx || !oc || !v.videoWidth) return
    c.width = v.videoWidth
    c.height = v.videoHeight
    const k = nearest(v.currentTime)
    drawOverlay(ctx, oc, k, frames[k].pts, c.width, c.height)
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
    else loop() // 재생 중 다시 그려져도(setFi 등) 그리기를 이어 간다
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
  // 못 찾은 순간은 지금 보고 있는 장면으로 정한다
  const pickChip = (k: keyof Phases) => {
    if (!phases) return
    if (phases[k] === null) {
      const at = curFrame()
      setMoved((m) => ({ ...m, [k]: at }))
      setSel(k)
      return goFrame(at)
    }
    setSel(sel === k ? null : k)
    goFrame(phases[k] as number)
  }
  const step = (d: number) => {
    if (sel && phases?.[sel] !== null && phases) {
      const k = Math.max(0, Math.min(frames.length - 1, (phases[sel] as number) + d))
      setMoved((m) => ({ ...m, [sel]: k }))
      goFrame(k)
    } else goFrame(curFrame() + d)
  }

  const saveFrame = () => {
    const v = video.current
    if (!v?.videoWidth || !oc || !series) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    const ctx = c.getContext('2d')!
    ctx.drawImage(v, 0, 0)
    const k = curFrame()
    drawOverlay(ctx, oc, k, frames[k].pts, c.width, c.height)
    drawHud(ctx, oc, k, liveAt(series, k, cm), label, c.width, c.height)
    c.toBlob((b) => b && saveBlob(`자세분석_${fileName(label)}_${k}.png`, b), 'image/png')
  }

  /** 그림 · 숫자판을 입힌 영상을 절반 속도로 다시 재생하며 녹화한다 (이 기기에서만, 누를 때만 저장) */
  const saveVideo = async () => {
    if (!oc || !series || exporting !== null) return
    const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((k) => MediaRecorder.isTypeSupported(k))
    const v = document.createElement('video')
    v.src = url
    v.muted = true
    v.playsInline = true
    await new Promise((ok) => v.addEventListener('loadeddata', ok, { once: true }))
    const sc = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * sc)
    c.height = Math.round(v.videoHeight * sc)
    const ctx = c.getContext('2d')!
    const rec = new MediaRecorder(c.captureStream(30), type ? { mimeType: type } : undefined)
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    const done = new Promise((ok) => (rec.onstop = ok))
    const draw = () => {
      ctx.drawImage(v, 0, 0, c.width, c.height)
      const k = nearest(v.currentTime)
      drawOverlay(ctx, oc, k, frames[k].pts, c.width, c.height)
      drawHud(ctx, oc, k, liveAt(series, k, cm), label, c.width, c.height)
      setExporting(Math.round((v.currentTime / (v.duration || 1)) * 100))
      if (!v.ended) requestAnimationFrame(draw)
    }
    setExporting(0)
    rec.start()
    v.playbackRate = 0.5
    v.addEventListener('ended', () => rec.stop(), { once: true })
    await v.play()
    draw()
    await done
    setExporting(null)
    saveBlob(`자세분석_${fileName(label)}.${rec.mimeType.includes('mp4') ? 'mp4' : 'webm'}`, new Blob(chunks, { type: rec.mimeType }))
  }

  if (!series || !phases || !nums || !chart) {
    return (
      <section className="card space-y-3">
        <p className="card-title">사람을 찾지 못했어요</p>
        <p className="hint">옆에서, 머리부터 발끝까지 다 보이게 다시 찍어 주세요. 다른 사람이 같이 나오면 가장 많이 움직인 사람을 골라요.</p>
        <button type="button" className="btn btn-primary w-full" onClick={onNext}>
          다시 찍기
        </button>
      </section>
    )
  }

  const i = Math.min(fi, series.t.length - 1)
  const live = liveAt(series, i, cm)
  const stage = stageAt(starts, i)
  const flight = metrics.find((m) => m.id === 'flight')
  const missing = CHIPS.filter(([k]) => phases[k] === null && (k === 'takeoff' || k === 'landing')).map(([, name]) => name)
  const top = feedback[0]
  const armOk = checkState(metrics.find((m) => m.id === 'armBack')!, targets) === 'ok'
  const liveRows: [number, string, string, number | null, string][] = [
    [1, '무릎', BADGE.knee, live.knee, '°'],
    [2, '엉덩이', BADGE.hip, live.hip, '°'],
    [3, '몸통 기울기(수직에서)', BADGE.trunk, live.trunk, '°'],
    [4, '팔(몸통 기준, 뒤 +)', BADGE.arm, live.arm, '°'],
  ]
  const numRows: [string, string][] = [
    ['이륙 속도', nums.takeoffSpeed === null ? '키 필요' : `${nums.takeoffSpeed} m/s`],
    ['이륙 방향', valueText(metrics.find((m) => m.id === 'toAngle')!)],
    ['체공 시간', flight ? valueText(flight) : '—'],
    ['밀기 시간', nums.pushTime === null ? '—' : `${nums.pushTime}초`],
    ['앉은 깊이', nums.crouchDepth === null ? '키 필요' : `${nums.crouchDepth} cm`],
    ['비행 최고 높이', nums.peakRise === null ? '키 필요' : `+${nums.peakRise} cm`],
  ]
  return (
    <div className="space-y-4">
      {/* 분석판 (참고 릴처럼 어두운 판, 재생과 같이 움직임) */}
      <section className="space-y-4 rounded-2xl bg-[#1c1e2a] p-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-extrabold tracking-tight">제자리멀리뛰기</p>
            <p className="text-[0.85rem] text-white/60">옆에서 · {label}</p>
          </div>
          <div className="text-right">
            {nums.distance !== null ? (
              <>
                <p className="text-4xl font-extrabold tabular-nums leading-none">
                  {nums.distance}
                  <span className="ml-1 text-base text-white/60">cm</span>
                </p>
                <p className="text-[0.78rem] text-white/60">어림 기록 · 줄자가 우선</p>
              </>
            ) : (
              <>
                <p className="text-4xl font-extrabold tabular-nums leading-none">{flight?.value ?? '—'}<span className="ml-1 text-base text-white/60">초</span></p>
                <p className="text-[0.78rem] text-white/60">체공 시간</p>
              </>
            )}
          </div>
        </div>

        <label className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-[0.9rem]">
          <span className="font-bold">키</span>
          <input className="w-20 rounded-lg bg-white/10 px-2 py-1 text-right font-bold tabular-nums outline-none focus:ring-2 focus:ring-[#2fd3f0]" inputMode="decimal" placeholder="예: 170" value={height} onChange={(e) => onHeight(e.target.value)} aria-label="학생 키(cm)" />
          <span className="shrink-0">cm</span>
          <span className="ml-auto text-[0.78rem] text-white/55">{cm ? '기록 · 속도를 cm · m/s로 어림해요' : '넣으면 cm · m/s로 보여 줘요'}</span>
        </label>

        <div className="grid grid-cols-5 gap-1" role="group" aria-label="단계">
          {STAGES.map((name, k) => (
            <button
              key={name}
              type="button"
              disabled={starts[k] === null}
              onClick={() => starts[k] !== null && goFrame(starts[k] as number)}
              className="whitespace-nowrap rounded-lg py-1.5 text-[0.78rem] font-bold disabled:opacity-30 sm:text-[0.85rem]"
              style={stage === k ? { background: STAGE_COLORS[k], color: '#111' } : { background: 'rgba(255,255,255,0.08)' }}
              aria-pressed={stage === k}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <JumpChart t={series.t} rise={chart.rise} speed={chart.speed} riseUnit={cm ? 'cm' : '다리 길이 %'} speedUnit={cm ? 'm/s' : '다리/초'} starts={starts} at={i} onSeek={goFrame} />
            <div className="flex items-end gap-3">
              <p className="text-5xl font-extrabold tabular-nums leading-none">{live.speed === null ? '—' : live.speed.toFixed(2)}</p>
              <div className="pb-1 text-[0.85rem]">
                <p className="text-white/60">m/s 엉덩이 속도</p>
                <p className="font-bold" style={{ color: STAGE_COLORS[stage] }}>
                  {STAGES[stage]}
                  {live.speed !== null && (live.up ? ' · 떠오르는 중 ▲' : ' · 내려가는 중 ▼')}
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <p className="mb-1 flex justify-between text-[0.85rem] font-bold"><span>지금</span><span className="font-normal text-white/50">{series.t[i].toFixed(2)}초</span></p>
              <ul className="space-y-1">
                {liveRows.map(([n, name, color, v, unit]) => (
                  <li key={n} className="flex items-center gap-2">
                    <span className="grid h-5 w-5 place-items-center rounded-full text-[0.75rem] font-extrabold text-[#111]" style={{ background: color }}>{n}</span>
                    <span className="text-[0.92rem]">{name}</span>
                    <span className="ml-auto text-lg font-extrabold tabular-nums" style={{ color }}>{v === null ? '—' : `${Math.round(v)}${unit}`}</span>
                  </li>
                ))}
                {live.rise !== null && (
                  <li className="flex items-center gap-2 text-[0.92rem]">
                    <span className="h-5 w-5 text-center text-white/50">•</span>엉덩이 높이(선 자세 기준)
                    <span className="ml-auto text-lg font-extrabold tabular-nums">{live.rise > 0 ? '+' : ''}{live.rise} cm</span>
                  </li>
                )}
              </ul>
            </div>
            <div>
              <p className="mb-1 flex justify-between text-[0.85rem] font-bold"><span>체크</span><span className="font-normal text-white/50">선생님 기준 · 근거가 있는 것만 색</span></p>
              <ul className="space-y-0.5 text-[0.88rem]">
                {metrics.filter((m) => m.id !== 'toAngle').map((m) => {
                  const st = checkState(m, targets)
                  return (
                    <li key={m.id} className={`flex items-center gap-2 ${m.value === null ? 'text-white/40' : ''}`}>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: STATE_COLOR[st] }} />
                      <button type="button" className="text-left" onClick={() => phases[m.at] !== null && goFrame(phases[m.at] as number)}>{m.label}</button>
                      <span className="ml-auto font-bold tabular-nums" style={st === 'none' ? undefined : { color: STATE_COLOR[st] }}>{valueText(m)}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>

        <div className={`rounded-xl px-3 py-2.5 font-bold ${top ? 'bg-[#ff4f9a] text-white' : armOk ? 'bg-[#b6f23d] text-[#111]' : 'bg-white/10'}`}>
          {top ? (
            <>
              <p className="text-lg leading-snug">{top.say}</p>
              <p className="text-[0.8rem] font-normal opacity-90">{top.why}</p>
            </>
          ) : armOk ? (
            <p>팔을 뒤로 크게 흔들었어요. 좋아요!</p>
          ) : (
            <p className="font-normal">[기준 정하기]에 목표를 넣으면 고칠 점을 골라 줘요.</p>
          )}
          {feedback[1] && <p className="mt-1 text-[0.85rem] font-normal">다음에: {feedback[1].say}</p>}
        </div>

        <div>
          <p className="mb-1 text-[0.85rem] font-bold">이번 시도 숫자</p>
          <dl className="grid grid-cols-3 gap-x-3 gap-y-2">
            {numRows.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[0.75rem] text-white/55">{k}</dt>
                <dd className="text-lg font-extrabold tabular-nums leading-tight">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="space-y-2">
        <div className="relative overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: String(aspect) }}>
          <video ref={video} src={url} className="absolute inset-0 h-full w-full object-contain" playsInline muted preload="auto" />
          <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="순간">
          {CHIPS.map(([k, name]) => (
            <button key={k} type="button" className={`chip ${phases[k] === null ? 'border-dashed text-ink-3' : ''}`} aria-pressed={sel === k} onClick={() => pickChip(k)}>
              {name}
              {moved[k] !== undefined && ' ✎'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-ghost" aria-label="한 장 앞" onClick={() => step(-1)}>
            <Icon name="chevronLeft" />
          </button>
          <button type="button" className="btn btn-ghost" aria-label={playing ? '멈춤' : '재생'} onClick={() => (video.current?.paused ? void video.current.play() : video.current?.pause())}>
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <button type="button" className="btn btn-ghost" aria-label="한 장 뒤" onClick={() => step(1)}>
            <Icon name="chevronRight" />
          </button>
          <div className="segment ml-auto shrink-0">
            {[0.25, 0.5, 1].map((s) => (
              <button key={s} type="button" className="px-3 whitespace-nowrap" aria-pressed={speed === s} onClick={() => setSpeed(s)}>
                {s}×
              </button>
            ))}
          </div>
        </div>
        {missing.length > 0 && (
          <p className="rounded-xl bg-fill px-3 py-2 text-[0.92rem] font-bold">
            {missing.join(' · ')} 순간을 직접 골라 주세요: ◀ ▶나 재생으로 그 장면에 간 뒤 칩을 누르세요.
          </p>
        )}
        <p className="hint">
          {sel ? `‘${CHIPS.find((c) => c[0] === sel)![1]}’을 고른 채 ◀ ▶를 누르면 그 순간을 옮겨 다시 계산해요.` : '칩을 누르면 그 순간으로 가요. 자동으로 찾은 순간이 틀리면 칩을 고르고 ◀ ▶로 옮겨요. 그래프 · 체크 항목을 눌러도 그 장면으로 가요.'}
        </p>
        {series.fps < 50 && <p className="hint">초당 {Math.round(series.fps)}장면 영상이에요. 60fps로 찍으면 순간 · 속도를 더 정확히 재요.</p>}
      </section>

      <Collapse title="측정값 표" sub="옆에서 찍은 영상의 2차원 값이에요. 카메라가 비스듬하거나 움직이면 값이 달라져요.">
        <table className="w-full text-[0.95rem]">
          <thead>
            <tr className="text-left text-ink-2">
              <th className="py-1">항목</th>
              <th className="py-1">값</th>
              <th className="py-1">기준</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.id} className="border-t border-line">
                <td className="py-1.5">{m.label}</td>
                <td className="py-1.5 font-bold tabular-nums">{valueText(m)}</td>
                <td className="py-1.5 tabular-nums">{targetText(targets[m.id], m.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint mt-2">이륙 방향: {TO_ANGLE_NOTE}</p>
        <p className="hint mt-1">
          cm · m/s는 키로 화면 크기를 맞춘 어림값이에요(넓적다리 + 종아리 = 키의 49.1%, 성인 인체 비율). 어림 기록 = 밀기 동안 발끝(구름선) → 착지 뒤 발뒤꿈치. 실제 기록은 줄자로 재요.
          엉덩이 속도는 몸 무게중심이 아니라 엉덩이 점의 속도예요.
        </p>
      </Collapse>

      <AiCoach build={(memo) => autoPrompt('제자리멀리뛰기', 'sljump', [...metrics.map((m) => `${m.label}: ${valueText(m)}`), ...numRows.filter(([, v]) => v !== '키 필요').map(([k, v]) => `${k}: ${v}`)], memo)} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button type="button" className="btn btn-ghost" onClick={saveFrame}>
          <Icon name="download" /> 장면 저장
        </button>
        <button type="button" className="btn btn-ghost" disabled={exporting !== null || typeof MediaRecorder === 'undefined'} onClick={() => void saveVideo()}>
          <Icon name="download" /> {exporting === null ? '분석 영상 저장' : `만드는 중 ${exporting}%`}
        </button>
        <button type="button" className="btn btn-primary col-span-2 sm:col-span-1" onClick={onNext}>
          다음 시도 찍기
        </button>
      </div>
    </div>
  )
}
