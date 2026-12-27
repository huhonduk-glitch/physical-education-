import type { ReactNode } from 'react'
import type { BodyFig, Part } from '../data/bodyDecks'

/**
 * 운동생리학 그림 (직접 그린 SVG, 1000 × 700). 앱 슬라이드와 PPT(SVG → PNG)가 같이 쓴다.
 * 산소 많음/적음은 색 + 글자 + 화살표로 함께 나타낸다(빔이 흐리거나 색 구분이 어려운 학생).
 * 심장은 앞에서 본 모습 — 그 사람의 오른쪽이 화면 왼쪽.
 */
const RICH = '#e0444f'
const POOR = '#3b78e7'
const WHITE = '#ffffff'
const FONT = 'Pretendard, "Malgun Gothic", sans-serif'

export const OXYGEN: Partial<Record<Part, 'low' | 'high'>> = { ra: 'low', rv: 'low', pa: 'low', vc: 'low', tv: 'low', puv: 'low', pv: 'high', la: 'high', lv: 'high', ao: 'high', mv: 'high', aov: 'high' }
// 밝히지 않은 곳은 투명 대신 어두운 색: 겹친 혈관이 비쳐 색이 섞이지 않게
const color = (p: Part, on = true) => (OXYGEN[p] === 'low' ? (on ? POOR : '#23395f') : on ? RICH : '#5b2a33')
const FAINT = '#98a2b3'

function T({ x, y, s = 34, a = 'middle', c = WHITE, children }: { x: number; y: number; s?: number; a?: 'start' | 'middle' | 'end'; c?: string; children: ReactNode }) {
  return (
    <text x={x} y={y} fontSize={s} fontWeight={800} textAnchor={a} dominantBaseline="central" fill={c}>
      {children}
    </text>
  )
}
const Frame = ({ title, box = '0 0 1000 700', children }: { title: string; box?: string; children: ReactNode }) => {
  const [x, y, w, h] = box.split(' ').map(Number)
  return (
    <svg viewBox={box} className="h-auto w-full" role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg" style={{ fontFamily: FONT }}>
      <rect x={x} y={y} width={w} height={h} fill="#12161d" />
      {children}
    </svg>
  )
}
/** 화살표 (x, y = 가운데, r = 방향 각도, 0 = 오른쪽) */
const Arrow = ({ x, y, r, c = WHITE, k = 1 }: { x: number; y: number; r: number; c?: string; k?: number }) => <path d="M-10 -13 L12 0 L-10 13 Z" fill={c} transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} />

/** 혈관이 지나는 길과 화살표 자리 */
const PIPES: { p: Part; d: string; zoom?: string; arrows: [number, number, number][]; name: string; x: number; y: number; a: 'start' | 'end' }[] = [
  { p: 'pv', d: 'M655 105 H735 V315 H672', arrows: [[735, 168, 90]], name: '폐정맥', x: 765, y: 140, a: 'start' },
  { p: 'vc', d: 'M335 628 H205 V315 H328', zoom: 'M200 315 H328', arrows: [[205, 540, -90], [205, 370, -90]], name: '대정맥', x: 178, y: 440, a: 'end' },
  { p: 'pa', d: 'M474 405 V218 H285 V105 H345', arrows: [[474, 300, -90], [380, 218, 180], [285, 160, -90]], name: '폐동맥', x: 255, y: 140, a: 'end' },
  { p: 'ao', d: 'M526 405 V230 H795 V628 H665', zoom: 'M526 405 V230 H800', arrows: [[526, 300, -90], [640, 230, 0], [795, 370, 90], [795, 540, 90]], name: '대동맥', x: 822, y: 440, a: 'start' },
]
const ROOMS: { p: Part; d: string; name: string; x: number; y: number }[] = [
  { p: 'ra', d: 'M345 262 H424 Q446 262 446 288 V350 Q446 376 420 376 H350 Q318 376 318 345 V292 Q318 262 345 262Z', name: '우심방', x: 382, y: 318 },
  { p: 'la', d: 'M576 262 H655 Q682 262 682 292 V345 Q682 376 650 376 H580 Q554 376 554 350 V288 Q554 262 576 262Z', name: '좌심방', x: 618, y: 318 },
  { p: 'rv', d: 'M332 402 H490 V480 Q492 512 512 532 Q412 520 360 462 Q334 432 332 402Z', name: '우심실', x: 414, y: 450 },
  { p: 'lv', d: 'M516 402 H650 Q652 470 572 528 Q524 500 516 458Z', name: '좌심실', x: 584, y: 446 },
]
const VALVES: { p: Part; x: number; w: number; no: string; up: boolean }[] = [
  { p: 'tv', x: 382, w: 62, no: '①', up: false },
  { p: 'puv', x: 474, w: 34, no: '②', up: true },
  { p: 'mv', x: 606, w: 62, no: '③', up: false },
  { p: 'aov', x: 526, w: 34, no: '④', up: true },
]

