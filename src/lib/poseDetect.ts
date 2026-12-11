/**
 * 자세 분석: MediaPipe Pose Landmarker로 영상에서 몸 점 33개를 찾는다 (기기 안에서만).
 * 인식 파일은 앱과 같은 주소의 public/pose/ 사본(scripts/fetch-pose-models.mjs) — 구글 주소를 부르지 않는다.
 */
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import type { PoseFrame } from './poseSeries'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

export async function loadLandmarker(model: 'lite' | 'full'): Promise<PoseLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const files = await FilesetResolver.forVisionTasks(`${BASE}/pose/wasm`)
  const make = (delegate: 'GPU' | 'CPU') =>
    PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: `${BASE}/pose/models/pose_landmarker_${model}.task`, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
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
  const p = r.landmarks[0]
  return { t, pts: p ? p.map((q) => ({ x: q.x, y: q.y, v: q.visibility ?? 0 })) : null }
}
export const stampBase = (lm: PoseLandmarker) => (lastStamp.get(lm) ?? 0) + 1

/** 영상 전체를 장면마다 읽는다. 장면을 놓치지 않게 장면마다 멈추고 읽은 뒤 다시 재생 */
export function analyzeVideo(video: HTMLVideoElement, lm: PoseLandmarker, onProgress: (p: number) => void, signal: AbortSignal): Promise<PoseFrame[]> {
  const frames: PoseFrame[] = []
  const base = stampBase(lm)
  // shortcut: 길이를 모르는 영상(MediaRecorder webm)은 30초로 보고 진행 막대만 어림, 끝은 'ended'로 안다
  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 30
  video.muted = true
  return new Promise<PoseFrame[]>((resolve, reject) => {
    const stop = () => (video.pause(), reject(new DOMException('aborted', 'AbortError')))
    if (signal.aborted) return stop()
    signal.addEventListener('abort', stop, { once: true })
    const done = () => (signal.removeEventListener('abort', stop), resolve(frames))

    if (typeof video.requestVideoFrameCallback === 'function') {
      let last = -1
      const onFrame: VideoFrameRequestCallback = (_now, meta) => {
        if (signal.aborted) return
        video.pause()
        try {
          if (meta.mediaTime > last) {
            last = meta.mediaTime
            frames.push(detectAt(lm, video, meta.mediaTime, base))
            onProgress(Math.min(1, meta.mediaTime / dur))
          }
        } catch (e) {
          return reject(e)
        }
        if (video.ended) return done()
        video.requestVideoFrameCallback(onFrame)
        void video.play().catch(playFail)
      }
      // 장면마다 pause()를 부르므로 앞 play()가 끊겼다는 오류는 정상
      const playFail = (e: unknown) => (e instanceof DOMException && e.name === 'AbortError' ? undefined : reject(e))
      video.addEventListener('ended', done, { once: true })
      video.currentTime = 0
      video.requestVideoFrameCallback(onFrame)
      void video.play().catch(playFail)
      return
    }

    // requestVideoFrameCallback이 없는 브라우저: 1/30초씩 넘기며 읽기
    void (async () => {
      try {
        for (let t = 0; t < dur && !signal.aborted; t += 1 / 30) {
          await new Promise<void>((ok) => {
            video.addEventListener('seeked', () => ok(), { once: true })
            video.currentTime = t
          })
          frames.push(detectAt(lm, video, t, base))
          onProgress(t / dur)
        }
        if (!signal.aborted) done()
      } catch (e) {
        reject(e)
      }
    })()
  })
}
