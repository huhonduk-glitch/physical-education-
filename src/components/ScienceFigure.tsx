import type { ReactNode } from 'react'
import type { SciFig } from '../data/bodyDecks'
import { at, fall, range } from '../lib/projectile'
import { Arrow, Frame, T, WHITE } from './bodyFigKit'

/** 종목 속 과학 원리 그림. 사람 모습은 그리지 않고 다리뼈 · 무게중심 · 힘 · 길만 보여 준다 */
type XY = [number, number]
const YEL = '#ffd60a'
const BLUE = '#6ea8ff'
const RED = '#ff6b74'
const GREEN = '#5ff0a5'
const SUB = '#aeb6c4'
const BONE = '#f3e3cf'
const DARK = '#12161d'
const TONES = [BLUE, YEL, GREEN]

const Line = ({ a, b, c = WHITE, w = 6, dash }: { a: XY; b: XY; c?: string; w?: number; dash?: boolean }) => <path d={`M${a.join(' ')} L${b.join(' ')}`} stroke={c} strokeWidth={w} strokeDasharray={dash ? '16 12' : undefined} strokeLinecap="round" fill="none" />
/** 힘 화살표 */
function Force({ a, b, c, w = 18 }: { a: XY; b: XY; c: string; w?: number }) {
  const r = Math.atan2(b[1] - a[1], b[0] - a[0])
  const k = w / 6.5
  return (
    <>
      <Line a={a} b={[b[0] - Math.cos(r) * 14 * k, b[1] - Math.sin(r) * 14 * k]} c={c} w={w} />
      <Arrow x={b[0] - Math.cos(r) * 12 * k} y={b[1] - Math.sin(r) * 12 * k} r={(r * 180) / Math.PI} c={c} k={k} />
    </>
  )
}
const Ground = ({ y = 600 }: { y?: number }) => <path d={`M20 ${y} H980`} stroke="#8d97a8" strokeWidth={8} />
const Com = ({ p, c = YEL }: { p: XY; c?: string }) => (
  <g>
    <circle cx={p[0]} cy={p[1]} r={24} fill={c} stroke={DARK} strokeWidth={5} />
    <path d={`M${p[0] - 24} ${p[1]} H${p[0] + 24} M${p[0]} ${p[1] - 24} V${p[1] + 24}`} stroke={DARK} strokeWidth={5} />
  </g>
)

/* ───────── 다리 ───────── */
const LEG = {
  stand: { hip: [440, 152], knee: [455, 352], ankle: [430, 549], toe: [545, 588], heel: [395, 588] },
  squat: { hip: [370, 330], knee: [560, 398], ankle: [430, 549], toe: [545, 588], heel: [395, 588] },
  drive: { hip: [486, 210], knee: [562, 395], ankle: [436, 545], toe: [545, 588], heel: [398, 586] },
  off: { hip: [742, 178], knee: [612, 332], ankle: [480, 485], toe: [545, 588], heel: [440, 512] },
} satisfies Record<string, Record<string, XY>>
type Joint = 'hip' | 'knee' | 'ankle'
const JOINT: Record<Joint, string> = { hip: '고관절', knee: '무릎', ankle: '발목' }

function Leg({ pose, on = [], names }: { pose: keyof typeof LEG; on?: Joint[]; names?: boolean }) {
  const p = LEG[pose]
  return (
    <g>
      <path d={`M${p.heel} L${p.ankle} L${p.toe}Z`} fill={BONE} stroke={BONE} strokeWidth={22} strokeLinejoin="round" />
      <Line a={p.ankle} b={p.knee} c={BONE} w={36} />
      <Line a={p.knee} b={p.hip} c={BONE} w={44} />
      {(['hip', 'knee', 'ankle'] as const).map((j) => {
        const [x, y] = p[j]
        const lit = on.includes(j)
        const left = j === 'hip' && pose !== 'off' ? true : j === 'ankle'
        return (
          <g key={j}>
            <circle cx={x} cy={y} r={lit ? 40 : 28} fill={lit ? YEL : '#c9b9a4'} stroke={DARK} strokeWidth={5} />
            {names && <T x={left ? x - 60 : x + 60} y={y} a={left ? 'end' : 'start'} s={40} c={lit ? YEL : SUB}>{JOINT[j]}</T>}
          </g>
        )
      })}
    </g>
  )
}

