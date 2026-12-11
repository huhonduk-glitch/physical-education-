import { useEffect, useMemo, useRef, useState } from 'react'
import Collapse from '../../../components/Collapse'
import Icon from '../../../components/Icon'
import { saveBlob } from '../../../lib/download'
import { buildSeries, type PoseFrame } from '../../../lib/poseSeries'
import { findPhases, measure, pickFeedback, TO_ANGLE_NOTE, type Metric, type Phases, type PoseTargets } from '../../../lib/sljump'
import { drawSkeleton } from './skeleton'

const CHIPS: [keyof Phases, string][] = [['lowest', '최저점'], ['takeoff', '이륙'], ['apex', '최고점'], ['landing', '착지']]

export const valueText = (m: Pick<Metric, 'id' | 'value' | 'unit'>) =>
  m.value === null ? '—' : m.id === 'fallBack' ? (m.value ? '있음' : '없음') : m.unit === '다리' ? `다리 길이의 ${m.value}배` : `${m.value}${m.unit}`

const targetText = (t: PoseTargets[keyof PoseTargets], unit: string) =>
  !t || (t.min === undefined && t.max === undefined) ? '—' : `${t.min ?? ''}~${t.max ?? ''}${unit}`

/** 한 시도의 분석 결과: 영상 + 뼈대, 순간 칩, 이번에 고칠 것 하나, 측정값 표 */
export default function PoseResult({ url, frames, aspect, targets, label, onNext }: { url: string; frames: PoseFrame[]; aspect: number; targets: PoseTargets; label: string; onNext: () => void }) {
  const series = useMemo(() => buildSeries(frames, aspect), [frames, aspect])
  const auto = useMemo(() => (series ? findPhases(series) : null), [series])
  const [moved, setMoved] = useState<Partial<Phases>>({})
  const phases = auto && { ...auto, ...moved }
  const metrics = useMemo(() => (series && phases ? measure(series, phases) : []), [series, phases?.lowest, phases?.takeoff, phases?.apex, phases?.landing]) // eslint-disable-line react-hooks/exhaustive-deps
  const feedback = pickFeedback(metrics, targets)
  const [fi, setFi] = useState(0)
  const [sel, setSel] = useState<keyof Phases | null>(null)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  const nearest = (t: number) => {
    let k = 0
    for (let i = 1; i < frames.length; i++) if (Math.abs(frames[i].t - t) < Math.abs(frames[k].t - t)) k = i
    return k
  }
  const curFrame = () => (video.current ? nearest(video.current.currentTime) : fi)

  // 지금 영상 시각에 가장 가까운 장면의 뼈대를 그린다
  const paint = () => {
    const v = video.current
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!v || !c || !ctx || !series || !v.videoWidth) return
    c.width = v.videoWidth
    c.height = v.videoHeight
    const pts = frames[nearest(v.currentTime)].pts
    if (pts) drawSkeleton(ctx, pts, c.width, c.height, series.side)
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
    if (!v.paused) loop() // 재생 중 다시 그려져도(setPlaying 등) 그리기를 이어 간다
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
    if (!v?.videoWidth || !series) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    const ctx = c.getContext('2d')!
    ctx.drawImage(v, 0, 0)
    const k = curFrame()
    const pts = frames[k]?.pts
    if (pts) drawSkeleton(ctx, pts, c.width, c.height, series.side)
    c.toBlob((b) => b && saveBlob(`자세분석_${label.replace(/[\\/:*?"<>|\s]+/g, '_')}_${k}.png`, b), 'image/png')
  }

  if (!series || !phases) {
    return (
      <section className="card space-y-3">
        <p className="card-title">사람을 찾지 못했어요</p>
        <p className="hint">옆에서, 머리부터 발끝까지 다 보이게 다시 찍어 주세요. 화면에 다른 사람이 같이 나오지 않게 해 주세요.</p>
        <button type="button" className="btn btn-primary w-full" onClick={onNext}>
          다시 찍기
        </button>
      </section>
    )
  }

  const flight = metrics.find((m) => m.id === 'flight')
  const missing = CHIPS.filter(([k]) => phases[k] === null && (k === 'takeoff' || k === 'landing')).map(([, name]) => name)
  const top = feedback[0]
  return (
    <div className="space-y-4">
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
            {[0.25, 1].map((s) => (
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
          {sel ? `‘${CHIPS.find((c) => c[0] === sel)![1]}’을 고른 채 ◀ ▶를 누르면 그 순간을 옮겨 다시 계산해요.` : '칩을 누르면 그 순간으로 가요. 자동으로 찾은 순간이 틀리면 칩을 고르고 ◀ ▶로 옮겨요.'}
        </p>
      </section>

      <section className="card space-y-2 border-2 border-[var(--color-brand)]">
        <p className="card-title">이번엔 이것 하나!</p>
        {top ? (
          <>
            <p className="text-2xl font-extrabold leading-snug">{top.say}</p>
            <p className="hint">{top.why}</p>
            {feedback[1] && <p className="text-[0.95rem] text-ink-2">다음에: {feedback[1].say}</p>}
          </>
        ) : (
          <>
            <p className="text-lg font-bold">고칠 점을 고르지 않았어요</p>
            <p className="hint">[기준 정하기]에 목표를 넣으면 고칠 점을 골라 줘요.</p>
          </>
        )}
        <p className="text-lg font-bold tabular-nums">
          체공 {flight ? valueText(flight) : '—'}
        </p>
        {series.fps < 50 && <p className="hint">초당 {Math.round(series.fps)}장면 영상이에요. 60fps로 찍으면 순간을 더 정확히 찾아요.</p>}
      </section>

      <Collapse title="측정값 표" sub="옆에서 찍은 영상의 2차원 각도예요. 카메라가 비스듬하면 값이 달라져요.">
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
      </Collapse>

      <div className="flex gap-2">
        <button type="button" className="btn btn-ghost flex-1" onClick={saveFrame}>
          <Icon name="download" /> 장면 저장
        </button>
        <button type="button" className="btn btn-primary flex-1" onClick={onNext}>
          다음 시도 찍기
        </button>
      </div>
    </div>
  )
}
