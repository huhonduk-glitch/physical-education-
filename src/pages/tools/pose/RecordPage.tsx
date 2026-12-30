import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState } from 'react'
import Icon from '../../../components/Icon'
import { audioCtx, playCue } from '../../../lib/audio'
import { copyText } from '../../../lib/download'
import { analyzeVideo, fixDuration, loadLandmarker, once } from '../../../lib/poseDetect'
import { pickJumper } from '../../../lib/poseSeries'
import { runnerDetector, zigDetector } from '../../../lib/runDetect'
import { findBeep, lineSlant, lineX, runTimes, SLANT_WARN, type CourseLines, type RunTimes } from '../../../lib/runTimer'
import { sideSlant, sideSteps, SIDE_SLANT_WARN, type SideLines, type SideSteps } from '../../../lib/sideStep'
import { useWakeLock } from '../../../lib/wakeLock'
import { ZIG, zigPerson, zigzagTimes, type ZigForm, type ZigLines } from '../../../lib/zigzag'
import FrameView, { strokeFloorLine } from './FrameView'
import LineEditor, { LINE_COLOR, RUN_LINES, zigDefs } from './LineEditor'
import PoseHeader from './PoseHeader'
import SideResult, { LowPhoneNote, SIDE_LINES, SideTries, type SideTry } from './SideResult'

/**
 * 폰으로 기록 측정: 1단계 10m · 20m 왕복달리기 시간, 2단계 사이드스텝 횟수, 3단계 지그재그런 시간 (2026-12-27 지시서).
 * 찍은 뒤 분석한다. 영상 · 몸 점 · 기록은 이 화면 메모리에만 있고 저장 · 전송하지 않는다. /motion/에서도 같은 화면을 쓰므로 학생 자료를 읽지 않는다.
 */
type StartBy = 'line' | 'beep'
interface Course { kind: 'run' | 'side' | 'zig'; form: ZigForm; legM: number; trips: number; startBy: StartBy; gapM: number; limit: number }
/** frames = 아직 분석 전이면 빈 목록, watch = 왕복은 스톱워치 · 사이드스텝은 사람이 센 횟수 */
interface Attempt extends Course, SideTry {
  blob: Blob
  /** 녹화된 소리에서 찾은 신호음 시각 (startBy가 beep일 때만) */
  beep: number | null
  lines: CourseLines
  zig: ZigLines
  auto: RunTimes | null
  /** 교사가 장면을 보고 정한 시각 (자동 값보다 먼저) */
  fixes: (number | undefined)[]
}
type Mode = 'ready' | 'camera' | 'analyzing' | 'lines' | 'result'

const MAX_REC = 60 // 초 (20m × 4 + 준비)
const FIRST_LINES: CourseLines = { start: { near: { x: 0.25, y: 0.85 }, far: { x: 0.25, y: 0.7 } }, turn: { near: { x: 0.82, y: 0.85 }, far: { x: 0.78, y: 0.7 } } }

// 정면, 폰 높이 1.3m · 5m 앞에서 본 모양
const FIRST_SIDE: SideLines = { left: { near: { x: 0.24, y: 0.85 }, far: { x: 0.31, y: 0.72 } }, center: { near: { x: 0.5, y: 0.85 }, far: { x: 0.5, y: 0.72 } }, right: { near: { x: 0.76, y: 0.85 }, far: { x: 0.69, y: 0.72 } } }
const cone = (x: number, y: number) => ({ near: { x, y }, far: { x, y } })
// 출발선 연장선 위에서 본 모양
const ZIG_START = { near: { x: 0.2, y: 0.85 }, far: { x: 0.2, y: 0.7 } }
const FIRST_ZIG: Record<ZigForm, ZigLines> = {
  A: { start: ZIG_START, a: cone(0.8, 0.76), b: cone(0.3, 0.62), c: cone(0.68, 0.62), d: cone(0, 0), e: cone(0, 0) },
  B: { start: ZIG_START, a: cone(0.48, 0.66), b: cone(0.25, 0.6), c: cone(0.68, 0.6), d: cone(0.85, 0.76), e: cone(0.25, 0.76) },
}
const analyzed = (a: Attempt) => (a.kind === 'side' ? a.sideAuto : a.auto) !== null