function LegFig({ fig }: { fig: Extract<SciFig, { kind: 'leg' }> }) {
  const toe = LEG[fig.pose].toe as XY
  const tip: XY = [toe[0] + 210, toe[1] - 330]
  return (
    <Frame title={fig.text}>
      <Ground />
      <Leg pose={fig.pose} on={fig.on} names={!!fig.on} />
      {fig.force === 'me' || fig.force === 'pair' ? (
        <>
          <Force a={[toe[0] - 10, 612]} b={[toe[0] - 62, 692]} c={BLUE} w={16} />
          <T x={toe[0] - 90} y={645} a="end" s={36} c={BLUE}>내가 땅을 민다</T>
        </>
      ) : null}
      {fig.force === 'pair' || fig.force === 'split' ? <Force a={toe} b={tip} c={YEL} /> : null}
      {fig.force === 'pair' && <T x={tip[0] + 20} y={tip[1] + 40} a="start" s={36} c={YEL}>땅이 민다</T>}
      {fig.force === 'split' && (
        <>
          <Force a={toe} b={[tip[0], toe[1]]} c={GREEN} w={14} />
          <Force a={[tip[0], toe[1]]} b={tip} c={RED} w={14} />
          <T x={tip[0] + 24} y={toe[1] - 28} a="start" s={38} c={GREEN}>앞으로</T>
          <T x={tip[0] + 24} y={toe[1] - 180} a="start" s={38} c={RED}>위로</T>
        </>
      )}
      <T x={30} y={50} a="start" s={44}>{fig.text}</T>
    </Frame>
  )
}

/** SSC: 왼쪽 다리, 오른쪽 근육과 힘줄(용수철) */
function Ssc({ fig }: { fig: Extract<SciFig, { kind: 'ssc' }> }) {
  const m = { stretch: { pose: 'squat', top: 110, belly: 200, tendon: 210, text: '늘어나며 버틴다' }, turn: { pose: 'squat', top: 110, belly: 160, tendon: 250, text: '아주 짧은 전환' }, shorten: { pose: 'off', top: 170, belly: 130, tendon: 130, text: '짧아지며 민다' } }[fig.on] as { pose: 'squat' | 'off'; top: number; belly: number; tendon: number; text: string }
  const x = 790
  const y1 = m.top + m.belly
  const y2 = y1 + m.tendon
  const zig = Array.from({ length: 11 }, (_, i) => `${x + (i === 0 || i === 10 ? 0 : i % 2 ? 26 : -26)} ${y1 + (m.tendon * i) / 10}`)
  const out = fig.on === 'stretch'
  return (
    <Frame title={`신장-단축 주기: ${m.text}`}>
      <g transform="translate(-90 60) scale(.88)">
        <Ground y={608} />
        <Leg pose={m.pose} on={['hip', 'knee', 'ankle']} />
      </g>
      <rect x={640} y={24} width={336} height={590} rx={24} fill="#1b212b" />
      <path d={`M${x} ${m.top} Q${x + 74} ${m.top + m.belly / 2} ${x} ${y1} Q${x - 74} ${m.top + m.belly / 2} ${x} ${m.top}Z`} fill="#d9535f" stroke={WHITE} strokeWidth={3} />
      <path d={`M${zig.join(' L')}`} fill="none" stroke={fig.on === 'shorten' ? '#e9edf5' : YEL} strokeWidth={10} strokeLinejoin="round" />
      <T x={x + 66} y={m.top + 10} a="start" s={34} c={RED}>근육</T>
      <T x={x + 44} y={y1 + m.tendon / 2} a="start" s={34} c={YEL}>힘줄</T>
      {fig.on !== 'turn' && (
        <>
          <Arrow x={x} y={m.top - 40} r={out ? -90 : 90} c={GREEN} k={2.4} />
          <Arrow x={x} y={y2 + 40} r={out ? 90 : -90} c={GREEN} k={2.4} />
        </>
      )}
      <T x={500} y={660} s={44} c={YEL}>{m.text}</T>
    </Frame>
  )
}

