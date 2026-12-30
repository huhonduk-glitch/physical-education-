import type { BodyFig, Part } from '../data/bodyDecks'
import { bodySrc, type Pose } from './Body3d'
import { Arrow, Frame, T, WHITE } from './bodyFigKit'
import BreathNerveFigure from './BreathNerveFigure'
import EnergyFigure from './EnergyFigure'
import LeverFigure from './LeverFigure'
import MuscleFigure from './MuscleFigure'
import ScienceFigure from './ScienceFigure'

/**
 * 운동생리학 그림 (3D 해부 모형 그림 + 직접 그린 SVG, 1000 × 700). 앱 슬라이드와 PPT(SVG → PNG)가 같이 쓴다.
 * 산소 많음/적음은 색 + 글자 + 화살표로 함께 나타낸다(빔이 흐리거나 색 구분이 어려운 학생).
 * 심장은 앞에서 본 모습 — 그 사람의 오른쪽이 화면 왼쪽.
 */
const RICH = '#e0444f'
const POOR = '#3b78e7'
export const OXYGEN: Partial<Record<Part, 'low' | 'high'>> = { ra: 'low', rv: 'low', pa: 'low', vc: 'low', tv: 'low', puv: 'low', pv: 'high', la: 'high', lv: 'high', ao: 'high', mv: 'high', aov: 'high' }
// 밝히지 않은 곳은 투명 대신 어두운 색: 겹친 혈관이 비쳐 색이 섞이지 않게
const color = (p: Part, on = true) => (OXYGEN[p] === 'low' ? (on ? POOR : '#23395f') : on ? RICH : '#5b2a33')
const FAINT = '#98a2b3'
const DARK = '#12161d'

/** 심장과 폐 · 온몸을 잇는 길과 화살표 자리 (심장 그림 뒤로 들어간다) */
const PIPES: { p: Part; d: string; arrows: [number, number, number][]; name: string; x: number; y: number; a: 'start' | 'end' }[] = [
  { p: 'pv', d: 'M560 105 H735 V315 H545', arrows: [[735, 168, 90]], name: '폐정맥', x: 765, y: 140, a: 'start' },
  { p: 'vc', d: 'M335 628 H205 V315 H440', arrows: [[205, 540, -90], [205, 370, -90]], name: '대정맥', x: 178, y: 440, a: 'end' },
  { p: 'pa', d: 'M484 345 V218 H285 V105 H440', arrows: [[380, 218, 180], [285, 160, -90]], name: '폐동맥', x: 255, y: 140, a: 'end' },
  { p: 'ao', d: 'M516 345 V230 H795 V628 H665', arrows: [[640, 230, 0], [795, 370, 90], [795, 540, 90]], name: '대동맥', x: 822, y: 440, a: 'start' },
]
/** 심장 그림(1100 × 770) 안의 가운데 자리 (scripts/body3d로 만든 그림에서 잰 값) */
const SPOT: Partial<Record<Part, [number, number]>> = { ra: [428, 400], rv: [540, 500], la: [610, 330], lv: [690, 480], tv: [470, 480], puv: [578, 331], mv: [630, 455], aov: [555, 385], pa: [560, 235], ao: [500, 110] }
const ROOMS: { p: Part; name: string; whole: [number, number]; zoom: [number, number] }[] = [
  { p: 'ra', name: '우심방', whole: [372, 372], zoom: [215, 360] },
  { p: 'rv', name: '우심실', whole: [372, 480], zoom: [215, 560] },
  { p: 'la', name: '좌심방', whole: [628, 372], zoom: [785, 270] },
  { p: 'lv', name: '좌심실', whole: [628, 480], zoom: [785, 500] },
]
const VALVES: Part[] = ['tv', 'puv', 'mv', 'aov']
/** 뒤에 있는 것부터 겹친다 */
const LAYERS: Part[] = ['vc', 'ao', 'pv', 'pa', 'la', 'ra', 'lv', 'rv', 'tv', 'puv', 'mv', 'aov']