function Heart({ fig }: { fig: Extract<BodyFig, { kind: 'heart' }> }) {
  const all = !fig.on.length
  const lit = (p: Part) => all || fig.on.includes(p)
  const dim = (p: Part) => (lit(p) ? 1 : 0.4)
  const ink = (p: Part) => (lit(p) ? WHITE : FAINT)
  const edge = (p: Part) => (!all && lit(p) ? { stroke: WHITE, strokeWidth: 6 } : {})
  const fs = fig.zoom ? 25 : 34
  const nm = (p: Part, name: string) => (fig.ask === p ? '?' : name)
  return (
    <Frame title={fig.ask ? '심장 그림: 물음표 자리 맞히기' : '심장과 폐순환 · 체순환'} box={fig.zoom ? '215 195 570 399' : undefined}>
      {/* 폐 */}
      <g opacity={dim('lungs')}>
        <path d="M485 38 V110 M515 38 V110" stroke="#8d97a8" strokeWidth={9} />
        <path d="M478 40 Q430 0 385 60 Q340 120 350 178 Q356 200 400 186 Q470 176 478 150Z" fill="#7a4a58" {...edge('lungs')} />
        <path d="M522 40 Q570 0 615 60 Q660 120 650 178 Q644 200 600 186 Q530 176 522 150Z" fill="#7a4a58" {...edge('lungs')} />
        <rect x={345} y={90} width={310} height={30} rx={15} fill="url(#bf-lungs)" />
        <Arrow x={440} y={105} r={0} k={0.8} />
        <Arrow x={560} y={105} r={0} k={0.8} />
        <T x={500} y={155} s={38}>폐</T>
      </g>
      {/* 온몸 */}
      <g opacity={fig.zoom ? 0 : dim('body')}>
        <rect x={335} y={582} width={330} height={92} rx={30} fill="#5c5448" {...edge('body')} />
        <rect x={335} y={613} width={330} height={30} rx={15} fill="url(#bf-body)" />
        <Arrow x={600} y={628} r={180} k={0.8} />
        <Arrow x={400} y={628} r={180} k={0.8} />
        <rect x={446} y={606} width={108} height={44} rx={16} fill="#5c5448" />
        <T x={500} y={629} s={38}>온몸</T>
      </g>
      <defs>
        <linearGradient id="bf-lungs">
          <stop offset="0.25" stopColor={POOR} />
          <stop offset="0.75" stopColor={RICH} />
        </linearGradient>
        <linearGradient id="bf-body">
          <stop offset="0.25" stopColor={POOR} />
          <stop offset="0.75" stopColor={RICH} />
        </linearGradient>
      </defs>
      {/* 심장 근육 벽: 왼심실 쪽이 두껍다 */}
      <path d="M345 246 H655 Q700 246 700 300 V390 Q706 500 575 572 Q560 580 540 568 Q412 534 346 466 Q316 432 312 384 Q302 372 302 345 V292 Q300 246 345 246Z" fill="#7d3540" />
      {PIPES.map(({ p, d: full, zoom, arrows }) => {
        const d = (fig.zoom && zoom) || full
        return (
        <g key={p}>
          <path d={d} fill="none" stroke="#12161d" strokeWidth={40} strokeLinejoin="round" />
          {!all && lit(p) && <path d={d} fill="none" stroke={WHITE} strokeWidth={42} strokeLinejoin="round" />}
          <path d={d} fill="none" stroke={color(p, lit(p))} strokeWidth={32} strokeLinejoin="round" />
          {lit(p) && !all && <path className="blood-flow" d={d} fill="none" stroke={WHITE} strokeOpacity={0.75} strokeWidth={7} strokeLinecap="round" strokeDasharray="1 27" />}
          {arrows.filter(([x]) => !fig.zoom || (x > 230 && x < 770)).map(([x, y, r]) => (
            <Arrow key={`${x}-${y}`} x={x} y={y} r={r} c={ink(p)} />
          ))}
        </g>
        )
      })}
      {ROOMS.map(({ p, d, name, x, y }) => (
        <g key={p}>
          <path d={d} fill={color(p, lit(p))} {...edge(p)} />
          <T x={x} y={y} s={fs} c={ink(p)}>{nm(p, name)}</T>
        </g>
      ))}
      {/* 판막: 가는 쪽으로 벌어진 문 두 짝 */}
      {VALVES.map(({ p, x, w, no, up }) => {
        const y = up ? 402 : 389
        const s = up ? -1 : 1
        const on = !all && lit(p)
        // 번호는 방 이름을 가리지 않게 심방 · 심실 판막은 바깥 옆에
        const [bx, by] = up ? [x, y - 44] : [p === 'tv' ? x - 52 : x + 52, y]
        return (
          <g key={p}>
            {!up && <rect x={x - w / 2} y={370} width={w} height={38} fill={color(p, lit(p) || lit(p === 'tv' ? 'rv' : 'lv'))} />}
            <path d={`M${x - w / 2} ${y - 8 * s} L${x - 7} ${y + 10 * s} M${x + w / 2} ${y - 8 * s} L${x + 7} ${y + 10 * s}`} stroke={on ? '#ffd60a' : '#f3dcc0'} strokeWidth={on ? 9 : 5} strokeLinecap="round" />
            {on && (
              <>
                <circle cx={x} cy={y} r={up ? 27 : 38} fill="none" stroke="#ffd60a" strokeWidth={5} />
                <circle cx={bx} cy={by} r={17} fill="#ffd60a" />
                <T x={bx} y={by} s={26} c="#12161d">{'①②③④'.indexOf(no) + 1}</T>
              </>
            )}
          </g>
        )
      })}
      {fig.wall && (
        <g stroke="#ffd60a" strokeWidth={8} strokeLinecap="round">
          <path d="M324 436 L338 428 M636 470 L685 487" />
          <g stroke="none">
            <T x={292} y={452} a="end" s={25} c="#ffd60a">얇다</T>
            <T x={704} y={500} a="start" s={25} c="#ffd60a">두껍다</T>
          </g>
        </g>
      )}
      {!fig.zoom &&
        PIPES.map(({ p, name, x, y, a }) => (
          <g key={p}>
            <T x={x} y={y} a={a} c={ink(p)}>{nm(p, name)}</T>
            <T x={x} y={y + 40} a={a} s={30} c={!lit(p) ? '#7c8697' : OXYGEN[p] === 'low' ? '#9cc2ff' : '#ffb0b5'}>{OXYGEN[p] === 'low' ? '산소 적음' : '산소 많음'}</T>
          </g>
        ))}
      {fig.zoom ? (
        <>
          <T x={225} y={578} a="start" s={20} c="#aeb6c4">그 사람의 오른쪽</T>
          <T x={775} y={578} a="end" s={20} c="#aeb6c4">그 사람의 왼쪽</T>
        </>
      ) : (
        <>
          <T x={20} y={34} a="start" s={30} c="#aeb6c4">그 사람의 오른쪽</T>
          <T x={980} y={34} a="end" s={30} c="#aeb6c4">그 사람의 왼쪽</T>
        </>
      )}
    </Frame>
  )
}