/** 구간 수 (출발부터 결승까지) */
const legsOf = (a: Course) => (a.kind === 'zig' ? ZIG[a.form].route.length + 1 : a.trips * 2)
const courseName = (a: Course) => (a.kind === 'zig' ? `지그재그런 ${a.form}형 ${Math.round(a.legM * ZIG[a.form].total)}m` : `${a.legM}m × ${a.trips * 2}`)
const marksOf = (a: Attempt) => Array.from({ length: legsOf(a) + 1 }, (_, k) => a.fixes[k] ?? a.auto?.marks[k] ?? null)
const totalOf = (m: (number | null)[]) => {
  const [s, f] = [m[0], m[m.length - 1]]
  return s !== null && f !== null && f > s ? f - s : null
}
const sec = (v: number | null) => (v === null ? '—' : v.toFixed(2))
const markName = (a: Attempt, k: number) => (k === 0 ? (a.startBy === 'beep' ? '신호음' : '출발') : k === legsOf(a) ? '결승' : a.kind === 'zig' ? `콘 ${ZIG[a.form].route[k - 1].toUpperCase()}` : `반환 ${k}`)

function compute(a: Attempt): RunTimes {
  const signal = a.startBy === 'beep' && a.beep !== null && { signalAt: a.beep }
  const r = a.kind === 'zig' ? zigzagTimes(a.frames, a.aspect, a.zig, { form: a.form, legM: a.legM, ...signal }) : runTimes(a.frames, a.aspect, a.lines, { legs: a.trips * 2, legM: a.legM, ...signal })
  if (a.startBy === 'beep' && a.beep === null) return { ...r, marks: [null, ...r.marks.slice(1)], problem: '녹화된 소리에서 앱 신호음을 찾지 못했어요. 폰 소리를 키우고 다시 찍거나, 출발 장면을 직접 정해 주세요.' }
  return r
}

function computeSide(a: Attempt): SideSteps {
  const byBeep = a.startBy === 'beep'
  const r = sideSteps(a.frames, a.aspect, a.side, { gapM: a.gapM, limit: a.limit, ...(byBeep && a.beep !== null && { startAt: a.beep }) })
  if (byBeep && a.beep === null) return { ...r, start: null, problem: '녹화된 소리에서 앱 신호음을 찾지 못했어요. 폰 소리를 키우고 다시 찍거나, 시작 장면을 직접 정해 주세요.' }
  return r
}
/** 분석하거나 선을 고친 뒤 다시 계산 — 교사가 고친 것은 처음으로 */
const result = (a: Attempt): Partial<Attempt> => (a.kind === 'side' ? { sideAuto: computeSide(a), flips: [], adds: [], checked: false } : { auto: compute(a), fixes: [] })

async function beepIn(blob: Blob): Promise<number | null> {
  try {
    const buf = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer())
    return findBeep(buf.getChannelData(0), buf.sampleRate)
  } catch {
    return null // 소리 없는 영상 · 브라우저가 못 읽는 형식
  }
}

