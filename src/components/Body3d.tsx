import POSES from '../data/body3d.json'

/**
 * 3D 해부 모형 그림 (scripts/body3d 로 만든 public/body3d/*.webp). 모형: BodyParts3D © DBCLS, CC BY 4.0
 * 관절 자리와 1 m의 크기가 표(body3d.json)에 있어 이름표 · 힘 화살표를 몸에 맞춰 붙인다.
 */
type XY = [number, number]
export type Pose = keyof typeof POSES
interface Info { w: number; h: number; m: number; p?: Record<string, number[]> }
const info = (n: Pose) => POSES[n] as Info
export const bodySrc = (n: Pose) => `${import.meta.env.BASE_URL}body3d/${n}.webp`

/** 관절 j를 점 to에 두고 1 m = m 크기로 그린다. rot = 그 점 둘레로 돌리기(도), lean = 발은 두고 옆으로 기울이기 */
export interface Stand { n: Pose; j: string; to: XY; m: number; rot?: number; lean?: number }
const pt = (n: Pose, j: string): XY => {
  const { w, h, p } = info(n)
  const v = p?.[j]
  if (!v) throw new Error(`${n}: ${j} 자리 없음`)
  return [v[0] * w, v[1] * h]
}
/** 그 자세에서 다른 관절 k의 화면 자리 */
export function spot({ n, j, to, m, rot = 0, lean = 0 }: Stand, k: string): XY {
  const [a, b] = [pt(n, j), pt(n, k)]
  const s = m / info(n).m
  const r = (rot * Math.PI) / 180
  const y0 = (b[1] - a[1]) * s
  const x0 = (b[0] - a[0]) * s - Math.tan((lean * Math.PI) / 180) * y0
  return [to[0] + x0 * Math.cos(r) - y0 * Math.sin(r), to[1] + x0 * Math.sin(r) + y0 * Math.cos(r)]
}
export function Body3d({ o = 1, ...s }: Stand & { o?: number }) {
  const { w, h, m } = info(s.n)
  const a = pt(s.n, s.j)
  return <image href={bodySrc(s.n)} width={w} height={h} opacity={o} transform={`translate(${s.to.map((v) => v.toFixed(1)).join(' ')}) rotate(${(s.rot ?? 0).toFixed(1)}) skewX(${-(s.lean ?? 0)}) scale(${(s.m / m).toFixed(4)}) translate(${(-a[0]).toFixed(1)} ${(-a[1]).toFixed(1)})`} />
}
/** 두 관절을 두 점에 꼭 맞춘다 */
export function pin(n: Pose, [j, k]: [string, string], [a, b]: [XY, XY]): Stand {
  const [p, q] = [pt(n, j), pt(n, k)]
  const deg = (u: XY, v: XY) => (Math.atan2(v[1] - u[1], v[0] - u[0]) * 180) / Math.PI
  return { n, j, to: a, m: (info(n).m * Math.hypot(b[0] - a[0], b[1] - a[1])) / Math.hypot(q[0] - p[0], q[1] - p[1]), rot: deg(a, b) - deg(p, q) }
}
/** 상자 안에 비율대로 (아래 맞춤) */
export const FitBody = ({ n, x, y, w, h, o = 1 }: { n: Pose; x: number; y: number; w: number; h: number; o?: number }) => <image href={bodySrc(n)} x={x} y={y} width={w} height={h} opacity={o} preserveAspectRatio="xMidYMax meet" />
