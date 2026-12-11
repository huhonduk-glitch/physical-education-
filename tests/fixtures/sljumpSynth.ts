/**
 * 시험용 지어낸 제자리멀리뛰기 (오른쪽 몸이 카메라 쪽, 0~1 좌표, y 아래로 +).
 * 서기 → 웅크리기(무릎 90°, 몸통 40°, 팔 뒤로 60°) → 밀기(무릎 175°, 팔 앞위) → 비행 0.5초 → 착지 → 서기.
 * 실제 사람 자료가 아니다.
 */
import { LM, type LmPt, type PoseFrame } from '../../src/lib/poseSeries'

const D = Math.PI / 180
const FLOOR = 0.85 // 발목 높이(바닥에 서 있을 때)
const [LS, LT, LTR, LA] = [0.2, 0.2, 0.25, 0.22]

interface Pose { ax: number; ay: number; knee: number; lean: number; arm: number }

function body(p: Pose): Record<string, { x: number; y: number }> {
  const b = ((180 - p.knee) / 2) * D
  const knee = { x: p.ax + LS * Math.sin(b), y: p.ay - LS * Math.cos(b) }
  const hip = { x: knee.x - LT * Math.sin(b), y: knee.y - LT * Math.cos(b) }
  const f = p.lean * D
  const sh = { x: hip.x + LTR * Math.sin(f), y: hip.y - LTR * Math.cos(f) }
  // 몸통 아래 방향을 arm만큼 뒤로(−x 쪽) 돌림
  const [dx, dy] = [-Math.sin(f), Math.cos(f)]
  const a = p.arm * D
  const wr = { x: sh.x + LA * (dx * Math.cos(a) - dy * Math.sin(a)), y: sh.y + LA * (dx * Math.sin(a) + dy * Math.cos(a)) }
  return {
    shoulder: sh, elbow: { x: (sh.x + wr.x) / 2, y: (sh.y + wr.y) / 2 }, wrist: wr, hip, knee,
    ankle: { x: p.ax, y: p.ay }, heel: { x: p.ax - 0.02, y: p.ay + 0.02 }, toe: { x: p.ax + 0.05, y: p.ay + 0.02 },
  }
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u

export function synthJump(o: { fps?: number; dir?: 1 | -1; cutBeforeLanding?: boolean; noArm?: boolean; landDrop?: number } = {}) {
  const fps = o.fps ?? 60
  const n = (sec: number) => Math.round(sec * fps)
  const poses: Pose[] = []
  const seg = (sec: number, from: Omit<Pose, 'ax' | 'ay'>, to: Omit<Pose, 'ax' | 'ay'>, foot: (u: number) => [number, number]) => {
    const k = n(sec)
    for (let i = 0; i < k; i++) {
      const u = k === 1 ? 1 : i / (k - 1)
      const [ax, ay] = foot(u)
      poses.push({ ax, ay, knee: lerp(from.knee, to.knee, u), lean: lerp(from.lean, to.lean, u), arm: o.noArm ? 0 : lerp(from.arm, to.arm, u) })
    }
  }
  const x0 = 0.25
  const dist = 0.4
  const stand = { knee: 178, lean: 5, arm: 0 }
  const low = { knee: 90, lean: 40, arm: 60 }
  const push = { knee: 175, lean: 35, arm: -150 }
  const tuck = { knee: 120, lean: 20, arm: -100 }
  const absorb = { knee: 100, lean: 40, arm: -60 }

  seg(0.5, stand, stand, () => [x0, FLOOR])
  seg(0.4, stand, low, () => [x0, FLOOR])
  const lowest = poses.length - 1
  seg(0.15, low, push, () => [x0, FLOOR])
  const takeoff = poses.length
  const fl = n(0.5)
  seg(0.5, push, tuck, (u) => {
    const tau = (u * (fl - 1) + 1) / (fl + 1) // 0, 1 끝을 빼서 비행 장면은 모두 떠 있게
    return [x0 + dist * tau, FLOOR - 4 * 0.08 * tau * (1 - tau) + (o.landDrop ?? 0) * tau] // landDrop: 착지 자리가 화면에서 더 낮음(모래에 묻힘 등)
  })
  const landing = poses.length
  const land = FLOOR + (o.landDrop ?? 0)
  seg(0.3, tuck, absorb, () => [x0 + dist, land])
  seg(0.3, absorb, stand, () => [x0 + dist, land])

  const used = o.cutBeforeLanding ? poses.slice(0, takeoff + Math.floor(fl / 2)) : poses
  const frames: PoseFrame[] = used.map((p, i) => {
    const bd = body(p)
    const pts: LmPt[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 0.2 }))
    const put = (l: number, r: number, k: string) => {
      const x = o.dir === -1 ? 1 - bd[k].x : bd[k].x
      pts[r] = { x, y: bd[k].y, v: 0.95 }
      pts[l] = { x, y: bd[k].y, v: 0.6 }
    }
    put(LM.lShoulder, LM.rShoulder, 'shoulder'); put(LM.lElbow, LM.rElbow, 'elbow'); put(LM.lWrist, LM.rWrist, 'wrist')
    put(LM.lHip, LM.rHip, 'hip'); put(LM.lKnee, LM.rKnee, 'knee'); put(LM.lAnkle, LM.rAnkle, 'ankle')
    put(LM.lHeel, LM.rHeel, 'heel'); put(LM.lToe, LM.rToe, 'toe')
    return { t: i / fps, pts }
  })
  return { frames, truth: { lowest, takeoff, landing, flight: (landing - takeoff) / fps } }
}