/* ───────── 글 카드 · 막대 · 계산 · 넓이 ───────── */
function Rows({ fig }: { fig: Extract<SciFig, { kind: 'rows' }> }) {
  return (
    <Frame title={fig.rows.map((r) => r[0]).join(' · ')}>
      {fig.rows.map(([main, line], i) => {
        const lit = fig.on === i + 1 // 지금 줄만 밝게, 지난 줄은 흰 글씨로
        const past = fig.on > i + 1
        const c = lit ? DARK : past ? WHITE : SUB
        const y = 30 + i * 222
        return (
          <g key={main}>
            <rect x={30} y={y} width={940} height={196} rx={28} fill={lit ? YEL : '#232a35'} />
            <circle cx={110} cy={y + 98} r={46} fill={lit ? DARK : '#3a4250'} />
            <T x={110} y={y + 100} s={46} c={lit || past ? YEL : SUB}>{i + 1}</T>
            <T x={190} y={y + 72} a="start" s={52} c={c}>{main}</T>
            <T x={190} y={y + 138} a="start" s={38} c={c}>{line}</T>
          </g>
        )
      })}
    </Frame>
  )
}
function Calc({ fig }: { fig: Extract<SciFig, { kind: 'calc' }> }) {
  const h = 400 / fig.rows.length
  return (
    <Frame title={`${fig.rows.map((r) => r.join(' ')).join(', ')} → ${fig.ans}`}>
      {fig.rows.map(([a, b], i) => (
        <g key={a}>
          <rect x={40} y={36 + i * h} width={920} height={h - 18} rx={24} fill="#232a35" />
          <T x={80} y={36 + i * h + (h - 18) / 2} a="start" s={42} c={BLUE}>{a}</T>
          <T x={920} y={36 + i * h + (h - 18) / 2} a="end" s={44}>{b}</T>
        </g>
      ))}
      <T x={500} y={520} s={60} c={YEL}>{fig.ans}</T>
      <T x={500} y={620} s={32} c={SUB}>{fig.study ?? '계산을 위한 예시 숫자'}</T>
    </Frame>
  )
}
function Bars({ fig }: { fig: Extract<SciFig, { kind: 'bars' }> }) {
  const max = Math.max(...fig.bars.map((b) => b[1]))
  return (
    <Frame title={`${fig.title}: ${fig.bars.map((b) => `${b[0]} ${b[1]} ${fig.unit}`).join(', ')}`}>
      <T x={40} y={60} a="start" s={46}>{fig.title}</T>
      {fig.bars.map(([name, v], i) => {
        const y = 150 + i * 200
        const best = v === max
        return (
          <g key={name}>
            <T x={40} y={y} a="start" s={40} c={best ? YEL : SUB}>{name}</T>
            <rect x={40} y={y + 34} width={(v / max) * 640} height={84} rx={12} fill={best ? YEL : '#4b5565'} />
            <T x={60 + (v / max) * 640} y={y + 77} a="start" s={48}>{`${v.toFixed(2)} ${fig.unit}`}</T>
          </g>
        )
      })}
      <T x={40} y={600} a="start" s={32} c={SUB}>{fig.note}</T>
    </Frame>
  )
}
/** 힘 그래프 아래의 넓이. pts = 0~1 */
function Area({ fig }: { fig: Extract<SciFig, { kind: 'area' }> }) {
  const p = ([x, y]: readonly [number, number]) => `${130 + x * 800} ${560 - y * 440}`
  return (
    <Frame title={fig.text}>
      {fig.areas.map((a, i) => (
        <path key={a.name} d={`M${a.pts.map(p).join(' L')}Z`} fill={TONES[a.tone ?? i]} fillOpacity={0.45} stroke={TONES[a.tone ?? i]} strokeWidth={8} strokeLinejoin="round" />
      ))}
      <path d="M130 90 V560 H950" fill="none" stroke={WHITE} strokeWidth={6} />
      <T x={130} y={50} s={38}>힘</T>
      <T x={940} y={600} a="end" s={38}>{fig.x}</T>
      {fig.areas.map((a) => (
        <T key={a.name} x={a.at[0]} y={a.at[1]} s={40} a={a.at[2] ?? 'middle'}>{a.name}</T>
      ))}
      <T x={500} y={660} s={42} c={YEL}>{fig.text}</T>
    </Frame>
  )
}

