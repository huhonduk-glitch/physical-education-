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
        {!fig.still && <Arrow x={440} y={105} r={0} k={0.8} />}
        {!fig.still && <Arrow x={560} y={105} r={0} k={0.8} />}
        <T x={500} y={155} s={38}>폐</T>
      </g>
      {/* 온몸 */}
      <g opacity={fig.zoom ? 0 : dim('body')}>
        <rect x={335} y={582} width={330} height={92} rx={30} fill="#5c5448" {...edge('body')} />
        <rect x={335} y={613} width={330} height={30} rx={15} fill="url(#bf-body)" />
        {!fig.still && <Arrow x={fig.brain ? 620 : 600} y={628} r={180} k={0.8} />}
        {!fig.still && <Arrow x={fig.brain ? 380 : 400} y={628} r={180} k={0.8} />}
        <rect x={fig.brain ? 408 : 446} y={606} width={fig.brain ? 184 : 108} height={44} rx={16} fill="#5c5448" />
        <T x={500} y={629} s={38}>{fig.brain ? '뇌 · 온몸' : '온몸'}</T>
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
          {lit(p) && !all && !fig.still && <path className="blood-flow" d={d} fill="none" stroke={WHITE} strokeOpacity={0.75} strokeWidth={7} strokeLinecap="round" strokeDasharray="1 27" />}
          {arrows.filter(([x]) => !fig.still && (!fig.zoom || (x > 230 && x < 770))).map(([x, y, r]) => (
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
      {fig.tag && <T x={20} y={662} a="start" s={42} c={fig.still ? '#ff8a8f' : '#ffd60a'}>{fig.tag}</T>}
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

/** 누운 사람의 가슴을 가로로 자른 모습: 복장뼈와 척추 사이의 심장 */
function Chest({ fig }: { fig: Extract<BodyFig, { kind: 'chest' }> }) {
  const top = { up: 215, lean: 245, down: 278 }[fig.on]
  const ry = (505 - top - 46) / 2
  const shell = (t: number) => `M170 400 C170 ${t + 45} 300 ${t} 500 ${t} C700 ${t} 830 ${t + 45} 830 400 C830 545 700 592 500 592 C300 592 170 545 170 400Z`
  const text = { down: '심장 속 피가 밀려 나간다', up: '심장에 피가 다시 찬다', lean: '가슴이 덜 올라와 덜 찬다' }[fig.on]
  return (
    <Frame title={`가슴 단면: ${text}`}>
      <path d={shell(top)} fill="#8a6256" stroke="#d9b3a4" strokeWidth={8} />
      <ellipse cx={280} cy={420} rx={82} ry={105} fill="#7a4a58" />
      <ellipse cx={720} cy={420} rx={82} ry={105} fill="#7a4a58" />
      <T x={280} y={420}>폐</T>
      <T x={720} y={420}>폐</T>
      <ellipse cx={500} cy={top + 46 + ry} rx={fig.on === 'down' ? 124 : 110} ry={ry} fill={fig.on === 'lean' ? '#8a3a45' : RICH} stroke={WHITE} strokeWidth={5} />
      <T x={500} y={top + 46 + ry} s={42}>심장</T>
      <ellipse cx={500} cy={546} rx={66} ry={34} fill="#f3e3cf" />
      <T x={500} y={547} s={32} c="#12161d">척추</T>
      <rect x={425} y={top + 10} width={150} height={32} rx={14} fill="#f3e3cf" />
      <path d={`M262 190 L420 ${top + 26}`} stroke="#f3e3cf" strokeWidth={4} />
      <T x={250} y={180} a="end" c="#f3e3cf">복장뼈</T>
      {/* 손: 사람을 그리지 않고 누르는 곳만 */}
      <rect x={410} y={top - 62} width={180} height={56} rx={24} fill="#ffd60a" />
      <T x={500} y={top - 33} c="#12161d">손</T>
      {fig.on !== 'lean' && (
        <>
          <path d={`M500 ${top - 165} V${top - 95}`} stroke="#ffd60a" strokeWidth={18} />
          <Arrow x={500} y={fig.on === 'down' ? top - 92 : top - 168} r={fig.on === 'down' ? 90 : -90} c="#ffd60a" k={2.4} />
        </>
      )}
      <T x={fig.on === 'lean' ? 500 : 540} y={fig.on === 'lean' ? top - 100 : top - 132} a={fig.on === 'lean' ? 'middle' : 'start'} c="#ffd60a">
        {{ down: '누른다', up: '힘을 뺀다', lean: '기댄 채로 있다' }[fig.on]}
      </T>
      {fig.depth && (
        <g stroke={WHITE} strokeWidth={5}>
          <path d={shell(215)} fill="none" strokeDasharray="14 12" />
          <path d={`M600 215 H850 M600 ${top} H850 M835 215 V${top}`} />
          <g stroke="none">
            <T x={862} y={(215 + top) / 2} a="start" s={34}>약 5 cm</T>
          </g>
        </g>
      )}
      <rect x={60} y={594} width={880} height={14} fill="#8d97a8" />
      <T x={500} y={652} s={38}>{text}</T>
    </Frame>
  )
}

/** 앞에서 본 가슴: 누르는 자리 · 패드 자리 */
function Front({ fig }: { fig: Extract<BodyFig, { kind: 'front' }> }) {
  const on = (k: 'hand' | 'padR' | 'padL' | 'heart') => fig.on.includes(k)
  const bone = '#f3e3cf'
  return (
    <Frame title="앞에서 본 가슴: 누르는 자리와 패드 자리">
      <path d="M410 40 V92 Q408 128 340 142 L225 170 Q160 188 155 262 L182 636 H818 L845 262 Q840 188 775 170 L660 142 Q592 128 590 92 V40Z" fill="#6d5148" />
      <g stroke={bone} strokeOpacity={0.55} strokeWidth={14} fill="none" strokeLinecap="round">
        <path d="M478 192 Q380 168 262 200 M522 192 Q620 168 738 200" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M478 ${232 + i * 36} Q350 ${215 + i * 40} ${262 - i * 7} ${290 + i * 48} M522 ${232 + i * 36} Q650 ${215 + i * 40} ${738 + i * 7} ${290 + i * 48}`} />
        ))}
      </g>
      <rect x={472} y={188} width={56} height={248} rx={18} fill={bone} />
      {on('heart') && (
        <>
          <path d="M392 300 L690 452" stroke="#ffd60a" strokeWidth={9} strokeDasharray="18 14" />
          <path d="M478 300 Q600 286 618 372 Q610 452 566 462 Q486 430 470 372 Q462 320 478 300Z" fill={RICH} stroke={WHITE} strokeWidth={5} />
          <T x={542} y={378} s={36}>심장</T>
        </>
      )}
      {on('hand') && (
        <>
          <rect x={466} y={312} width={68} height={126} rx={18} fill="#ffd60a" stroke={WHITE} strokeWidth={5} />
          <path d="M500 442 V500" stroke="#ffd60a" strokeWidth={6} />
          <rect x={310} y={500} width={380} height={64} rx={18} fill="#12161d" />
          <T x={500} y={533} s={38} c="#ffd60a">복장뼈 아래쪽 절반</T>
        </>
      )}
      {on('padR') && (
        <>
          <rect x={268} y={228} width={130} height={104} rx={20} fill="#ffd60a" stroke={WHITE} strokeWidth={5} />
          <T x={333} y={281} c="#12161d">패드</T>
          <path d="M90 92 V280 H262" stroke="#ffd60a" strokeWidth={5} fill="none" />
          <T x={20} y={62} a="start">오른쪽 빗장뼈 아래</T>
        </>
      )}
      {on('padL') && (
        <>
          <rect x={690} y={410} width={124} height={118} rx={20} fill="#ffd60a" stroke={WHITE} strokeWidth={5} />
          <T x={752} y={470} c="#12161d">패드</T>
          <path d="M910 92 V470 H820" stroke="#ffd60a" strokeWidth={5} fill="none" />
          <T x={980} y={62} a="end">왼쪽 젖꼭지 아래</T>
        </>
      )}
      <T x={20} y={672} a="start" s={30} c="#aeb6c4">그 사람의 오른쪽</T>
      <T x={980} y={672} a="end" s={30} c="#aeb6c4">그 사람의 왼쪽</T>
    </Frame>
  )
}

/** 압박을 시간 순서로: 막대 하나 = 한 번 누르기 (실제 횟수가 아니라 모양) */
function Beat({ fig }: { fig: Extract<BodyFig, { kind: 'beat' }> }) {
  const bar = (x: number, c = '#ffd60a') => (
    <g key={x}>
      <rect x={x - 15} y={250} width={30} height={150} rx={12} fill={c} />
      <Arrow x={x} y={412} r={90} c={c} k={2.2} />
    </g>
  )
  const row = (from: number, n: number, c?: string) => Array.from({ length: n }, (_, i) => bar(from + i * 68, c))
  const blue = '#6ea8ff'
  return (
    <Frame title={{ go: '쉬지 않고 이어지는 가슴압박', gap: '압박을 멈추면 끊기는 흐름', swap: '2분마다 교대', only: '가슴압박만 계속', both: '압박 30번과 인공호흡 2번 되풀이' }[fig.on]}>
      <path d="M60 470 H940" stroke="#8d97a8" strokeWidth={6} />
      <Arrow x={945} y={470} r={0} c="#8d97a8" k={1.6} />
      <T x={940} y={515} a="end" s={30} c="#aeb6c4">시간</T>
      {fig.on === 'go' && (
        <>
          {row(126, 12)}
          <T x={500} y={150} s={46}>일정하게, 쉬지 않고</T>
          <T x={500} y={600} s={38} c="#ffb0b5">피가 계속 흐른다</T>
        </>
      )}
      {fig.on === 'only' && (
        <>
          {row(126, 12)}
          <T x={500} y={150} s={46}>가슴압박만 계속</T>
          <T x={500} y={600} s={38} c="#ffb0b5">안 하는 것보다 생존율이 높다</T>
        </>
      )}
      {fig.on === 'gap' && (
        <>
          {row(110, 4)}
          <rect x={368} y={230} width={264} height={200} rx={20} fill="none" stroke={RICH} strokeWidth={6} strokeDasharray="18 12" />
          <T x={500} y={310} s={40}>멈춤</T>
          <T x={500} y={366} s={36} c="#ffb0b5">흐름 없음</T>
          {row(692, 4)}
          <T x={500} y={150} s={46}>손을 멈추면</T>
          <T x={500} y={600} s={38} c="#ffb0b5">피의 흐름도 끊긴다</T>
        </>
      )}
      {fig.on === 'swap' && (
        <>
          {row(120, 6)}
          {row(540, 6, blue)}
          <T x={290} y={190} s={42} c="#ffd60a">첫째 사람 2분</T>
          <T x={710} y={190} s={42} c={blue}>둘째 사람 2분</T>
          <T x={500} y={600} s={38}>바꾸는 시간은 짧게</T>
        </>
      )}
      {fig.on === 'both' &&
        [60, 500].map((x) => (
          <g key={x}>
            <rect x={x} y={250} width={232} height={180} rx={24} fill="#ffd60a" />
            <T x={x + 116} y={312} s={40} c="#12161d">가슴압박</T>
            <T x={x + 116} y={372} s={48} c="#12161d">30번</T>
            <rect x={x + 246} y={250} width={180} height={180} rx={24} fill={blue} />
            <T x={x + 336} y={312} s={36} c="#12161d">인공호흡</T>
            <T x={x + 336} y={372} s={48} c="#12161d">{'2번'}</T>
          </g>
        ))}
      {fig.on === 'both' && (
        <>
          <T x={500} y={150} s={46}>번갈아 되풀이한다</T>
          <T x={500} y={600} s={38}>인공호흡을 배운 사람</T>
        </>
      )}
    </Frame>
  )
}

/** 심장의 전기 신호 (모양만 보이는 그림, 실제 심전도 아님) */
function Ecg({ fig }: { fig: Extract<BodyFig, { kind: 'ecg' }> }) {
  const beat = (x: number) => `L${x + 40} 350 Q${x + 55} 322 ${x + 70} 350 L${x + 88} 350 L${x + 97} 372 L${x + 112} 205 L${x + 127} 412 L${x + 138} 350 L${x + 160} 350 Q${x + 182} 300 ${x + 204} 350`
  const quiver = (from: number, to: number) => {
    let d = ''
    for (let x = from; x <= to; x += 9) d += ` L${x} ${Math.round(350 + 38 * Math.sin(x / 13) + 27 * Math.sin(x / 7.3 + 1) + 18 * Math.sin(x / 31))}`
    return d
  }
  const [top, bottom] = { normal: ['규칙적인 신호', '심실이 함께 짜서 피를 밀어낸다'], vf: ['뒤죽박죽인 신호', '떨기만 해서 피를 못 밀어낸다'], shock: ['짧고 강한 전류', '떨림이 끝나고 다시 뛸 기회가 생긴다'] }[fig.on]
  return (
    <Frame title={`${top}: ${bottom}`}>
      <rect x={50} y={170} width={900} height={340} rx={24} fill="#0b1f17" stroke="#2f5d49" strokeWidth={4} />
      <path d={Array.from({ length: 11 }, (_, i) => `M${125 + i * 75} 174 V506`).join('') + [240, 310, 380, 450].map((y) => `M54 ${y} H946`).join('')} stroke="#1d3f31" strokeWidth={2} />
      <path
        d={fig.on === 'normal' ? `M70 350 ${[70, 280, 490, 700].map(beat).join(' ')} L930 350` : fig.on === 'vf' ? `M70 350 ${quiver(79, 930)}` : `M70 350 ${quiver(79, 430)} L450 350 M560 350 L700 350 ${beat(700)} L930 350`}
        fill="none"
        stroke={fig.on === 'vf' ? '#ff8a8f' : '#5ff0a5'}
        strokeWidth={8}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {fig.on === 'shock' && <path d="M530 190 L455 365 H505 L475 495 L568 312 H512 L552 190Z" fill="#ffd60a" stroke="#12161d" strokeWidth={5} />}
      <T x={500} y={100} s={50}>{top}</T>
      <T x={500} y={580} s={38}>{bottom}</T>
      <T x={940} y={655} a="end" s={30} c="#aeb6c4">모양만 보인 그림</T>
    </Frame>
  )
}

const ORDER = [
  ['반응 확인', '괜찮으세요?'],
  ['119 신고', '심장충격기도 부탁'],
  ['호흡 확인', '없거나 이상한가?'],
  ['가슴압박', '바로 시작'],
  ['심장충격기', '오는 대로 켠다'],
  ['계속한다', '구급대가 올 때까지'],
]
function Order({ fig }: { fig: Extract<BodyFig, { kind: 'order' }> }) {
  return (
    <Frame title="쓰러진 사람을 보았을 때의 순서">
      {ORDER.map(([name, line], i) => {
        const lit = fig.on.includes(i + 1)
        const [x, y] = [i < 3 ? 30 : 515, 30 + (i % 3) * 222]
        return (
          <g key={name}>
            <rect x={x} y={y} width={455} height={196} rx={28} fill={lit ? '#ffd60a' : '#232a35'} />
            <circle cx={x + 58} cy={y + 98} r={36} fill={lit ? '#12161d' : '#3a4250'} />
            <T x={x + 58} y={y + 99} s={42} c={lit ? '#ffd60a' : FAINT}>{i + 1}</T>
            <T x={x + 116} y={y + 74} a="start" s={46} c={lit ? '#12161d' : FAINT}>{name}</T>
            <T x={x + 116} y={y + 134} a="start" s={33} c={lit ? '#12161d' : FAINT}>{line}</T>
          </g>
        )
      })}
    </Frame>
  )
}

export default function BodyFigure({ fig }: { fig: BodyFig }) {
  switch (fig.kind) {
    case 'heart':
      return <Heart fig={fig} />
    case 'chest':
      return <Chest fig={fig} />
    case 'front':
      return <Front fig={fig} />
    case 'beat':
      return <Beat fig={fig} />
    case 'ecg':
      return <Ecg fig={fig} />
    case 'order':
      return <Order fig={fig} />
    case 'vessels':
      return <Vessels fig={fig} />
    case 'names':
      return <Names fig={fig} />
    case 'exchange':
      return <Exchange fig={fig} />
  }
}
