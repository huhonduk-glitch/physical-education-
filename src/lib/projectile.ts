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

/** 앞으로 d(m), 위로 up(m) 떨어진 곳을 deg 각도로 맞히려면: 놓는 속도와 들어가는 각도(수평에서 아래로) */
export function shot(d: number, up: number, deg: number): { v: number; entry: number } {
  const tan = Math.tan(rad(deg))
  const v = Math.sqrt((G * d * d) / (2 * Math.cos(rad(deg)) ** 2 * (d * tan - up)))
  return { v, entry: (Math.atan((d * tan - 2 * up) / d) * 180) / Math.PI }
}
/** 가장 느린 속도로 닿는 각도 */
export const easiestShot = (d: number, up: number): number => 45 + (Math.atan2(up, d) * 180) / Math.PI / 2
/** FIBA 2026: 링 안지름 450 mm 이상 · 높이 3.05 m, 7호 공 둘레 750~770 mm(지름 약 24.2 cm) */
export const RING = { height: 3.05, cm: 45, ball: 24.2 }
/** 자유투 선에서 링 중심까지 5.8 − 1.575 m. release = 놓는 높이(예시) */
export const FREE_THROW = { d: 4.225, release: 2.1 }
/** 네트 d(m) 앞 · 높이 h에서 친 공이 네트 위를 스치며 곧게 가면 네트 뒤 몇 m에 닿는지 */
export const overNet = (d: number, h: number, net: number): number => (d * net) / (h - net)
/** 공기 저항만 받을 때 x(m) 간 뒤의 속도. len = 공기역학 길이(m): 셔틀콕 약 4.6 (Cohen 외 2015) */
export const slowed = (v: number, x: number, len: number): number => v * Math.exp(-x / len)
/** 셔틀콕의 공기역학 길이 (m) */
export const SHUTTLE = 4.6
/** 제자리에서 h(m) 뛰어올랐다 내려올 때까지 떠 있는 시간(초) */
export const airTime = (h: number): number => 2 * Math.sqrt((2 * h) / G)