/* ───────── 투사체 ───────── */
export function Paths({ fig }: { fig: Extract<SciFig, { kind: 'paths' }> }) {
  const paths = fig.paths.map((p) => {
    const t = fall(p.v, p.deg, p.h)
    return { ...p, t, d: range(p.v, p.deg, p.h), pts: Array.from({ length: 41 }, (_, i) => at(p.v, p.deg, p.h, (t * i) / 40)) }
  })
  const w = fig.max?.[0] ?? Math.max(...paths.map((p) => p.d))
  const top = fig.max?.[1] ?? Math.max(...paths.flatMap((p) => p.pts.map((q) => q[1])))
  const k = Math.min(840 / w, 330 / top)
  const x0 = 90
  const xy = ([x, y]: [number, number]): XY => [x0 + x * k, 590 - y * k]
  return (
    <Frame title={paths.map((p) => `${p.name}: ${p.d.toFixed(2)} m`).join(', ')}>
      <Ground y={594} />
      {paths[0].h > 0 && <rect x={x0 - 60} y={590 - paths[0].h * k} width={66} height={paths[0].h * k} fill="#3a4250" />}
      {paths.map((p, i) => {
        const c = TONES[p.tone ?? i]
        return (
          <g key={p.name}>
            <path d={`M${p.pts.map((q) => xy(q).join(' ')).join(' L')}`} fill="none" stroke={c} strokeWidth={10} strokeDasharray={p.faint ? '14 12' : undefined} opacity={p.faint ? 0.6 : 1} />
            {!fig.split && <circle cx={xy(p.pts[40])[0]} cy={590} r={16} fill={c} />}
            <circle cx={60} cy={44 + i * 54} r={14} fill={c} />
            <T x={90} y={45 + i * 54} a="start" s={38} c={c}>{fig.split ? p.name : `${p.name} → ${p.d.toFixed(2)} m`}</T>
          </g>
        )
      })}
      {fig.split &&
        [0, 1, 2, 3, 4, 5, 6].map((i) => {
          const p = paths[0]
          const [x, y] = xy(at(p.v, p.deg, p.h, (p.t * i) / 6))
          return (
            <g key={i}>
              {fig.split === 'x' && <Line a={[x, y]} b={[x, 590]} c={GREEN} w={5} dash />}
              {fig.split === 'x' && <circle cx={x} cy={594} r={13} fill={GREEN} />}
              {fig.split === 'y' && <Line a={[x, y]} b={[x0 - 40, y]} c={RED} w={5} dash />}
              {fig.split === 'y' && <circle cx={x0 - 40} cy={y} r={13} fill={RED} />}
              <circle cx={x} cy={y} r={18} fill={WHITE} />
            </g>
          )
        })}
      <T x={500} y={655} s={40} c={YEL}>{fig.text}</T>
    </Frame>
  )
}

