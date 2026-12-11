import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { describe, expect, it } from 'vitest'
import { analyzeVideo, snapFps } from '../src/lib/poseDetect'

/** 30fps · 2초 영상 흉내. step = play() 뒤 다음 콜백까지 지나가는 장면 수 (1 = 보통, 30 = 화면이 느려 1초에 한 번) */
class FakeVideo extends EventTarget {
  duration = 2
  ended = false
  muted = false
  private t = 0
  private shown = 0
  private cb: VideoFrameRequestCallback | null = null
  constructor(private step: number) {
    super()
  }
  get currentTime() {
    return this.t
  }
  set currentTime(v: number) {
    this.t = Math.min(v, this.duration)
    setTimeout(() => this.dispatchEvent(new Event('seeked')))
  }
  requestVideoFrameCallback(cb: VideoFrameRequestCallback) {
    this.cb = cb
    return 1
  }
  pause() {}
  play() {
    setTimeout(() => {
      const frame = Math.round(this.t * 30) + this.step
      if (frame >= 60) {
        this.ended = true
        this.dispatchEvent(new Event('ended'))
        return
      }
      this.t = frame / 30
      this.shown += this.step
      const cb = this.cb
      this.cb = null
      cb?.(0, { mediaTime: this.t, presentedFrames: this.shown } as VideoFrameCallbackMetadata)
    })
    return Promise.resolve()
  }
}

function fakeLandmarker() {
  const stamps: number[] = []
  const lm = {
    detectForVideo: (_v: unknown, ms: number) => {
      stamps.push(ms)
      return { landmarks: [Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }))] }
    },
  }
  return { lm: lm as unknown as PoseLandmarker, stamps }
}

const run = (step: number) => {
  const { lm, stamps } = fakeLandmarker()
  const video = new FakeVideo(step) as unknown as HTMLVideoElement
  return analyzeVideo(video, lm, () => {}, new AbortController().signal).then((frames) => ({ frames, stamps }))
}

describe('analyzeVideo', () => {
  it('보통 화면: 장면을 하나도 건너뛰지 않는다', async () => {
    const { frames } = await run(1)
    expect(frames.length).toBeGreaterThanOrEqual(59)
  })
  it('화면이 느려 장면을 건너뛰면 장면마다 넘겨 다시 읽는다 (60장면, 시각 k/30)', async () => {
    const { frames, stamps } = await run(30)
    expect(frames.length).toBe(60)
    frames.forEach((f, k) => expect(f.t).toBeCloseTo(k / 30, 6))
    stamps.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(stamps[i]))
  })
})

describe('snapFps (건너뛴 장면 수로 어림한 fps → 흔한 값)', () => {
  it('어림값을 가까운 흔한 fps로', () => {
    expect([27.4, 28.7, 31.3, 29.97, 23.976, 58, 63, 118].map(snapFps)).toEqual([30, 30, 30, 30, 24, 60, 60, 120])
  })
})