function Vessels({ fig }: { fig: Extract<BodyFig, { kind: 'vessels' }> }) {
  const o = (k: 'artery' | 'vein') => (fig.on.includes(k) ? 1 : 0.22)
  return (
    <Frame title="동맥과 정맥의 단면과 피가 가는 방향">
      <g opacity={o('artery')}>
        <T x={250} y={60} s={48}>동맥</T>
        <circle cx={250} cy={255} r={135} fill="#c98a7c" />
        <circle cx={250} cy={255} r={104} fill="none" stroke="#a4604f" strokeWidth={10} strokeDasharray="22 10" />
        <circle cx={250} cy={255} r={64} fill="#5a1f28" />
        <T x={250} y={255} s={30}>좁다</T>
        <T x={250} y={432}>벽이 두껍다</T>
        <text x={90} y={575} fontSize={74} textAnchor="middle" dominantBaseline="central">❤️</text>
        <path d="M150 575 H350" stroke={WHITE} strokeWidth={16} />
        <Arrow x={362} y={575} r={0} k={2} />
        <T x={250} y={645}>심장에서 나간다</T>
      </g>
      <path d="M500 50 V650" stroke="#3a4250" strokeWidth={4} />
      <g opacity={o('vein')}>
        <T x={750} y={60} s={48}>정맥</T>
        <ellipse cx={750} cy={255} rx={150} ry={118} fill="#c98a7c" />
        <ellipse cx={750} cy={255} rx={126} ry={95} fill="#5a1f28" />
        <T x={750} y={255} s={30}>넓다</T>
        <T x={750} y={432}>벽이 얇다</T>
        <text x={590} y={575} fontSize={74} textAnchor="middle" dominantBaseline="central">❤️</text>
        <path d="M665 575 H860" stroke={WHITE} strokeWidth={16} />
        <Arrow x={660} y={575} r={180} k={2} />
        <T x={750} y={645}>심장으로 돌아온다</T>
      </g>
    </Frame>
  )
}

