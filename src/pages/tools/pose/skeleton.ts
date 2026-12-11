import { LM, type LmPt } from '../../../lib/poseSeries'

/** 몸 선 (얼굴 점 빼고). [왼쪽 번호, 오른쪽 번호] 짝은 같은 선 */
const BONES: [number, number][] = [
  [LM.lShoulder, LM.rShoulder], [LM.lHip, LM.rHip],
  [LM.lShoulder, LM.lElbow], [LM.lElbow, LM.lWrist], [LM.lShoulder, LM.lHip], [LM.lHip, LM.lKnee], [LM.lKnee, LM.lAnkle], [LM.lAnkle, LM.lHeel], [LM.lHeel, LM.lToe], [LM.lAnkle, LM.lToe],
  [LM.rShoulder, LM.rElbow], [LM.rElbow, LM.rWrist], [LM.rShoulder, LM.rHip], [LM.rHip, LM.rKnee], [LM.rKnee, LM.rAnkle], [LM.rAnkle, LM.rHeel], [LM.rHeel, LM.rToe], [LM.rAnkle, LM.rToe],
]
const MIN_V = 0.5

/** 흰 선 + 검은 테두리 (DrawLayer와 같은 모양). 카메라 쪽 몸은 진하게, 반대쪽은 옅게 */
export function drawSkeleton(ctx: CanvasRenderingContext2D, pts: LmPt[], w: number, h: number, side: 'l' | 'r') {
  const unit = Math.max(2, Math.round(Math.min(w, h) / 200))
  const near = (i: number) => (i % 2 === 0) === (side === 'r') // MediaPipe: 오른쪽이 짝수
  ctx.lineCap = 'round'
  for (const far of [true, false]) {
    ctx.globalAlpha = far ? 0.45 : 1
    for (const [a, b] of BONES) {
      if ((near(a) || near(b)) === far) continue // 가운데 선(어깨 · 엉덩이)은 진하게
      const p = pts[a]
      const q = pts[b]
      if (!p || !q || p.v < MIN_V || q.v < MIN_V) continue
      for (const [color, width] of [['#000000', unit * 2.5], ['#ffffff', unit * 1.2]] as const) {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.beginPath()
        ctx.moveTo(p.x * w, p.y * h)
        ctx.lineTo(q.x * w, q.y * h)
        ctx.stroke()
      }
    }
    for (const i of new Set(BONES.flat())) {
      const p = pts[i]
      if (!p || p.v < MIN_V || near(i) === far) continue
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = '#000000'
      ctx.lineWidth = unit
      ctx.beginPath()
      ctx.arc(p.x * w, p.y * h, unit * 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
}
