/**
 * 자세 분석: MediaPipe Pose Landmarker로 영상에서 몸 점 33개를 찾는다 (기기 안에서만).
 * 인식 파일은 앱과 같은 주소의 public/pose/ 사본(scripts/fetch-pose-models.mjs) — 구글 주소를 부르지 않는다.
 */
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { THUMB_H, THUMB_W } from './camMotion'
import type { PoseFrame } from './poseSeries'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

/** lite = 찍는 중 미리보기, heavy = 분석(가장 정밀, 30 MB). numPoses: 화면에 다른 사람이 있어도 뛴 사람을 고를 수 있게 여러 명 */
export async function loadLandmarker(model: 'lite' | 'full' | 'heavy', numPoses = 1, runningMode: 'VIDEO' | 'IMAGE' = 'VIDEO'): Promise<PoseLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const files = await FilesetResolver.forVisionTasks(`${BASE}/pose/wasm`)
  const make = (delegate: 'GPU' | 'CPU') =>
    PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${BASE}/pose/models/pose_landmarker_${model}.task`, delegate },
      runningMode,
      numPoses,
    })
  try {
    return await make('GPU')
  } catch {
    return make('CPU')
  }
}

// detectForVideo의 시각은 한 landmarker 안에서 늘 커져야 한다 → 영상을 다시 읽을 때는 이어서 센다
const lastStamp = new WeakMap<PoseLandmarker, number>()

/** 한 장면 읽기. ms는 이 landmarker에서 앞 장면보다 커야 한다 (stamp가 맞춰 줌) */
export function detectAt(lm: PoseLandmarker, src: HTMLVideoElement, t: number, base: number): PoseFrame {
  const ms = base + t * 1000
  const r = lm.detectForVideo(src, ms)
  lastStamp.set(lm, ms)
  const people = r.landmarks.map((p) => p.map((q) => ({ x: q.x, y: q.y, v: q.visibility ?? 0 })))
  return { t, pts: people[0] ?? null, ...(people.length > 1 && { people }), g: thumb(src) }
}
// 카메라 움직임 재기용 작은 흑백 그림 (camMotion.withCamera가 쓰고 버림)
let thumbCtx: CanvasRenderingContext2D | null | undefined
function thumb(src: HTMLVideoElement): Uint8Array | undefined {
  if (typeof document === 'undefined') return undefined // 시험(노드)에는 그림이 없다
  if (thumbCtx === undefined) {
    const c = document.createElement('canvas')
    c.width = THUMB_W
    c.height = THUMB_H
    thumbCtx = c.getContext('2d', { willReadFrequently: true })
  }
  if (!thumbCtx) return undefined
  thumbCtx.drawImage(src, 0, 0, THUMB_W, THUMB_H)
  const d = thumbCtx.getImageData(0, 0, THUMB_W, THUMB_H).data
  const g = new Uint8Array(THUMB_W * THUMB_H)
  for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8
  return g
}

export const stampBase = (lm: PoseLandmarker) => (lastStamp.get(lm) ?? 0) + 1

const COMMON_FPS = [24, 25, 30, 50, 60, 120, 240]
/** 건너뛴 장면 수로 어림한 fps는 들쭉날쭉해(실제 30fps → 27~31) 가장 가까운 흔한 값으로 */
export const snapFps = (x: number) => COMMON_FPS.reduce((a, b) => (Math.abs(Math.log(b / x)) < Math.abs(Math.log(a / x)) ? b : a))

export const once = (el: EventTarget, ev: string) => new Promise<void>((ok) => el.addEventListener(ev, () => ok(), { once: true }))

/** MediaRecorder webm은 길이 정보가 없어(Infinity) 끝으로 한 번 보내 알아낸다 */
export async function fixDuration(v: HTMLVideoElement) {
  if (Number.isFinite(v.duration)) return
  const changed = once(v, 'durationchange')
  v.currentTime = 1e9
  await Promise.race([changed, new Promise((ok) => setTimeout(ok, 2000))])
  v.currentTime = 0
}

const seekTo = (video: HTMLVideoElement, t: number) =>
  new Promise<void>((ok) => {
    video.addEventListener('seeked', () => ok(), { once: true })
    video.currentTime = t
  })

/**
 * 영상 전체를 장면마다 읽는다. 재생하며 장면마다 멈추고 읽은 뒤 다시 재생한다.
 * read = 장면 하나 읽는 방법 (기본은 화면 전체, 기록 측정은 달리는 사람 둘레만).
 * 화면이 느려(절전 · 창이 가려짐) 장면을 건너뛰면 그 영상의 fps로 장면마다 넘겨 처음부터 다시 읽는다.
 */
export function analyzeVideo(video: HTMLVideoElement, lm: PoseLandmarker, onProgress: (p: number) => void, signal: AbortSignal, read: (v: HTMLVideoElement, t: number, base: number) => PoseFrame = (v, t, base) => detectAt(lm, v, t, base)): Promise<PoseFrame[]> {
  // shortcut: 길이를 모르는 영상(MediaRecorder webm)은 30초로 보고 진행 막대만 어림, 끝은 'ended'로 안다
  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 30
  video.muted = true
  return new Promise<PoseFrame[]>((resolve, reject) => {
    const stop = () => (video.pause(), reject(new DOMException('aborted', 'AbortError')))
    if (signal.aborted) return stop()
    signal.addEventListener('abort', stop, { once: true })
    const done = (frames: PoseFrame[]) => (signal.removeEventListener('abort', stop), resolve(frames))

    const bySeek = async (fps: number) => {
      const out: PoseFrame[] = []
      const base = stampBase(lm)
      try {
        for (let k = 0; k / fps < dur && !signal.aborted; k++) {
          await seekTo(video, (k + 0.5) / fps) // 장면 한가운데로 보내 앞뒤 장면과 헷갈리지 않게
          out.push(read(video, k / fps, base))
          onProgress(Math.min(1, k / fps / dur))
        }
        if (!signal.aborted) done(out)
      } catch (e) {
        reject(e)
      }
    }
    // shortcut: requestVideoFrameCallback이 없으면 fps를 몰라 30fps로 본다 (60fps 영상은 장면 절반만 읽음)
    if (typeof video.requestVideoFrameCallback !== 'function') return void bySeek(30)

    const frames: PoseFrame[] = []
    const base = stampBase(lm)
    let last = -1
    let prevShown = -1
    let prevT = 0
    let missed = 0
    const onEnded = () => done(frames)
    // 장면마다 pause()를 부르므로 앞 play()가 끊겼다는 오류는 정상
    const playFail = (e: unknown) => (e instanceof DOMException && e.name === 'AbortError' ? undefined : reject(e))
    const onFrame: VideoFrameRequestCallback = (_now, meta) => {
      if (signal.aborted) return
      video.pause()
      missed += prevShown < 0 ? Math.max(0, meta.presentedFrames - 3) : meta.presentedFrames - prevShown - 1
      if (missed > 3) {
        video.removeEventListener('ended', onEnded)
        const fps = prevShown < 0 ? meta.presentedFrames / meta.mediaTime : (meta.presentedFrames - prevShown) / (meta.mediaTime - prevT)
        return void bySeek(fps > 0 && Number.isFinite(fps) ? snapFps(fps) : 30)
      }
      prevShown = meta.presentedFrames
      prevT = meta.mediaTime
      try {
        if (meta.mediaTime > last) {
          last = meta.mediaTime
          frames.push(read(video, meta.mediaTime, base))
          onProgress(Math.min(1, meta.mediaTime / dur))
        }
      } catch (e) {
        return reject(e)
      }
      if (video.ended) return onEnded()
      video.requestVideoFrameCallback(onFrame)
      void video.play().catch(playFail)
    }
    video.addEventListener('ended', onEnded, { once: true })
    video.currentTime = 0
    video.requestVideoFrameCallback(onFrame)
    void video.play().catch(playFail)
  })
}
