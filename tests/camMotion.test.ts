import { describe, expect, it } from 'vitest'
import { bgShift, cameraPath, THUMB_H, THUMB_W, withCamera } from '../src/lib/camMotion'
import { buildSeries } from '../src/lib/poseSeries'
import { synthJump } from './fixtures/sljumpSynth'

// 무늬 있는 배경을 (dx, dy) 칸만큼 민 작은 그림
function scene(dx: number, dy: number) {
  const g = new Uint8Array(THUMB_W * THUMB_H)
  for (let y = 0; y < THUMB_H; y++)
    for (let x = 0; x < THUMB_W; x++) {
      const [u, v] = [x - dx, y - dy]
      g[y * THUMB_W + x] = (Math.sin(u * 0.37) * 60 + Math.cos(v * 0.51) * 50 + Math.sin((u + v) * 0.13) * 40 + 128) | 0
    }
  return g
}

describe('카메라 움직임', () => {
  it('배경이 민 만큼을 찾는다', () => {
    const r = bgShift(scene(0, 0), scene(4, -2), () => false)
    expect(r.dx * THUMB_W).toBeCloseTo(4, 0)
    expect(r.dy * THUMB_H).toBeCloseTo(-2, 0)
  })
  it('장면마다 민 양을 더한다', () => {
    expect(cameraPath([{ dx: 0, dy: 0 }, { dx: 0.01, dy: 0 }, { dx: 0.02, dy: 0.01 }]).at(-1)).toEqual({ x: 0.03, y: 0.01 })
  })
  it('카메라가 따라가도 실제 몸 자리는 그대로 (buildSeries가 bg를 뺀다)', () => {
    const j = synthJump({ fps: 30 })
    const pan = j.frames.map((f, i) => {
      const s = i * 0.002 // 카메라가 왼쪽으로 가서 배경 · 사람이 화면에서 오른쪽으로 밀림
      return { ...f, pts: f.pts && f.pts.map((q) => ({ ...q, x: q.x + s })), bg: { x: s, y: 0 } }
    })
    const a = buildSeries(j.frames, 1)!
    const b = buildSeries(pan, 1)!
    expect(Math.abs(b.j.hip.at(-1)!.x - a.j.hip.at(-1)!.x)).toBeLessThan(1e-6)
  })
  it('그림이 없으면 밀림 0, 작은 그림은 버린다', () => {
    const out = withCamera([{ t: 0, pts: null, g: scene(0, 0) }, { t: 1, pts: null }])
    expect(out.map((f) => f.bg)).toEqual([{ x: 0, y: 0 }, { x: 0, y: 0 }])
    expect(out.some((f) => 'g' in f)).toBe(false)
  })
})
