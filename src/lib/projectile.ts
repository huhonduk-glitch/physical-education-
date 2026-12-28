/** 투사체 (공기 저항 없음). v = m/s, deg = 각도, h = 떨어지는 곳보다 얼마나 높은 데서 출발하나(m) */
export const G = 9.8
const rad = (d: number) => (d * Math.PI) / 180

/** 떨어질 때까지 걸리는 시간(초) */
export function fall(v: number, deg: number, h = 0): number {
  const vy = v * Math.sin(rad(deg))
  return (vy + Math.sqrt(vy * vy + 2 * G * h)) / G
}
export const range = (v: number, deg: number, h = 0): number => v * Math.cos(rad(deg)) * fall(v, deg, h)
/** 같은 속도로 가장 멀리 가는 각도 */
export const bestAngle = (v: number, h = 0): number => (Math.atan(v / Math.sqrt(v * v + 2 * G * h)) * 180) / Math.PI
/** t초 뒤 자리 (땅 = 0) */
export const at = (v: number, deg: number, h: number, t: number): [number, number] => [v * Math.cos(rad(deg)) * t, h + v * Math.sin(rad(deg)) * t - (G * t * t) / 2]
