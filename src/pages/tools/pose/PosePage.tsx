import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState } from 'react'
import Collapse from '../../../components/Collapse'
import Icon from '../../../components/Icon'
import PageHeader from '../../../components/PageHeader'
import { withCamera } from '../../../lib/camMotion'
import { analyzeVideo, loadLandmarker } from '../../../lib/poseDetect'
import { buildSeries, pickJumper, shoulderSpread, type PoseFrame } from '../../../lib/poseSeries'
import { findPhases, measure } from '../../../lib/sljump'
import { metricIds, REP_KINDS, targetKey, type RepKind } from '../../../lib/reps'
import { guessKind, KIND_NAME, type AutoKind } from '../../../lib/motionAuto'
import GeneralResult from './GeneralResult'
import ShuttleResult from './ShuttleResult'
import { useWakeLock } from '../../../lib/wakeLock'
import { db } from '../../../db/db'
import { useApp } from '../../../state/AppContext'
import { SourceCard, useToolPeople, type ToolPerson } from '../common'
import { STANDALONE } from '../../../lib/standalone'
import PoseResult, { valueText } from './PoseResult'
import RepResult from './RepResult'
import { drawSkeleton } from './skeleton'
import TargetsSheet from './TargetsSheet'

type Kind = AutoKind
type Pick = Kind | 'auto'
/** 고르는 칩: 자동(종목 상관없이) → 체대입시 실기 → 보강훈련 → 그 밖 (2026-12-21 교사 '입시 종목 · 보강훈련 먼저'). 일반 동작은 결과 화면에서만 바꿔 고름 */
const PICKS: Pick[] = ['auto', 'sljump', 'shuttle10', 'zigzag', 'mball', 'squat', 'deadlift', 'pushup', 'kneePushup', 'throw']
const kindLabel = (k: Pick) => (k === 'auto' ? '자동 (종목 상관없이)' : KIND_NAME[k])
const isRep = (k: Pick): k is RepKind => k === 'squat' || k === 'deadlift' || k === 'pushup' || k === 'kneePushup'

interface Attempt { id: number; kind: Kind; auto: boolean; guessed: Kind; name: string; label: string; url: string; frames: PoseFrame[]; aspect: number; cm: string }
type Mode = 'ready' | 'camera' | 'analyzing' | 'result'
const MAX_REC = 10 // 초

const once = (el: EventTarget, ev: string) => new Promise<void>((ok) => el.addEventListener(ev, () => ok(), { once: true }))

/** MediaRecorder webm은 길이 정보가 없어(Infinity) 끝으로 한 번 보내 알아낸다 */
async function fixDuration(v: HTMLVideoElement) {
  if (Number.isFinite(v.duration)) return
  const changed = once(v, 'durationchange')
  v.currentTime = 1e9
  await Promise.race([changed, new Promise((ok) => setTimeout(ok, 2000))])
  v.currentTime = 0
}

/** 자동으로 찾은 순간 기준 요약 (같은 날 시도 비교 표) */
function summary(a: Attempt) {
  const s = buildSeries(a.frames, a.aspect)
  if (!s) return null
  const m = measure(s, findPhases(s))
  return (id: string) => {
    const x = m.find((q) => q.id === id)
    return x ? valueText(x) : '—'
  }
}