function Names({ fig }: { fig: Extract<BodyFig, { kind: 'names' }> }) {
  const cells: { p: 'pa' | 'pv' | 'ao' | 'vc'; name: string; x: number; y: number }[] = [
    { p: 'ao', name: '대동맥', x: 185, y: 130 },
    { p: 'vc', name: '대정맥', x: 590, y: 130 },
    { p: 'pa', name: '폐동맥', x: 185, y: 410 },
    { p: 'pv', name: '폐정맥', x: 590, y: 410 },
  ]
  return (
    <Frame title="동맥 · 정맥과 산소가 많은 피 · 적은 피">
      <T x={378} y={62} s={38}>나가는 동맥</T>
      <T x={783} y={62} s={38}>돌아오는 정맥</T>
      <T x={95} y={255} s={38}>온몸</T>
      <T x={95} y={535} s={38}>폐</T>
      {cells.map(({ p, name, x, y }) => (
        <g key={p} opacity={fig.on.includes(p) ? 1 : 0.25}>
          <rect x={x} y={y} width={385} height={250} rx={28} fill={color(p)} stroke={fig.on.includes(p) ? WHITE : 'none'} strokeWidth={6} />
          <T x={x + 192} y={y + 82} s={56}>{name}</T>
          <T x={x + 192} y={y + 150} s={40}>{OXYGEN[p] === 'low' ? '산소 적은 피' : '산소 많은 피'}</T>
          <T x={x + 192} y={y + 204} s={34}>{OXYGEN[p] === 'low' ? '= 정맥혈' : '= 동맥혈'}</T>
        </g>
      ))}
    </Frame>
  )
}

function Exchange({ fig }: { fig: Extract<BodyFig, { kind: 'exchange' }> }) {
  const row = (k: 'lungs' | 'body', y: number) => {
    const lungs = k === 'lungs'
    const grad = `bf-x-${k}`
    return (
      <g opacity={fig.on.includes(k) ? 1 : 0.22}>
        <defs>
          <linearGradient id={grad}>
            <stop offset="0.25" stopColor={lungs ? POOR : RICH} />
            <stop offset="0.75" stopColor={lungs ? RICH : POOR} />
          </linearGradient>
        </defs>
        <T x={110} y={y + 60} s={42}>{lungs ? '폐' : '온몸'}</T>
        <rect x={215} y={y} width={750} height={110} rx={30} fill={lungs ? '#7a4a58' : '#5c5448'} />
        <T x={590} y={y + 34}>{lungs ? '폐 속 공기' : '근육 · 뇌의 세포'}</T>
        <rect x={215} y={y + 185} width={750} height={92} rx={46} fill={`url(#${grad})`} />
        <T x={590} y={y + 231}>모세혈관의 피</T>
        <Arrow x={270} y={y + 231} r={0} k={1.4} />
        <Arrow x={915} y={y + 231} r={0} k={1.4} />
        {/* 산소: 폐에서는 피로(아래), 온몸에서는 세포로(위) */}
        <path d={`M400 ${y + 82} V${y + 200}`} stroke="#ffd60a" strokeWidth={14} />
        <Arrow x={400} y={y + (lungs ? 200 : 80)} r={lungs ? 90 : -90} c="#ffd60a" k={2} />
        <T x={375} y={y + 146} a="end" c="#ffd60a">산소</T>
        <path d={`M740 ${y + 82} V${y + 200}`} stroke="#c9d1de" strokeWidth={14} />
        <Arrow x={740} y={y + (lungs ? 80 : 200)} r={lungs ? -90 : 90} c="#c9d1de" k={2} />
        <T x={765} y={y + 146} a="start" c="#c9d1de">이산화탄소</T>
      </g>
    )
  }
  return (
    <Frame title="모세혈관에서 산소와 이산화탄소를 바꾸는 방향">
      {row('lungs', 30)}
      <path d="M40 350 H960" stroke="#3a4250" strokeWidth={4} />
      {row('body', 390)}
    </Frame>
  )
}

export default function BodyFigure({ fig }: { fig: BodyFig }) {
  switch (fig.kind) {
    case 'heart':
      return <Heart fig={fig} />
    case 'vessels':
      return <Vessels fig={fig} />
    case 'names':
      return <Names fig={fig} />
    case 'exchange':
      return <Exchange fig={fig} />
  }
}
