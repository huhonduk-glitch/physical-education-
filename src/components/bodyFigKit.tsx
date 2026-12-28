import type { ReactNode } from 'react'

/** 운동생리학 그림이 같이 쓰는 글자 · 틀 · 화살표 */
export const WHITE = '#ffffff'
const FONT = 'Pretendard, "Malgun Gothic", sans-serif'

export function T({ x, y, s = 34, a = 'middle', c = WHITE, children }: { x: number; y: number; s?: number; a?: 'start' | 'middle' | 'end'; c?: string; children: ReactNode }) {
  return (
    <text x={x} y={y} fontSize={s} fontWeight={800} textAnchor={a} dominantBaseline="central" fill={c}>
      {children}
    </text>
  )
}
export const Frame = ({ title, box = '0 0 1000 700', children }: { title: string; box?: string; children: ReactNode }) => {
  const [x, y, w, h] = box.split(' ').map(Number)
  return (
    <svg viewBox={box} className="h-auto w-full" role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg" style={{ fontFamily: FONT }}>
      <rect x={x} y={y} width={w} height={h} fill="#12161d" />
      {children}
    </svg>
  )
}
/** 화살표 (x, y = 가운데, r = 방향 각도, 0 = 오른쪽) */
export const Arrow = ({ x, y, r, c = WHITE, k = 1 }: { x: number; y: number; r: number; c?: string; k?: number }) => <path d="M-10 -13 L12 0 L-10 13 Z" fill={c} transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} />