/** 누구를 찍나요(선택): 수업반 학생을 고르면 PAPS 신장으로 키를 채운다. 따로 연 페이지(/motion/)에는 학생 명렬이 없어 그리지 않는다 */
function WhoPicker({ onPerson, onHeight }: { onPerson: (p: ToolPerson | undefined) => void; onHeight: (cm: string) => void }) {
  const t = useToolPeople()
  const [who, setWho] = useState('')
  const person = t.source === 'group' ? t.people.find((p) => p.id === who) : undefined
  useEffect(() => {
    onPerson(person)
  }, [person, onPerson])
  useEffect(() => {
    if (!who) return
    void db.papsResults.where('[studentId+eventId]').equals([who, 'height']).toArray().then((rs) => {
      const last = rs.filter((r) => typeof r.value === 'number').sort((a, b) => (a.measuredAt < b.measuredAt ? 1 : -1))[0]
      if (last) onHeight(String(last.value))
    })
  }, [who, onHeight])
  return (
    <Collapse title="누구를 찍나요? (선택)" sub={person ? person.name : '고르지 않아도 돼요'}>
      <div className="space-y-3">
        <SourceCard t={t} />
        {t.source === 'group' && (
          <select className="field bg-white" value={who} onChange={(e) => setWho(e.target.value)} aria-label="학생">
            <option value="">고르지 않음</option>
            {t.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.no} {p.name}
              </option>
            ))}
          </select>
        )}
      </div>
    </Collapse>
  )
}