function Choices<T extends string | number>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <div>
      <p className="mb-1 text-sm font-bold text-ink-2">{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map(([v, name]) => (
          <button key={v} type="button" className="chip" aria-pressed={value === v} onClick={() => onPick(v)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function RecordPage() {
  const [course, setCourse] = useState<Course>({ kind: 'run', form: 'A', legM: 10, trips: 2, startBy: 'line', gapM: 1.2, limit: 20 })
  const [mode, setMode] = useState<Mode>('ready')
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [cur, setCur] = useState(0)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [err, setErr] = useState('')
  const [recSec, setRecSec] = useState<number | null>(null)
  const [camInfo, setCamInfo] = useState('')
  const live = useRef<HTMLVideoElement>(null)
  const work = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const cues = useRef<(OscillatorNode | null)[]>([])
  const heavy = useRef<PoseLandmarker | null>(null)
  const abort = useRef<AbortController | null>(null)
  const urls = useRef<string[]>([])
  const left = useRef(false)
  useWakeLock(mode === 'camera' || mode === 'analyzing')

  const stopCamera = () => {
    stream.current?.getTracks().forEach((k) => k.stop())
    stream.current = null
  }
  const stopCues = () => {
    cues.current.forEach((c) => c?.stop())
    cues.current = []
  }
  // 화면을 나가면 카메라 · 영상 · 인식기를 모두 정리
  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
      abort.current?.abort()
      stopCues()
      stopCamera()
      urls.current.forEach((u) => URL.revokeObjectURL(u))
      heavy.current?.close()
      heavy.current = null
    }
  }, [])
  useEffect(() => {
    if (mode !== 'camera' || !live.current) return
    live.current.srcObject = stream.current
    void live.current.play().catch(() => undefined)
  }, [mode])

  const fail = (e: unknown, back: Mode) => {
    setMode(back)
    if (!(e instanceof DOMException && e.name === 'AbortError')) setErr(`분석하지 못했어요. (${e instanceof Error ? e.message : String(e)})`)
  }
  const openVideo = async (url: string) => {
    const v = work.current!
    v.src = url
    await Promise.race([once(v, 'loadedmetadata'), once(v, 'error').then(() => Promise.reject(new Error('이 브라우저가 읽지 못하는 영상 형식')))])
    await fixDuration(v)
    return v
  }

  /** 영상을 열고 선 맞추기로. 선으로 사람 크기를 알아야 멀리 있는 사람을 찾으므로 분석보다 먼저 맞춘다 */
  const open = async (blob: Blob) => {
    const url = URL.createObjectURL(blob)
    urls.current.push(url)
    setErr('')
    try {
      const v = await openVideo(url)
      const aspect = v.videoWidth / v.videoHeight || 1
      const done = attempts.filter((x) => x.frames.length)
      const prev = done[done.length - 1]
      const same = prev && Math.abs(prev.aspect - aspect) < 0.01 && prev.kind === course.kind && prev.form === course.form && prev.legM === course.legM && prev.gapM === course.gapM
      setAttempts([...done, { ...course, id: Date.now(), blob, url, frames: [], aspect, fps: 0, beep: null, lines: same ? prev.lines : FIRST_LINES, side: same ? prev.side : FIRST_SIDE, zig: same ? prev.zig : FIRST_ZIG[course.form], auto: null, sideAuto: null, fixes: [], flips: [], adds: [], checked: false, watch: '' }])
      setCur(done.length)
      setMode('lines')
    } catch (e) {
      fail(e, 'ready')
    }
  }

  const analyze = async (x: Attempt) => {
    const person = zigPerson(x.form, x.zig, x.aspect, x.legM)
    if (x.kind === 'zig' && !person) return setErr('콘 자리를 다시 봐 주세요. 가까운 줄과 먼 줄의 콘, 출발선 쪽과 반대쪽 콘이 뒤바뀌면 재지 못해요.')
    setMode('analyzing')
    setErr('')
    setProgress(0)
    const ctrl = new AbortController()
    abort.current = ctrl
    try {
      if (!heavy.current) {
        setStatus('정밀 인식 파일 받는 중… (처음 한 번, 약 46 MB)')
        heavy.current = await loadLandmarker('heavy', 1, 'IMAGE')
      }
      setStatus('한 장면씩 몸 자리를 찾는 중… 영상보다 오래 걸려요')
      const v = await openVideo(x.url)
      const beep = x.startBy === 'beep' ? await beepIn(x.blob) : null
      // 카메라 흔들림 보정은 쓰지 않는다: 장면마다 조금씩 쌓인 오차가 고정한 선과 어긋난다 (폰 고정이 조건)
      const c = x.side.center
      const read = x.kind === 'side' ? runnerDetector(heavy.current, { start: x.side.left, turn: x.side.right }, x.aspect, 2 * x.gapM, (c.near.x + c.far.x) / 2) : x.kind === 'zig' ? zigDetector(heavy.current, x.form, x.zig, x.aspect, person!) : runnerDetector(heavy.current, x.lines, x.aspect, x.legM)
      const frames = pickJumper(await analyzeVideo(v, heavy.current, setProgress, ctrl.signal, read))
      const next: Attempt = { ...x, frames, beep, fps: frames.length > 1 ? (frames.length - 1) / (frames[frames.length - 1].t - frames[0].t) : 0 }
      setAttempts((xs) => xs.map((y) => (y.id === x.id ? { ...next, ...result(next) } : y)))
      setMode('result')
    } catch (e) {
      fail(e, 'lines')
    }
  }

  const startCamera = async () => {
    setErr('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', frameRate: { ideal: 60 }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        // 울림 제거가 켜져 있으면 폰이 자기 신호음을 지운다
        audio: course.startBy === 'beep' && { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      const s = stream.current.getVideoTracks()[0]?.getSettings()
      setCamInfo(s ? `${s.width ?? '?'} × ${s.height ?? '?'} · ${Math.round(s.frameRate ?? 0)}fps` : '')
      setMode('camera')
    } catch {
      setErr(`카메라${course.startBy === 'beep' ? ' · 마이크' : ''}를 켜지 못했어요. 브라우저 권한을 확인하거나 [찍어 둔 영상 고르기]를 써 주세요.`)
    }
  }

  const startRec = () => {
    if (!stream.current || typeof MediaRecorder === 'undefined') return setErr('이 브라우저는 앱에서 찍기를 지원하지 않아요. 폰 카메라로 찍은 뒤 [찍어 둔 영상 고르기]를 써 주세요.')
    const type = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((k) => MediaRecorder.isTypeSupported(k))
    const r = new MediaRecorder(stream.current, { ...(type && { mimeType: type }), videoBitsPerSecond: 12_000_000 })
    const chunks: Blob[] = []
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    r.onstop = () => {
      stopCues()
      setRecSec(null)
      stopCamera()
      if (!left.current) void open(new Blob(chunks, { type: r.mimeType }))
    }
    rec.current = r
    r.start()
    let maxRec = MAX_REC
    if (course.startBy === 'beep') {
      // 미리 알고 출발하지 못하게 3~5초 사이 아무 때나
      const c = audioCtx()
      const wait = 3 + Math.random() * 2
      if (c) cues.current = [playCue('long', c.currentTime + wait)]
      if (c && course.kind === 'side') {
        cues.current.push(playCue('long', c.currentTime + wait + course.limit)) // 끝나는 소리
        maxRec = Math.ceil(wait + course.limit + 2)
      }
    }
    const t0 = Date.now()
    setRecSec(0)
    const tick = window.setInterval(() => {
      if (r.state !== 'recording') return window.clearInterval(tick)
      const s = Math.floor((Date.now() - t0) / 1000)
      setRecSec(s)
      if (s >= maxRec) (window.clearInterval(tick), r.stop())
    }, 250)
  }

  const a = attempts[cur]
  const side = course.kind === 'side'
  const zig = course.kind === 'zig'
  const patch = (p: Partial<Attempt>) => setAttempts((xs) => xs.map((x, k) => (k === cur ? { ...x, ...p } : x)))
  const trips = (c: Course, set: (p: Partial<Course>) => void) => (
    <Choices label={`왕복 횟수 (총 ${c.legM * c.trips * 2}m)`} value={c.trips} options={[1, 2, 3, 4].map((n) => [n, `${n}번`])} onPick={(v) => set({ trips: v })} />
  )

  const T = a?.kind === 'side' ? SideTries : Tries

  return (
    <>
      <PoseHeader title="폰으로 기록 측정" sub="왕복 · 사이드스텝 · 지그재그 (시험 중)" home />
      <div className="page space-y-4 pb-10">
        <video ref={work} className="pointer-events-none fixed top-0 left-0 h-px w-px opacity-0" playsInline muted aria-hidden />
        <section className="rounded-2xl bg-fill px-4 py-3 text-[0.9rem] text-ink-2">
          <p className="font-bold text-ink">🔒 영상은 이 기기 안에서만 분석하고 저장하지 않아요</p>
          <p>이 화면을 나가면 영상과 기록이 지워져요. 학생 촬영은 학교 지침과 학생 동의를 따라 주세요.</p>
          <p className="mt-1 font-bold text-ink">연습 · 수업용이에요. 공식 기록이 아니며 계측기 · 스톱워치가 우선이에요.</p>
        </section>
        {err && <p className="rounded-xl bg-danger-light px-3 py-2 text-sm font-bold text-danger" role="alert">{err}</p>}

        {mode === 'ready' && (
          <>
            <section className="card space-y-3">
              <p className="card-title">무엇을 잴까요?</p>
              <Choices label="종목" value={course.kind} options={[['run', '왕복달리기'], ['side', '사이드스텝'], ['zig', '지그재그런']]} onPick={(kind) => setCourse((c) => ({ ...c, kind, form: 'A', legM: 10 }))} />
              {side ? (
                <>
                  <Choices label="선 간격" value={course.gapM} options={[[1, '100cm'], [1.2, '120cm']]} onPick={(gapM) => setCourse((c) => ({ ...c, gapM }))} />
                  <Choices label="제한 시간" value={course.limit} options={[[10, '10초'], [20, '20초'], [30, '30초']]} onPick={(limit) => setCourse((c) => ({ ...c, limit }))} />
                </>
              ) : zig ? (
                <>
                  <Choices label="코스" value={course.form} options={[['A', 'A형 Z자 (콘 3개)'], ['B', 'B형 직사각형 (콘 5개 · 2바퀴)']]} onPick={(form) => setCourse((c) => ({ ...c, form, legM: form === 'A' ? 10 : 15 }))} />
                  {course.form === 'A' && <Choices label={`콘 사이 거리 (총 ${course.legM * 6}m)`} value={course.legM} options={[[5, '5m'], [10, '10m']]} onPick={(legM) => setCourse((c) => ({ ...c, legM }))} />}
                </>
              ) : (
                <>
                  <Choices label="구간 거리" value={course.legM} options={[[10, '10m'], [20, '20m']]} onPick={(legM) => setCourse((c) => ({ ...c, legM }))} />
                  {trips(course, (p) => setCourse((c) => ({ ...c, ...p })))}
                </>
              )}
              <Choices label="시작 기준" value={course.startBy} options={[['line', side ? '움직이기 시작한 때부터' : '출발선을 지날 때부터'], ['beep', '신호음부터']]} onPick={(startBy) => setCourse((c) => ({ ...c, startBy }))} />
              {side && <p className="hint">예: 경북대 방식 — 120cm · 20초. 중앙에서 시작해 옆 선을 넘으면 1회, 다시 중앙선을 넘으면 1회. 밟기만 하면 세지 않아요. 학교마다 다를 수 있으니 요강을 확인하세요.</p>}
              {zig && (
                <p className="hint">
                  {course.form === 'A'
                    ? '예: 경북대 방식 — 10m 직선 3개를 45°로 꺾은 Z자. 출발선 → A → B → C → B → A → 출발선.'
                    : '예: 고려대 방식 — 가로 15m × 세로 8m의 네 귀퉁이와 가운데에 콘. 출발선 → A(가운데) → B → C → A → D → E(출발선 옆)를 두 바퀴 돌아 출발선까지.'}{' '}
                  코스는 대학마다 다르니 요강을 확인하세요. 콘을 바르게 감아 돌았는지는 앱이 판정하지 않아요.
                </p>
              )}
              <p className="hint">
                {course.startBy === 'beep'
                  ? `녹화를 시작하고 3~5초 사이에 폰이 삐 소리를 내요${side ? `. ${course.limit}초 뒤 끝나는 소리도 나고 녹화가 저절로 멈춰요` : ''}. 녹화된 소리에서 삐가 시작된 때부터 ${side ? '세요' : '재므로 반응 시간이 들어가요'}. 마이크 권한이 필요해요.`
                  : side
                    ? '제한 시간은 앱이 계산해요. 끝나는 소리가 없으니 제한 시간보다 2초 넘게 더 움직이게 해 주세요.'
                    : zig ? '출발선 1m 뒤에서 스스로 출발하고, 몸통이 출발선을 지날 때부터 다시 지날 때까지 재요. 기준이 다른 기록과는 비교하지 마세요.' : '예: 강남대 방식 — 출발선 1m 뒤에서 스스로 출발하고, 몸통이 출발선을 지날 때부터 재요. 기준이 다른 기록과는 비교하지 마세요.'}
              </p>
            </section>
            <section className="card space-y-3">
              <p className="card-title">이렇게 찍어요</p>
              {side ? (
                <ol className="list-decimal space-y-1 pl-5 text-[0.95rem]">
                  <li>바닥에 선 3개를 <b>{Math.round(course.gapM * 100)}cm 간격</b>으로, <b>1m 넘게</b> 나란히 붙여요 (선 가운데에서 가운데까지)</li>
                  <li>폰은 <b>가운데 선을 앞으로 늘인 줄 위</b>, 선에서 <b>4~5m</b> 떨어진 곳에 <b>1m 넘는 높이</b>로 가로로 세워 고정해요. 선 3개와 바깥 1m가 모두 보이게 해요</li>
                  <li>학생은 가운데 선을 두 발 사이에 두고 <b>폰을 보고</b> 서요</li>
                  <li>한 명씩, 머리부터 발끝까지 보이게. 앞을 지나가는 사람이 없게 해요</li>
                  <li><b>60fps 일반 촬영</b>으로. <b>슬로모션 영상은 시간이 늘어나 못 써요</b></li>
                </ol>
              ) : zig ? (
                <ol className="list-decimal space-y-1 pl-5 text-[0.95rem]">
                  {course.form === 'A' ? (
                    <li>출발선을 바닥에 <b>1m 넘게</b> 붙이고, 콘 A · B · C를 {course.legM}m 간격 Z자로 놓아요. <b>A는 폰에서 가까운 줄, B와 C는 먼 줄</b>이에요</li>
                  ) : (
                    <li>콘 5개를 가로 15m × 세로 8m로 놓고, <b>폰에서 가까운 15m 줄</b>의 한쪽 끝 콘(E) 옆에 출발선을 <b>1m 넘게</b> 세로로 붙여요</li>
                  )}
                  <li>폰은 <b>출발선을 옆으로 늘인 줄 위</b>, 가까운 줄에서 <b>{course.form === 'A' ? course.legM : 13}m쯤</b> 떨어진 곳에 <b>1m 넘는 높이</b>로 가로로 세워 고정해요. 출발선 바깥 2m와 콘이 모두 보이게 코스 쪽으로 돌려요</li>
                  <li>출발은 출발선 <b>1m 뒤</b>에서, 끝은 결승선을 <b>2m 넘게</b> 지나 달린 뒤 멈춰요</li>
                  <li>한 명씩, 머리부터 발끝까지 보이게. 앞을 지나가는 사람이 없게 해요</li>
                  <li><b>60fps 일반 촬영</b>으로. <b>슬로모션 영상은 시간이 늘어나 못 써요</b></li>
                </ol>
              ) : (
              <ol className="list-decimal space-y-1 pl-5 text-[0.95rem]">
                <li>출발선과 반환선을 바닥에 <b>1m 넘게</b> 테이프로 붙여요 (화면에서 두 점을 맞춰요)</li>
                <li>폰은 <b>출발선을 옆으로 늘인 줄 위</b>, 코스에서 <b>{course.legM}m쯤</b> 떨어진 곳에 가로로 세워 고정해요. 두 선과 바깥 2m가 모두 보이게 코스 쪽으로 조금 돌려요. <b>코스 가운데에서 찍으면 선이 비스듬해져 기록이 틀려요</b></li>
                <li>출발은 출발선 <b>1m 뒤</b>에서, 끝은 결승선을 <b>2m 넘게</b> 지나 달린 뒤 멈춰요</li>
                <li>한 명씩, 머리부터 발끝까지 보이게. 앞을 지나가는 사람이 없게 해요</li>
                <li><b>60fps 일반 촬영</b>으로. <b>슬로모션 영상은 시간이 늘어나 못 써요</b></li>
              </ol>
              )}
              <button type="button" className="btn btn-primary w-full text-lg" onClick={() => void startCamera()}>
                <Icon name="play" /> 앱으로 찍기
              </button>
              {course.startBy === 'line' && (
                <label className="btn btn-ghost w-full cursor-pointer">
                  <Icon name="upload" /> 찍어 둔 영상 고르기
                  <input type="file" accept="video/*" className="sr-only" onChange={(e) => (e.target.files?.[0] && void open(e.target.files[0]), (e.target.value = ''))} />
                </label>
              )}
              {attempts.length > 0 && <button type="button" className="btn btn-ghost w-full" onClick={() => setMode(a && analyzed(a) ? 'result' : 'lines')}>지난 결과로 돌아가기</button>}
            </section>
          </>
        )}

        {mode === 'camera' && (
          <section className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl bg-black">
              <video ref={live} className="block w-full" playsInline muted />
              {recSec !== null && <span className="absolute top-2 left-2 rounded-full bg-danger px-2.5 py-1 text-sm font-bold text-white tabular-nums">● 녹화 {recSec}초</span>}
            </div>
            <p className="hint">{camInfo && `${camInfo}. `}{side ? '선 3개와 바깥 1m가' : zig ? '출발선 바깥 2m와 콘이' : '두 선과 바깥 2m가'} 모두 보이는지 확인하세요. 녹화 중에는 폰을 건드리지 마세요.</p>
            {recSec === null ? (
              <div className="flex gap-2">
                <button type="button" className="btn btn-ghost flex-1" onClick={() => (stopCamera(), setMode('ready'))}>취소</button>
                <button type="button" className="btn btn-primary flex-[2] text-lg" onClick={startRec}>녹화 시작</button>
              </div>
            ) : (
              <button type="button" className="btn btn-primary w-full text-lg" onClick={() => rec.current?.stop()}>녹화 끝내기</button>
            )}
          </section>
        )}

        {mode === 'analyzing' && (
          <section className="card space-y-3">
            <p className="card-title">{status}</p>
            <div className="h-3 overflow-hidden rounded-full bg-fill-2" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-[var(--color-brand)] transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <button type="button" className="btn btn-ghost w-full" onClick={() => abort.current?.abort()}>그만</button>
          </section>
        )}

        {mode === 'lines' && a && (
          <section className="card space-y-3">
            <p className="card-title">{a.kind === 'zig' ? '출발선과 콘에 맞춰 주세요' : '바닥 선에 맞춰 주세요'}</p>
            <p className="hint">점을 고르고 그림을 끌면 점이 따라 움직여요. 선의 가까운 끝과 먼 끝에 하나씩 놓아요.{a.kind === 'zig' && ' 콘은 바닥에 닿은 곳에 놓아요.'}{(a.kind === 'side' ? a.side !== FIRST_SIDE : a.kind === 'zig' ? a.zig !== FIRST_ZIG[a.form] : a.lines !== FIRST_LINES) && ' 폰을 옮기지 않았으면 지난 선을 그대로 쓰면 돼요.'}</p>
            {a.kind === 'side' ? (
              <>
                <LineEditor key={a.id} url={a.url} aspect={a.aspect} defs={SIDE_LINES} lines={a.side} onChange={(l) => patch({ side: l })} />
                {sideSlant(a.side, a.aspect) > SIDE_SLANT_WARN && <LowPhoneNote />}
              </>
            ) : a.kind === 'zig' ? (
              <>
                <LineEditor key={a.id} url={a.url} aspect={a.aspect} defs={zigDefs(a.form)} lines={a.zig} onChange={(l) => patch({ zig: l })} />
                {lineSlant(a.zig.start, a.aspect) > SLANT_WARN && <SlantNote />}
              </>
            ) : (
              <>
                <LineEditor key={a.id} url={a.url} aspect={a.aspect} defs={RUN_LINES} lines={a.lines} onChange={(lines) => patch({ lines })} />
                {lineSlant(a.lines.start, a.aspect) > SLANT_WARN && <SlantNote />}
                {trips(a, patch)}
              </>
            )}
            <button type="button" className="btn btn-primary w-full text-lg" onClick={() => (a.frames.length ? (patch(result(a)), setMode('result')) : void analyze(a))}>선 맞췄어요 · {a.kind === 'side' ? '횟수 세기' : '시간 재기'}</button>
          </section>
        )}

        {mode === 'result' && a && analyzed(a) && (
          <>
            {a.sideAuto && <SideResult key={a.id} a={a} auto={a.sideAuto} n={cur + 1} onPatch={patch} />}
            {a.auto && <Result key={a.id} a={a} auto={a.auto} n={cur + 1} onFix={(k, t) => { const fixes = [...a.fixes]; fixes[k] = t; patch({ fixes }) }} />}
            <div className="flex gap-2">
              <button type="button" className="btn btn-ghost flex-1" onClick={() => setMode('lines')}>선 다시 맞추기</button>
              <button type="button" className="btn btn-primary flex-1" onClick={() => setMode('ready')}>다음 기록 재기</button>
            </div>
            <T tries={attempts.map((x, k) => ({ ...x, k })).filter((x) => x.kind === a.kind)} cur={cur} onPick={(k) => (setCur(k), setMode(analyzed(attempts[k]) ? 'result' : 'lines'))} onWatch={(k, watch) => setAttempts((xs) => xs.map((x, i) => (i === k ? { ...x, watch } : x)))} />
          </>
        )}
      </div>
    </>
  )
}

const SlantNote = () => (
  <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">출발선이 비스듬해 보여요. 기록이 조금 틀릴 수 있으니 폰을 출발선을 옆으로 늘인 줄 위로 옮겨 주세요.</p>
)

function Result({ a, auto, n, onFix }: { a: Attempt; auto: RunTimes; n: number; onFix: (k: number, t: number | undefined) => void }) {
  const marks = marksOf(a)
  const total = totalOf(marks)
  const nearest = (t: number) => a.frames.reduce((b, f, i) => (Math.abs(f.t - t) < Math.abs(a.frames[b].t - t) ? i : b), 0)
  const [sel, setSel] = useState(marks.length - 1)
  const [fi, setFi] = useState(() => nearest(marks[marks.length - 1] ?? marks[0] ?? 0))
  const pick = (k: number) => {
    setSel(k)
    const t = marks[k]
    if (t !== null) setFi(nearest(t))
  }
  const draw = (ctx: CanvasRenderingContext2D) => {
    const { width, height } = ctx.canvas
    const g = auto.ground[fi]
    const isZig = a.kind === 'zig'
    if (isZig)
      for (const d of zigDefs(a.form).filter((q) => q.point)) {
        ctx.strokeStyle = d.color
        ctx.beginPath()
        ctx.arc(a.zig[d.key].near.x * width, a.zig[d.key].near.y * height, height / 50, 0, 2 * Math.PI)
        ctx.stroke()
      }
    for (const l of isZig ? (['start'] as const) : (['start', 'turn'] as const)) {
      const line = l === 'start' && isZig ? a.zig.start : a.lines[l]
      strokeFloorLine(ctx, line, LINE_COLOR[l])
      // 사람이 달리는 자리에서 선 위로 세운 기준 — 몸통이 여기를 지나는 때를 본다
      const x = g === undefined ? null : lineX(line, g)
      if (x !== null) {
        ctx.beginPath()
        ctx.moveTo(x * width, g * height)
        ctx.lineTo(x * width, (g - 0.4) * height)
        ctx.stroke()
      }
    }
  }

  return (
    <section className="card space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="card-title">{n}번째 · {courseName(a)}</p>
          <p className="hint">{a.startBy === 'beep' ? '신호음부터' : '출발선을 지날 때부터'} · 몸통이 결승선을 지날 때까지</p>
        </div>
        <p className="shrink-0 text-right whitespace-nowrap">
          <span className="text-4xl font-extrabold tabular-nums">{sec(total)}</span> 초
          {a.fixes.some((f) => f !== undefined) && <span className="hint block">직접 고친 값{auto.problem === null && ` · 자동 ${sec(totalOf(auto.marks))}`}</span>}
        </p>
      </div>
      {auto.problem && <p className="rounded-xl bg-danger-light px-3 py-2 text-sm font-bold text-danger" role="alert">{auto.problem}</p>}
      {auto.problem === null && lineSlant((a.kind === 'zig' ? a.zig : a.lines).start, a.aspect) > SLANT_WARN && <SlantNote />}
      {a.fps < 40 && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">1초에 {Math.round(a.fps)}장면만 읽었어요. 60fps로 찍으면 더 촘촘히 재요.</p>}

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="볼 장면">
        {marks.map((t, k) => (
          <button key={k} type="button" className="chip tabular-nums" aria-pressed={sel === k} onClick={() => pick(k)}>
            {markName(a, k)} {t === null ? '못 찾음' : k === 0 || marks[0] === null ? '' : `· ${(t - marks[0]).toFixed(2)}초`}
          </button>
        ))}
      </div>
      <FrameView
        a={a}
        fi={fi}
        onFrame={setFi}
        draw={draw}
        button={<button type="button" className="btn btn-primary flex-1" onClick={() => onFix(sel, a.frames[fi].t)}>이 장면을 ‘{markName(a, sel)}’으로</button>}
      />
      {a.fixes[sel] !== undefined && <button type="button" className="btn btn-ghost w-full" onClick={() => onFix(sel, undefined)}>‘{markName(a, sel)}’ 자동 값으로 되돌리기</button>}
      <p className="hint">
        장면 {a.frames[fi].t.toFixed(2)}초 · 하늘색 = 출발선(결승선), {a.kind === 'zig' ? '동그라미 = 콘(콘 시간은 참고값)' : '분홍 = 반환선'}. 몸통(어깨 · 엉덩이 가운데)이 세운 선을 지나는 장면인지 확인하세요. 목각 · 부저에 손이 닿았는지는 앱이 판정하지 않아요.
      </p>
      <p className="hint">사람을 놓친 장면 {(auto.lost * 100).toFixed(1)}%{a.frames[fi].pts ? '' : ' · 지금 장면도 놓친 장면이에요'}</p>
      <a className="btn btn-ghost w-full" href={a.url} download={`${a.kind === 'zig' ? '지그재그런' : '왕복달리기'}_${n}번째`}>
        <Icon name="download" /> 영상을 이 기기에 저장 (확인용)
      </a>
    </section>
  )
}

/** 정확도 확인용: 앱 자동 값 · 교사가 장면을 보고 고친 값 · 스톱워치를 나란히 */
function Tries({ tries: attempts, cur, onPick, onWatch }: { tries: (Attempt & { k: number })[]; cur: number; onPick: (k: number) => void; onWatch: (k: number, v: string) => void }) {
  const [copied, setCopied] = useState(false)
  const rows = attempts.map((a) => {
    const auto = a.auto && a.auto.problem === null ? totalOf(a.auto.marks) : null
    // 출발 · 결승을 둘 다 사람이 정했을 때만 '사람이 읽은 값'
    const start = a.fixes[0] ?? (a.startBy === 'beep' ? a.beep : null)
    const eye = totalOf([start, a.fixes[legsOf(a)] ?? null])
    return { auto, eye, diff: auto !== null && eye !== null ? auto - eye : null }
  })
  const copy = async () => {
    const head = ['번째', '코스', '시작 기준', '앱', '사람이 읽음', '차이', '스톱워치', '놓친 장면(%)', 'fps']
    const body = attempts.map((a, k) => [a.k + 1, courseName(a), a.startBy === 'beep' ? '신호음' : '출발선', sec(rows[k].auto), sec(rows[k].eye), sec(rows[k].diff), a.watch, a.auto ? (a.auto.lost * 100).toFixed(1) : '', Math.round(a.fps)])
    setCopied(await copyText([head, ...body].map((r) => r.join('\t')).join('\n')))
  }
  return (
    <section className="card space-y-2">
      <p className="card-title">잰 기록 비교</p>
      <div className="overflow-x-auto">
        <table className="w-full text-[0.95rem] tabular-nums">
          <thead>
            <tr className="text-left text-ink-2"><th className="py-1">번째</th><th>앱</th><th>사람이 읽음</th><th>차이</th><th>스톱워치</th></tr>
          </thead>
          <tbody>
            {attempts.map((a, k) => (
              <tr key={a.id} className={`border-t border-line ${a.k === cur ? 'bg-fill' : ''}`}>
                <td className="py-1.5"><button type="button" className="font-bold underline" onClick={() => onPick(a.k)}>{a.k + 1}번째</button></td>
                <td>{sec(rows[k].auto)}</td>
                <td>{sec(rows[k].eye)}</td>
                <td>{sec(rows[k].diff)}</td>
                <td><input className="field w-20" inputMode="decimal" aria-label={`${a.k + 1}번째 스톱워치`} value={a.watch} onChange={(e) => onWatch(a.k, e.target.value)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">출발과 결승 장면을 한 장면씩 넘겨 직접 정하면 ‘사람이 읽음’에 들어가요. 이 표도 화면을 나가면 지워져요.</p>
      <button type="button" className="btn btn-ghost w-full" onClick={() => void copy()}><Icon name="copy" /> {copied ? '복사했어요' : '표 복사 (구글 시트에 붙여넣기)'}</button>
    </section>
  )
}