function Heart({ fig }: { fig: Extract<BodyFig, { kind: 'heart' }> }) {
  const all = !fig.on.length
  const lit = (p: Part) => all || fig.on.includes(p)
  const dim = (p: Part) => (lit(p) ? 1 : 0.4)
  const ink = (p: Part) => (lit(p) ? WHITE : FAINT)
  const nm = (p: Part, name: string) => (fig.ask === p ? '?' : name)
  // 심장 그림을 화면에 놓는 크기와 자리
  const k = fig.zoom ? 1.02 : 0.52
  const [ox, oy] = fig.zoom ? [500 - 558 * k, 360 - 345 * k] : [500 - 558 * k, 425 - 410 * k]
  const at = (p: Part): [number, number] => [ox + SPOT[p]![0] * k, oy + SPOT[p]![1] * k]
  const layer = (n: Pose, o = 1) => <image key={n} href={bodySrc(n)} x={ox} y={oy} width={1100 * k} height={770 * k} opacity={o} />
  return (
    <Frame title={fig.ask ? '심장 그림: 물음표 자리 맞히기' : '심장과 폐순환 · 체순환'}>
      {!fig.zoom && (
        <>
          <defs>
            {['bf-lungs', 'bf-body'].map((id) => (
              <linearGradient key={id} id={id}>
                <stop offset="0.25" stopColor={POOR} />
                <stop offset="0.75" stopColor={RICH} />
              </linearGradient>
            ))}
          </defs>
          {PIPES.map(({ p, d, arrows }) => (
            <g key={p}>
              <path d={d} fill="none" stroke="#12161d" strokeWidth={40} strokeLinejoin="round" />
              {!all && lit(p) && <path d={d} fill="none" stroke={WHITE} strokeWidth={42} strokeLinejoin="round" />}
              <path d={d} fill="none" stroke={color(p, lit(p))} strokeWidth={32} strokeLinejoin="round" />
              {lit(p) && !all && !fig.still && <path className="blood-flow" d={d} fill="none" stroke={WHITE} strokeOpacity={0.75} strokeWidth={7} strokeLinecap="round" strokeDasharray="1 27" />}
              {!fig.still && arrows.map(([x, y, r]) => <Arrow key={`${x}-${y}`} x={x} y={y} r={r} c={ink(p)} />)}
            </g>
          ))}
          {/* 폐 */}
          <g opacity={dim('lungs')}>
            <image href={bodySrc('lungs')} x={400} y={4} width={200} height={208} />
            <rect x={425} y={90} width={150} height={30} rx={15} fill="url(#bf-lungs)" stroke={!all && lit('lungs') ? WHITE : 'none'} strokeWidth={4} />
            {!fig.still && <Arrow x={460} y={105} r={0} k={0.8} />}
            {!fig.still && <Arrow x={540} y={105} r={0} k={0.8} />}
            <T x={455} y={158} s={38} c={DARK}>폐</T>
          </g>
        </>
      )}
      {/* 심장: 비치는 바탕 위에 밝힐 곳만 겹친다 */}
      {layer('heart-base', all ? 0.75 : fig.zoom ? 0.32 : 0.4)}
      {LAYERS.filter((p) => lit(p) && !(all && VALVES.includes(p))).map((p) => layer(`heart-${p}` as Pose))}
      {/* 온몸 */}
      {!fig.zoom && (
        <g opacity={dim('body')}>
          <rect x={335} y={582} width={330} height={92} rx={30} fill="#5c5448" stroke={!all && lit('body') ? WHITE : 'none'} strokeWidth={6} />
          <rect x={335} y={613} width={330} height={30} rx={15} fill="url(#bf-body)" />
          {!fig.still && <Arrow x={fig.brain ? 620 : 600} y={628} r={180} k={0.8} />}
          {!fig.still && <Arrow x={fig.brain ? 380 : 400} y={628} r={180} k={0.8} />}
          <rect x={fig.brain ? 408 : 446} y={606} width={fig.brain ? 184 : 108} height={44} rx={16} fill="#5c5448" />
          <T x={500} y={629} s={38}>{fig.brain ? '뇌 · 온몸' : '온몸'}</T>
        </g>
      )}
      {ROOMS.map(({ p, name, whole, zoom }) => {
        const [x, y] = fig.zoom ? zoom : whole
        const left = x < 500
        const [px, py] = at(p)
        return (
          <g key={p}>
            <path d={`M${x + (left ? 8 : -8)} ${y} L${px} ${py}`} stroke={ink(p)} strokeWidth={lit(p) ? 5 : 3} strokeOpacity={lit(p) ? 1 : 0.5} />
            <circle cx={px} cy={py} r={fig.zoom ? 9 : 6} fill={ink(p)} />
            <T x={x} y={y} a={left ? 'end' : 'start'} s={fig.zoom ? 46 : 34} c={ink(p)}>{nm(p, name)}</T>
          </g>
        )
      })}
      {/* 판막 번호 ① 삼첨판 ② 폐동맥판 ③ 이첨판 ④ 대동맥판 */}
      {!all && VALVES.map((p, i) => {
        if (!lit(p)) return null
        const [x, y] = at(p)
        const r = (i % 2 ? 62 : 88) * k
        return (
          <g key={p}>
            <circle cx={x} cy={y} r={r} fill="none" stroke="#ffd60a" strokeWidth={6} />
            <circle cx={x - r * 0.75} cy={y - r * 0.75} r={fig.zoom ? 27 : 17} fill="#ffd60a" />
            <T x={x - r * 0.75} y={y - r * 0.75} s={fig.zoom ? 38 : 26} c={DARK}>{i + 1}</T>
          </g>
        )
      })}
      {fig.zoom && !all && !fig.still && (['pa', 'ao'] as const).filter(lit).map((p) => <Arrow key={p} x={at(p)[0]} y={at(p)[1]} r={p === 'pa' ? -60 : -90} k={2.4} />)}
      {fig.wall && (
        <g stroke="#ffd60a" strokeWidth={6} strokeLinecap="round">
          <path d={`M225 640 L${ox + 402 * k} ${oy + 545 * k} M790 620 L${ox + 752 * k} ${oy + 560 * k}`} />
          <g stroke="none">
            <T x={215} y={645} a="end" s={42} c="#ffd60a">벽이 얇다</T>
            <T x={800} y={625} a="start" s={42} c="#ffd60a">두껍다</T>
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
      <T x={20} y={34} a="start" s={30} c="#aeb6c4">그 사람의 오른쪽</T>
      <T x={980} y={34} a="end" s={30} c="#aeb6c4">그 사람의 왼쪽</T>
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
  return (
    <Frame title="앞에서 본 가슴: 누르는 자리와 패드 자리">
      <image href={bodySrc('chest')} width={1000} height={700} />
      {on('heart') && (
        <>
          <path d="M392 230 L690 420" stroke="#ffd60a" strokeWidth={9} strokeDasharray="18 14" />
          <ellipse cx={556} cy={300} rx={98} ry={92} fill={RICH} fillOpacity={0.45} stroke={WHITE} strokeWidth={5} />
          <T x={562} y={300} s={40}>심장</T>
        </>
      )}
      {on('hand') && (
        <>
          <rect x={462} y={282} width={76} height={104} rx={18} fill="#ffd60a" stroke={WHITE} strokeWidth={5} />
          <path d="M500 390 V500" stroke="#ffd60a" strokeWidth={6} />
          <rect x={310} y={500} width={380} height={64} rx={18} fill="#12161d" />
          <T x={500} y={533} s={38} c="#ffd60a">복장뼈 아래쪽 절반</T>
        </>
      )}
      {on('padR') && (
        <>
          <rect x={292} y={124} width={130} height={104} rx={20} fill="#ffd60a" stroke={WHITE} strokeWidth={5} />
          <T x={357} y={177} c="#12161d">패드</T>
          <path d="M90 92 V176 H286" stroke="#ffd60a" strokeWidth={5} fill="none" />
          <rect x={8} y={34} width={322} height={56} rx={14} fill={DARK} />
          <T x={20} y={62} a="start">오른쪽 빗장뼈 아래</T>
        </>
      )}
      {on('padL') && (
        <>
          <rect x={676} y={372} width={124} height={118} rx={20} fill="#ffd60a" stroke={WHITE} strokeWidth={5} />
          <T x={738} y={432} c="#12161d">패드</T>
          <path d="M910 92 V432 H806" stroke="#ffd60a" strokeWidth={5} fill="none" />
          <rect x={700} y={34} width={292} height={56} rx={14} fill={DARK} />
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
    case 'airPath':
    case 'airPump':
    case 'gasSwap':
    case 'neuron':
    case 'synapse':
    case 'motorUnit':
    case 'reflex':
      return <BreathNerveFigure fig={fig} />
    case 'atpCycle':
    case 'energyWay':
    case 'energyShare':
    case 'energyBars':
    case 'soreness':
      return <EnergyFigure fig={fig} />
    case 'lever':
    case 'classes':
    case 'plane':
    case 'torque':
    case 'gain':
    case 'reach':
    case 'bat':
      return <LeverFigure fig={fig} />
    case 'leg':
    case 'ssc':
    case 'rows':
    case 'calc':
    case 'bars':
    case 'area':
    case 'paths':
    case 'jump':
    case 'shot':
    case 'ring':
    case 'spin':
    case 'wobble':
    case 'net':
    case 'lean':
    case 'tuck':
    case 'disc':
    case 'slow':
    case 'shuttle':
    case 'base':
    case 'kick':
    case 'strike':
      return <ScienceFigure fig={fig} />
    default:
      return <MuscleFigure fig={fig} />
  }
}