export default function PosePage() {
  const { settings, updateSettings } = useApp()
  const [person, setPerson] = useState<ToolPerson | undefined>()
  const [kind, setKind] = useState<Pick>('auto')
  const [name, setName] = useState('') // 종목 · 동작 이름 (선택, 이 화면에만)
  const [mode, setMode] = useState<Mode>('ready')
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [cur, setCur] = useState(0)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [err, setErr] = useState('')
  const [recSec, setRecSec] = useState<number | null>(null)
  const [targetsOpen, setTargetsOpen] = useState(false)
  const [height, setHeight] = useState('') // 학생 키(cm): 이 화면 메모리에만, 학생을 고르면 PAPS 신장으로 채움
  const live = useRef<HTMLVideoElement>(null)
  const liveCanvas = useRef<HTMLCanvasElement>(null)
  const work = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const lite = useRef<PoseLandmarker | null>(null)
  const full = useRef<PoseLandmarker | null>(null)
  const abort = useRef<AbortController | null>(null)
  const urls = useRef<string[]>([])
  useWakeLock(mode === 'camera' || mode === 'analyzing')

  const stopCamera = () => {
    stream.current?.getTracks().forEach((k) => k.stop())
    stream.current = null
  }
  // 화면을 나가면 카메라 · 영상 · 인식기를 모두 정리 (영상과 몸 점은 저장하지 않음)
  useEffect(
    () => () => {
      abort.current?.abort()
      stopCamera()
      urls.current.forEach((u) => URL.revokeObjectURL(u))
      lite.current?.close()
      full.current?.close()
    },
    [],
  )

  const nextLabel = () => `${person ? `${person.no ? `${person.no} ` : ''}${person.name} · ` : ''}${name.trim() || (kind === 'auto' ? '영상' : kindLabel(kind))} ${attempts.length + 1}번째`

  const analyze = async (url: string) => {
    urls.current.push(url)
    setMode('analyzing')
    setErr('')
    setProgress(0)
    const ctrl = new AbortController()
    abort.current = ctrl
    try {
      const v = work.current!
      v.src = url
      await once(v, 'loadedmetadata')
      await fixDuration(v)
      if (!full.current) {
        setStatus('정밀 인식 파일 받는 중… (처음 한 번, 약 46 MB)')
        full.current = await loadLandmarker('heavy', 3)
      }
      setStatus('자세 분석 중… 관절 33곳의 움직임으로 각도 · 속도 · 단계를 계산하고 있어요')
      // 반복 운동은 제자리에서 위아래로 움직이므로 세로로 가장 많이 움직인 사람을 고른다
      const frames = pickJumper(withCamera(await analyzeVideo(v, full.current, setProgress, ctrl.signal)), kind === 'sljump' || kind === 'shuttle10' ? 'x' : isRep(kind) ? 'y' : 'xy')
      const aspect = v.videoWidth / v.videoHeight || 1
      // 자동이면 움직임 모양으로 동작 유형을 가린다 (종목 이름은 알아맞히지 않음 — 영상을 밖으로 보내야 해서)
      const s0 = kind === 'auto' ? buildSeries(frames, aspect) : null
      const guessed: Kind = kind !== 'auto' ? kind : s0 ? guessKind(s0) : 'general'
      const a: Attempt = { id: Date.now(), kind: guessed, auto: kind === 'auto', guessed, name: name.trim(), label: nextLabel(), url, frames, aspect: v.videoWidth / v.videoHeight || 1, cm: '' }
      setAttempts((xs) => [...xs, a])
      setCur(attempts.length)
      setMode('result')
    } catch (e) {
      setMode(attempts.length ? 'result' : 'ready')
      if (!(e instanceof DOMException && e.name === 'AbortError')) setErr(`분석하지 못했어요. (${e instanceof Error ? e.message : String(e)})`)
    }
  }

  const startCamera = async () => {
    setErr('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', frameRate: { ideal: 60 }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      setMode('camera')
    } catch {
      setErr('카메라를 켜지 못했어요. 브라우저의 카메라 권한을 확인하거나 [찍어 둔 영상 고르기]를 써 주세요.')
    }
  }

  // 카메라 화면 + 가벼운 인식기(lite)로 뼈대 미리보기 (자리 잡기용, 1초에 15번)
  useEffect(() => {
    if (mode !== 'camera') return
    const v = live.current!
    v.srcObject = stream.current
    void v.play()
    let raf = 0
    let lastAt = 0
    let stamp = 0
    if (!lite.current) void loadLandmarker('lite').then((lm) => (lite.current = lm)).catch(() => undefined)
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const c = liveCanvas.current
      const lm = lite.current
      if (!c || !lm || v.readyState < 2 || now - lastAt < 66) return
      lastAt = now
      c.width = v.videoWidth
      c.height = v.videoHeight
      stamp = Math.max(stamp + 1, now)
      const p = lm.detectForVideo(v, stamp).landmarks[0]
      if (p) drawSkeleton(c.getContext('2d')!, p.map((q) => ({ x: q.x, y: q.y, v: q.visibility ?? 0 })), c.width, c.height, 'r')
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode])

  const startRec = () => {
    if (!stream.current || typeof MediaRecorder === 'undefined') return setErr('이 브라우저는 앱에서 찍기를 지원하지 않아요. 폰 카메라로 찍은 뒤 [찍어 둔 영상 고르기]를 써 주세요.')
    const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((k) => MediaRecorder.isTypeSupported(k))
    const r = new MediaRecorder(stream.current, type ? { mimeType: type } : undefined)
    const chunks: Blob[] = []
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    r.onstop = () => {
      setRecSec(null)
      stopCamera()
      void analyze(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })))
    }
    rec.current = r
    r.start()
    const t0 = Date.now()
    setRecSec(0)
    const tick = window.setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000)
      if (r.state !== 'recording') return window.clearInterval(tick)
      setRecSec(s)
      if (s >= MAX_REC) (window.clearInterval(tick), r.stop())
    }, 250)
  }

  const a = attempts[cur]
  const tKind: Pick = mode === 'result' && a ? a.kind : kind
  const best = Math.max(...attempts.map((x) => Number(x.cm) || 0))
  return (
    <>
      {(() => {
        const sub = mode === 'result' && attempts[cur] ? attempts[cur].name || KIND_NAME[attempts[cur].kind] : kindLabel(kind)
        const right = (tKind === 'sljump' || isRep(tKind)) && (
          <button type="button" className="btn btn-ghost" onClick={() => setTargetsOpen(true)}>
            기준 정하기
          </button>
        )
        // 따로 연 페이지는 앱 메뉴(학생 자료를 읽음)가 없으니 간단한 머리만
        return STANDALONE ? (
          <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
            <div className="page flex items-center gap-2 py-3">
              <div className="min-w-0 flex-1">
                <h1 className="text-[1.35rem] font-extrabold">자세 분석</h1>
                <p className="truncate text-sm text-ink-2">{sub} · PE LOG</p>
              </div>
              {right}
            </div>
          </header>
        ) : (
          <PageHeader title="자세 분석" sub={sub} back right={right} />
        )
      })()}
      <div className="page space-y-4 pb-10">
        {/* 분석용 (보이지 않게만 둠 — display:none이면 일부 폰이 장면을 그리지 않음) */}
        <video ref={work} className="pointer-events-none fixed top-0 left-0 h-px w-px opacity-0" playsInline muted aria-hidden />

        <section className="rounded-2xl bg-fill px-4 py-3 text-[0.9rem] text-ink-2">
          <p className="font-bold text-ink">🔒 영상과 몸 점은 이 기기 메모리에만 있어요</p>
          <p>인식은 이 기기 안에서 하고 인터넷으로 보내지 않아요. 이 화면을 나가면 지워져요. 학생 촬영은 학교 지침과 학생 동의를 따라 주세요.</p>
        </section>

        {err && (
          <p className="rounded-xl bg-danger-light px-3 py-2 text-sm font-bold text-danger" role="alert">
            {err}
          </p>
        )}

        {mode === 'ready' && (
          <>
            {!STANDALONE && <WhoPicker onPerson={setPerson} onHeight={setHeight} />}
            <section className="card space-y-2">
              <p className="card-title">무엇을 분석할까요?</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="운동">
                {PICKS.map((k) => (
                  <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
                    {kindLabel(k)}
                  </button>
                ))}
              </div>
              {kind === 'auto' && <p className="hint">어떤 종목이든 올리면 움직임 모양으로 동작 유형을 가려요: 제자리멀리뛰기 · 10m 왕복달리기 · 스쿼트 · 데드리프트 · 팔굽혀펴기 · 던지기 · 치기(공 던지기 · 스윙 등) · 그 밖의 일반 동작. 지그재그런 · 메디신볼은 위 칩으로 골라 주세요. 종목 이름은 알아맞히지 않으니 아래에 적어 주면 제목과 AI 질문에 넣어요.</p>}
              {kind === 'shuttle10' && <p className="hint">왕복 횟수는 기관마다 달라서(예: 국민체력100은 10m 4회 왕복) 영상에서 방향을 바꾼 횟수로 세요. 구간 시간 · 방향 바꾸기마다 걸린 시간 · 낮춘 깊이 · 속도를 재요. 기록은 스톱워치가 우선이에요.</p>}
              {kind === 'zigzag' && <p className="hint">콘 배치는 대학마다 달라서(예: 전남대 — 가로 15m × 세로 8m 안 콘 5개) 엉덩이가 느려진 곳을 콘 돌기로 세요. 구간 시간 · 콘 돌기마다 걸린 시간 · 낮춘 깊이 · 무릎을 재요. 기록은 센서 · 스톱워치가 우선이에요.</p>}
              {kind === 'mball' && <p className="hint">서서 머리 위로 · 앉아서 가슴 앞으로 둘 다 돼요. 손이 가장 빠른 순간을 '놓는 순간'으로 어림해 손 속도 · 각도 · 높이 · 힘 이어짐을 재고, 요강 파울(머리보다 아래에서 던짐 · 발이 뜸 · 등이 떨어짐)을 참고로 보여 줘요. 공은 인식하지 못해요.</p>}
              {kind === 'throw' && <p className="hint">손이 가장 빠른 순간을 '놓는 순간'으로 어림해 손 속도 · 각도 · 높이와 엉덩이 → 어깨 → 팔꿈치 → 손목 힘 이어짐을 재요. 공은 인식하지 못해요.</p>}
              <input className="field w-full" placeholder="종목 · 동작 이름 (선택) 예: 사이드 스텝" value={name} onChange={(e) => setName(e.target.value)} aria-label="종목 · 동작 이름" />
              {isRep(kind) && <p className="hint">한 세트(3~10회)를 찍으면 회차를 저절로 세고, 회차마다 깊이 · 내려가고 올라오는 시간 · 몸 자세를 재서 앞 회차와 뒤 회차를 비교해요. PAPS 공식 판정이 아니에요.</p>}
            </section>
            <section className="card space-y-3">
              <p className="card-title">이렇게 찍어요</p>
              {kind === 'shuttle10' ? (
                <ol className="list-decimal space-y-1 pl-5 text-[0.95rem]">
                  <li>달리는 방향의 <b>옆</b>, 코스 가운데에서 <b>8~10 m</b> 떨어져서 — <b>코스 끝(출발선 뒤)에서 찍은 영상은 시간을 잴 수 없어요</b>(멀리 간 사람을 놓치고 결승선이 화면 밖이라)</li>
                  <li>폰을 <b>가로</b>로 세워 고정 — 출발선과 반환선이 모두 화면에 들어오게</li>
                  <li>머리부터 발끝까지 보이게, <b>60fps</b> 일반 촬영</li>
                  <li>같이 뛰는 사람 없이 한 명씩</li>
                </ol>
              ) : kind === 'zigzag' ? (
                <ol className="list-decimal space-y-1 pl-5 text-[0.95rem]">
                  <li>코스 <b>긴 쪽 옆</b>에서, 출발선과 콘이 <b>모두</b> 화면에 들어오게 멀리 떨어져서</li>
                  <li>폰을 <b>가로</b>로 세워 <b>고정</b>, <b>60fps</b> 일반 촬영</li>
                  <li>사람이 너무 작으면 몸을 놓쳐요 — 코스가 다 들어오는 가장 가까운 자리에서</li>
                  <li>같이 뛰는 사람 없이 한 명씩</li>
                </ol>
              ) : kind === 'auto' || kind === 'throw' || kind === 'mball' ? (
                <ol className="list-decimal space-y-1 pl-5 text-[0.95rem]">
                  <li>움직이는 방향의 <b>옆</b>에서, 폰을 세워 <b>고정</b></li>
                  <li>머리부터 발끝까지, 동작 내내 화면 안에 들어오게</li>
                  <li>빠른 동작(던지기 · 치기)은 <b>60fps</b>로 (슬로모션 말고)</li>
                  <li>다른 사람은 되도록 화면 밖으로 (같이 나오면 가장 많이 움직인 사람을 골라요)</li>
                </ol>
              ) : isRep(kind) ? (
                <ol className="list-decimal space-y-1 pl-5 text-[0.95rem]">
                  {REP_KINDS[kind].shoot.map((x) => <li key={x}>{x}</li>)}
                  <li>폰 카메라 일반 촬영(30~60fps), 다른 사람은 되도록 화면 밖으로</li>
                </ol>
              ) : (
              <ol className="list-decimal space-y-1 pl-5 text-[0.95rem]">
                <li>뛰는 방향의 <b>옆</b>에서, 3~4 m 떨어져서</li>
                <li>폰을 세워 <b>고정</b>하면 가장 정확해요 (손으로 따라 찍어도 배경으로 흔들림을 바로잡아요)</li>
                <li>머리부터 발끝, 구름선과 착지 자리까지 화면에 다 들어오게</li>
                <li>폰 카메라를 <b>60fps 일반 촬영</b>으로 (슬로모션 말고)</li>
                <li>다른 사람이 같이 나와도 뛰는 학생을 골라요 (뛰는 학생을 가리지 않게)</li>
              </ol>
              )}
              <p className="hint">폰 카메라 앱에서 60fps로 찍은 영상을 고르는 것이 가장 정확해요. [앱으로 찍기]는 기기에 따라 30fps로 찍힐 수 있어요.</p>
              <button type="button" className="btn btn-primary w-full text-lg" onClick={() => void startCamera()}>
                <Icon name="play" /> 앱으로 찍기
              </button>
              <label className="btn btn-ghost w-full cursor-pointer">
                <Icon name="upload" /> 찍어 둔 영상 고르기
                <input type="file" accept="video/*" className="sr-only" onChange={(e) => (e.target.files?.[0] && void analyze(URL.createObjectURL(e.target.files[0])), (e.target.value = ''))} />
              </label>
              {attempts.length > 0 && (
                <button type="button" className="btn btn-ghost w-full" onClick={() => setMode('result')}>
                  지난 결과로 돌아가기
                </button>
              )}
            </section>
          </>
        )}

        {mode === 'camera' && (
          <section className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl bg-black">
              <video ref={live} className="block w-full" playsInline muted />
              <canvas ref={liveCanvas} className="pointer-events-none absolute inset-0 h-full w-full" />
              {recSec !== null && <span className="absolute top-2 left-2 rounded-full bg-danger px-2.5 py-1 text-sm font-bold text-white tabular-nums">● 녹화 {recSec}초 / {MAX_REC}초</span>}
            </div>
            <p className="hint">뼈대가 머리부터 발끝까지 보이면 자리가 맞아요. 녹화는 {MAX_REC}초가 되면 저절로 멈춰요.</p>
            {recSec === null ? (
              <div className="flex gap-2">
                <button type="button" className="btn btn-ghost flex-1" onClick={() => (stopCamera(), setMode('ready'))}>
                  취소
                </button>
                <button type="button" className="btn btn-primary flex-[2] text-lg" onClick={startRec}>
                  녹화 시작
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-primary w-full text-lg" onClick={() => rec.current?.stop()}>
                녹화 끝내고 분석
              </button>
            )}
          </section>
        )}

        {mode === 'analyzing' && (
          <section className="card space-y-3">
            <p className="card-title">{status}</p>
            <div className="h-3 overflow-hidden rounded-full bg-fill-2" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-[var(--color-brand)] transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <button type="button" className="btn btn-ghost w-full" onClick={() => abort.current?.abort()}>
              그만
            </button>
          </section>
        )}

        {mode === 'result' && a && (
          <>
            <p className="font-bold">{a.label}</p>
            {(shoulderSpread(a.frames, a.aspect) ?? 0) > 0.5 && (
              <p className="rounded-2xl bg-amber-50 px-3 py-2.5 text-[0.92rem] text-amber-900">
                옆에서 찍지 않은 것 같아요(앞이나 뒤에서 찍음). 카메라 쪽으로 움직이는 부분은 화면에서 작게 보여 각도 · 속도 · 순간이 틀릴 수 있어요. 움직이는 방향의 옆에서 다시 찍어 주세요.
              </p>
            )}
            {a.auto && (
              <div className="rounded-2xl bg-fill px-3 py-2.5 text-[0.92rem]">
                <p>
                  자동으로 <b>‘{KIND_NAME[a.guessed]}’</b>(으)로 알아봤어요. 다르면 고르세요:
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="분석 방식 바꾸기">
                  {(Object.keys(KIND_NAME) as Kind[]).map((k) => (
                    <button key={k} type="button" className="chip" aria-pressed={a.kind === k} onClick={() => setAttempts((xs) => xs.map((y) => (y.id === a.id ? { ...y, kind: k } : y)))}>
                      {KIND_NAME[k]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {a.kind === 'shuttle10' ? (
              <ShuttleResult key={`${a.id}${a.kind}`} url={a.url} frames={a.frames} aspect={a.aspect} label={a.label} height={height} onHeight={setHeight} onNext={() => setMode('ready')} />
            ) : a.kind === 'zigzag' ? (
              <ShuttleResult key={`${a.id}${a.kind}`} kind="zigzag" url={a.url} frames={a.frames} aspect={a.aspect} label={a.label} height={height} onHeight={setHeight} onNext={() => setMode('ready')} />
            ) : a.kind === 'throw' || a.kind === 'mball' || a.kind === 'general' ? (
              <GeneralResult key={`${a.id}${a.kind}`} kind={a.kind} url={a.url} frames={a.frames} aspect={a.aspect} label={a.label} name={a.name} height={height} onHeight={setHeight} onNext={() => setMode('ready')} />
            ) : isRep(a.kind) ? (
              <RepResult key={`${a.id}${a.kind}`} kind={a.kind} url={a.url} frames={a.frames} aspect={a.aspect} targets={settings.repTargets ?? {}} label={a.label} onNext={() => (setKind(a.auto ? 'auto' : a.kind), setMode('ready'))} />
            ) : (
            <>
            <PoseResult key={`${a.id}${a.kind}`} url={a.url} frames={a.frames} aspect={a.aspect} targets={settings.poseTargets ?? {}} label={a.label} height={height} onHeight={setHeight} onNext={() => setMode('ready')} />
            <Collapse title="같은 날 시도 비교" sub={`${attempts.filter((x) => x.kind === 'sljump').length}번 찍음 · 줄자 기록을 넣으면 가장 먼 시도에 ★`} defaultOpen={attempts.filter((x) => x.kind === 'sljump').length > 1}>
              <table className="w-full text-[0.95rem]">
                <thead>
                  <tr className="text-left text-ink-2">
                    <th className="py-1">시도</th>
                    <th className="py-1">체공</th>
                    <th className="py-1">팔 뒤로</th>
                    <th className="py-1">기록(cm)</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((x, i) => {
                    if (x.kind !== 'sljump') return null
                    const f = summary(x)
                    return (
                      <tr key={x.id} className={`border-t border-line ${i === cur ? 'bg-fill' : ''}`}>
                        <td className="py-1.5">
                          <button type="button" className="text-left font-bold underline" onClick={() => setCur(i)}>
                            {best > 0 && Number(x.cm) === best && '★ '}
                            {x.label}
                          </button>
                        </td>
                        <td className="py-1.5 tabular-nums">{f ? f('flight') : '—'}</td>
                        <td className="py-1.5 tabular-nums">{f ? f('armBack') : '—'}</td>
                        <td className="py-1.5">
                          <input className="field w-20" inputMode="decimal" aria-label={`${x.label} 기록`} value={x.cm} onChange={(e) => setAttempts((xs) => xs.map((y) => (y.id === x.id ? { ...y, cm: e.target.value } : y)))} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="hint mt-2">표의 값은 자동으로 찾은 순간 기준이에요. 기록은 이 화면에만 있고 저장하지 않아요.</p>
            </Collapse>
            </>
            )}
          </>
        )}
      </div>
      {targetsOpen && (
        !isRep(tKind) ? tKind === 'sljump' && (
          <TargetsSheet
            targets={settings.poseTargets ?? {}}
            onClose={() => setTargetsOpen(false)}
            onSave={(pt) => void updateSettings({ poseTargets: pt }).then(() => setTargetsOpen(false))}
          />
        ) : (
          <TargetsSheet
            items={metricIds(tKind).map((id) => ({ id: targetKey(tKind, id), label: `${REP_KINDS[tKind].label} · ${REP_KINDS[tKind].metrics[id]!.label}`, unit: REP_KINDS[tKind].metrics[id]!.unit }))}
            targets={settings.repTargets ?? {}}
            onClose={() => setTargetsOpen(false)}
            // 다른 운동의 기준은 그대로 두고 이 운동 것만 바꾼다
            onSave={(pt) => void updateSettings({ repTargets: { ...Object.fromEntries(Object.entries(settings.repTargets ?? {}).filter(([k]) => !k.startsWith(`${tKind}.`))), ...pt } }).then(() => setTargetsOpen(false))}
          />
        )
      )}
    </>
  )
}