/* ───────── 멀리뛰기: 무게중심의 길과 발 ───────── */
const LINE_X = 170
const COM0: XY = [300, 300]
const COM1: XY = [730, 400]
/** 이륙 ~ 착지 무게중심 길 (2차 곡선) */
const com = (s: number): XY => [COM0[0] + (COM1[0] - COM0[0]) * s, COM0[1] + (COM1[1] - COM0[1]) * s - 4 * 105 * s * (1 - s)]
/** 몸은 방향만: 무게중심에서 발까지 */
const Body = ({ c, f, faint }: { c: XY; f: XY; faint?: boolean }) => (
  <g opacity={faint ? 0.35 : 1}>
    <Line a={c} b={f} c="#4b6ea8" w={62} />
    <circle cx={f[0]} cy={f[1]} r={20} fill={WHITE} />
    <Com p={c} />
  </g>
)
const Dim = ({ a, b, c, y, text }: { a: number; b: number; c: string; y: number; text: string }) => (
  <g>
    <path d={`M${a} ${y} H${b} M${a} ${y - 16} V${y + 16} M${b} ${y - 16} V${y + 16}`} stroke={c} strokeWidth={8} />
    <T x={(a + b) / 2} y={y + 42} s={36} c={c}>{text}</T>
  </g>
)
function Jump({ fig }: { fig: Extract<SciFig, { kind: 'jump' }> }) {
  const path = <path d={`M${Array.from({ length: 31 }, (_, i) => com(i / 30).join(' ')).join(' L')}`} fill="none" stroke={YEL} strokeWidth={8} strokeDasharray="18 12" />
  const line = <path d={`M${LINE_X} 500 V570`} stroke={WHITE} strokeWidth={10} />
  const { on } = fig
  const heel: XY = [860, 548]
  let body: ReactNode
  if (on === 'air-back' || on === 'air-front') {
    const c = com(0.55)
    body = (
      <>
        {path}
        <Body c={c} f={on === 'air-back' ? [c[0] - 150, c[1] + 170] : [c[0] + 150, c[1] + 160]} />
      </>
    )
  } else if (on === 'reach' || on === 'sit') {
    const c: XY = on === 'reach' ? [640, 370] : [560, 440]
    body = (
      <>
        <Body c={c} f={on === 'reach' ? [800, 548] : [860, 548]} />
        <Force a={[c[0] + 40, c[1] - 40]} b={on === 'reach' ? [860, 260] : [c[0] + 60, 540]} c={on === 'reach' ? GREEN : RED} w={14} />
        <T x={on === 'reach' ? 700 : 330} y={on === 'reach' ? 200 : 330} s={40} c={on === 'reach' ? GREEN : RED}>{on === 'reach' ? '무게중심이 발을 넘어간다' : '발을 못 넘고 주저앉는다'}</T>
        {on === 'sit' && <Dim a={LINE_X} b={600} c={RED} y={600} text="기록이 짧아진다" />}
        {on === 'reach' && <Dim a={LINE_X} b={800} c={GREEN} y={600} text="발뒤꿈치까지가 기록" />}
      </>
    )
  } else {
    const show = (p: typeof on) => on === 'all' || on === p
    body = (
      <>
        {path}
        <Body c={COM0} f={[LINE_X, 548]} faint={!show('takeoff')} />
        <Body c={COM1} f={heel} faint={!show('landing')} />
        {show('takeoff') && <Dim a={LINE_X} b={COM0[0]} c={BLUE} y={600} text="이륙" />}
        {show('flight') && <Dim a={COM0[0]} b={COM1[0]} c={YEL} y={600} text="비행" />}
        {show('landing') && <Dim a={COM1[0]} b={heel[0]} c={GREEN} y={600} text="착지" />}
      </>
    )
  }
  return (
    <Frame title={fig.text}>
      <Ground y={574} />
      {line}
      {body}
      <T x={30} y={50} a="start" s={44}>{fig.text}</T>
      <T x={970} y={50} a="end" s={32} c={YEL}>● 무게중심</T>
    </Frame>
  )
}

export default function ScienceFigure({ fig }: { fig: SciFig }) {
  switch (fig.kind) {
    case 'leg':
      return <LegFig fig={fig} />
    case 'ssc':
      return <Ssc fig={fig} />
    case 'rows':
      return <Rows fig={fig} />
    case 'calc':
      return <Calc fig={fig} />
    case 'bars':
      return <Bars fig={fig} />
    case 'area':
      return <Area fig={fig} />
    case 'paths':
      return <Paths fig={fig} />
    case 'jump':
      return <Jump fig={fig} />
  }
}
