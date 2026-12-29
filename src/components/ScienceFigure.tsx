import type { ReactNode } from 'react'
import type { SciFig } from '../data/bodyDecks'
import { at, fall, FREE_THROW, overNet, range, SHUTTLE, slowed, RING, shot } from '../lib/projectile'
import { ROW_PICS } from '../data/rowPics'
import { Body3d, FitBody, spot, type Pose, type Stand } from './Body3d'
import { Arrow, Frame, T, WHITE } from './bodyFigKit'

/** 종목 속 과학 원리 그림. 사람은 3D 해부 모형 그림(Body3d), 힘 · 길 · 무게중심은 그 위에 그린다 */
type XY = [number, number]
const YEL = '#ffd60a'
const BLUE = '#6ea8ff'
const RED = '#ff6b74'
const GREEN = '#5ff0a5'
const SUB = '#aeb6c4'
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
/** 1 m = 300 (서서 팔을 든 몸까지 들어가는 크기), 발가락 뿌리를 바닥에 */
const LEG = { stand: 'stand', squat: 'squat-still', drive: 'drive', off: 'takeoff' } as const
type Joint = 'hip' | 'knee' | 'ankle'
const JOINT: Record<Joint, string> = { hip: '고관절', knee: '무릎', ankle: '발목' }
const Dot = ({ p, name, left, lit }: { p: XY; name?: string; left?: boolean; lit: boolean }) => (
  <g>
    <circle cx={p[0]} cy={p[1]} r={lit ? 26 : 15} fill={lit ? YEL : WHITE} fillOpacity={lit ? 0.35 : 0.25} stroke={lit ? YEL : WHITE} strokeWidth={lit ? 7 : 4} />
    {name && <Line a={[p[0] + (left ? -28 : 28), p[1]]} b={[p[0] + (left ? -84 : 84), p[1]]} c={lit ? YEL : SUB} w={4} />}
    {name && <T x={p[0] + (left ? -96 : 96)} y={p[1]} a={left ? 'end' : 'start'} s={40} c={lit ? YEL : SUB}>{name}</T>}
  </g>
)

function LegFig({ fig }: { fig: Extract<SciFig, { kind: 'leg' }> }) {
  const toe: XY = [fig.pose === 'off' ? 340 : 500, 596]
  const me: Stand = { n: LEG[fig.pose], j: 'toe_r', to: toe, m: 310 }
  const tip: XY = [toe[0] + 210, toe[1] - 330]
  return (
    <Frame title={fig.text}>
      <Body3d {...me} />
      {fig.on && (['hip', 'knee', 'ankle'] as const).map((j) => <Dot key={j} p={spot(me, `${j}_r`)} name={JOINT[j]} left={j !== 'knee'} lit={fig.on!.includes(j)} />)}
      {fig.force === 'me' || fig.force === 'pair' ? (
        <>
          <Force a={[toe[0] - 10, 612]} b={[toe[0] - 62, 692]} c={BLUE} w={16} />
          <T x={toe[0] - 90} y={652} a="end" s={36} c={BLUE}>내가 땅을 민다</T>
        </>
      ) : null}
      {fig.force === 'pair' || fig.force === 'split' ? <Force a={toe} b={tip} c={YEL} /> : null}
      {fig.force === 'pair' && <T x={tip[0] + 34} y={tip[1] + 60} a="start" s={36} c={YEL}>땅이 민다</T>}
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
  const m = { stretch: { pose: 'squat-back', top: 110, belly: 200, tendon: 210, text: '늘어나며 버틴다' }, turn: { pose: 'squat-back', top: 110, belly: 160, tendon: 250, text: '아주 짧은 전환' }, shorten: { pose: 'takeoff', top: 170, belly: 130, tendon: 130, text: '짧아지며 민다' } }[fig.on] as { pose: Pose; top: number; belly: number; tendon: number; text: string }
  const x = 790
  const y1 = m.top + m.belly
  const y2 = y1 + m.tendon
  const zig = Array.from({ length: 11 }, (_, i) => `${x + (i === 0 || i === 10 ? 0 : i % 2 ? 26 : -26)} ${y1 + (m.tendon * i) / 10}`)
  const out = fig.on === 'stretch'
  return (
    <Frame title={`신장-단축 주기: ${m.text}`}>
      <Body3d n={m.pose} j="toe_r" to={[m.pose === 'takeoff' ? 90 : 380, 592]} m={300} />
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
  const pics = fig.rows.map((r) => ROW_PICS[r[1]])
  if (pics.every(Boolean)) return <PicRows fig={fig} pics={pics as Pose[]} />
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
/** 동작 세 장면을 나란히: 지금 장면은 크게 · 밝게, 아래에 이름과 설명 */
function PicRows({ fig, pics }: { fig: Extract<SciFig, { kind: 'rows' }>; pics: Pose[] }) {
  const [big, small, gap] = [472, 246, 18]
  return (
    <Frame title={fig.rows.map((r) => r[0]).join(' · ')}>
      {pics.map((n, i) => {
        const lit = fig.on === i + 1
        const w = lit ? big : small
        const x = i * (small + gap) + (i >= fig.on ? big - small : 0)
        const y = lit ? 8 : 96
        const h = 528 - y
        return (
          <g key={i}>
            <rect x={x + 3} y={y} width={w - 6} height={h} rx={26} fill={lit ? '#1c2430' : '#171c25'} stroke={lit ? YEL : 'none'} strokeWidth={6} />
            <FitBody n={n} x={x + 16} y={y + 16} w={w - 32} h={h - 24} o={lit ? 1 : 0.38} />
            <circle cx={x + 46} cy={y + 44} r={28} fill={lit ? YEL : '#3a4250'} />
            <T x={x + 46} y={y + 45} s={36} c={lit ? DARK : SUB}>{i + 1}</T>
          </g>
        )
      })}
      <T x={500} y={585} s={54} c={YEL}>{fig.rows[fig.on - 1][0]}</T>
      <T x={500} y={654} s={38}>{fig.rows[fig.on - 1][1]}</T>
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
/** 멀리뛰기는 cm까지, 타구처럼 먼 거리는 m까지만 (예시 계산이라 더 자세하면 정확한 값처럼 보임) */
const far = (d: number) => d.toFixed(d < 20 ? 2 : 0)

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
    <Frame title={paths.map((p) => `${p.name}: ${far(p.d)} m`).join(', ')}>
      <Ground y={594} />
      {paths[0].h > 0 && <rect x={x0 - 60} y={590 - paths[0].h * k} width={66} height={paths[0].h * k} fill="#3a4250" />}
      {paths.map((p, i) => {
        const c = TONES[p.tone ?? i]
        return (
          <g key={p.name}>
            <path d={`M${p.pts.map((q) => xy(q).join(' ')).join(' L')}`} fill="none" stroke={c} strokeWidth={10} strokeDasharray={p.faint ? '14 12' : undefined} opacity={p.faint ? 0.6 : 1} />
            {!fig.split && <circle cx={xy(p.pts[40])[0]} cy={590} r={16} fill={c} />}
            <circle cx={60} cy={44 + i * 54} r={14} fill={c} />
            <T x={90} y={45 + i * 54} a="start" s={38} c={c}>{fig.split ? p.name : `${p.name} → ${far(p.d)} m`}</T>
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

/* ───────── 농구 슛 ───────── */
function Shot({ fig }: { fig: Extract<SciFig, { kind: 'shot' }> }) {
  const k = 125
  const xy = ([x, y]: readonly [number, number]): XY => [120 + x * k, 600 - y * k]
  const shots = fig.shots.map((s, i) => {
    const h = s.h ?? FREE_THROW.release
    const { v } = shot(FREE_THROW.d, RING.height - h, s.deg)
    const t = FREE_THROW.d / (v * Math.cos((s.deg * Math.PI) / 180))
    return { ...s, h, v, c: TONES[s.tone ?? i], pts: Array.from({ length: 41 }, (_, j) => at(v, s.deg, h, (t * j) / 40)) }
  })
  const [rx, ry] = xy([FREE_THROW.d, RING.height])
  const board = rx + 0.375 * k // 링 중심에서 백보드 앞면까지 (끝줄에서 1.575 m, 백보드 1.2 m)
  return (
    <Frame title={`${fig.text}. ${shots.map((s) => `${s.name}: ${s.v.toFixed(1)} m/s`).join(', ')}`}>
      <Ground y={604} />
      <Line a={[board + 60, 600]} b={[board + 60, ry]} c="#4b5565" w={14} />
      <Line a={[board + 60, ry]} b={[board, ry]} c="#4b5565" w={14} />
      <Line a={[board, ry + 0.15 * k]} b={[board, ry - 0.9 * k]} w={10} />
      <Line a={[rx - (RING.cm / 200) * k, ry]} b={[rx + (RING.cm / 200) * k, ry]} c="#ff8a3d" w={12} />
      {shots.map((s, i) => (
        <g key={s.name}>
          <path d={`M${s.pts.map((q) => xy(q).join(' ')).join(' L')}`} fill="none" stroke={s.c} strokeWidth={9} />
          <circle cx={xy([0, s.h])[0]} cy={xy([0, s.h])[1]} r={15} fill={s.c} />
          <circle cx={250} cy={440 + i * 52} r={13} fill={s.c} />
          <T x={276} y={441 + i * 52} a="start" s={36} c={s.c}>{`${s.name} → ${s.v.toFixed(1)} m/s`}</T>
        </g>
      ))}
      <T x={500} y={658} s={40} c={YEL}>{fig.text}</T>
    </Frame>
  )
}
/** 링을 옆에서: 공이 오는 쪽에서 본 폭 = 안지름 × sin(각도) */
function Ring({ fig }: { fig: Extract<SciFig, { kind: 'ring' }> }) {
  const k = 11
  const r = (fig.deg * Math.PI) / 180
  const wide = RING.cm * Math.sin(r)
  const y = 450
  const [a, b] = [500 - (RING.cm / 2) * k, 500 + (RING.cm / 2) * k]
  const back = (x: number, len: number): XY => [x - Math.cos(r) * len, y - Math.sin(r) * len]
  // 공이 들어올 통로의 폭: 두 점선 사이를 수직으로 잰다
  const near = back(b, RING.cm * k * Math.cos(r))
  const ball = back(500, 270)
  return (
    <Frame title={`${fig.text}: 보이는 폭 ${wide.toFixed(1)} cm, 공 ${RING.ball} cm`}>
      <path d={`M${a} ${y} L${back(a, 420).join(' ')} L${back(b, 420 + RING.cm * k * Math.cos(r)).join(' ')} L${b} ${y}Z`} fill={BLUE} fillOpacity={0.16} />
      <Line a={[a, y]} b={back(a, 420)} c={BLUE} w={5} dash />
      <Line a={[b, y]} b={back(b, 420 + RING.cm * k * Math.cos(r))} c={BLUE} w={5} dash />
      <circle cx={ball[0]} cy={ball[1]} r={(RING.ball / 2) * k} fill="#ff8a3d" stroke={DARK} strokeWidth={6} />
      <Force a={ball} b={back(500, 60)} c={WHITE} w={12} />
      <Line a={[a, y]} b={near} c={YEL} w={8} />
      <Line a={[a, y]} b={[b, y]} c="#ff8a3d" w={8} />
      {[a, b].map((x) => <circle key={x} cx={x} cy={y} r={16} fill="#ff8a3d" stroke={WHITE} strokeWidth={4} />)}
      <T x={970} y={50} a="end" s={42}>{fig.text}</T>
      <T x={500} y={540} s={54} c={YEL}>{`보이는 폭 ${wide.toFixed(1)} cm`}</T>
      <T x={500} y={610} s={36}>{`농구공 지름 약 ${RING.ball} cm`}</T>
      <T x={500} y={660} s={32} c={SUB}>공이 오는 쪽에서 본 링</T>
    </Frame>
  )
}

/* ───────── 회전 ───────── */
/** 공과 도는 방향. back = 윗면이 뒤(왼쪽)로 */
function Ball({ c, r, back }: { c: XY; r: number; back: boolean }) {
  const q = r * 0.68
  const arc = (s: 1 | -1) => {
    // 윗면 · 아랫면의 화살표
    const dir = back ? -s : s
    const x = c[0] + dir * q * 0.8
    const y = c[1] - s * q * 0.6
    return (
      <g key={s}>
        <path d={`M${c[0] - dir * q * 0.8} ${y} A${q} ${q} 0 0 ${back ? 0 : 1} ${x} ${y}`} fill="none" stroke={DARK} strokeWidth={r / 9} strokeLinecap="round" />
        <Arrow x={x} y={y} r={(s * dir > 0 ? 50 : 130) * s} c={DARK} k={r / 48} />
      </g>
    )
  }
  return (
    <g>
      <circle cx={c[0]} cy={c[1]} r={r} fill="#ff9d5c" stroke={DARK} strokeWidth={5} />
      {([1, -1] as const).map(arc)}
    </g>
  )
}
function Spin({ fig }: { fig: Extract<SciFig, { kind: 'spin' }> }) {
  const back = fig.dir === 'back'
  let body: ReactNode
  if (fig.on === 'air') {
    // 공은 오른쪽으로 가니 공기는 왼쪽으로 스친다. 도는 쪽으로 끌려 꺾이고, 공은 그 반대로 힘을 받는다
    const s = back ? 1 : -1
    const tip = 330 - s * 230
    body = (
      <>
        {[-210, -165, 165, 210].map((d) => (
          <g key={d}>
            <path d={`M900 ${330 + d} H470 Q300 ${330 + d} 110 ${330 + d + s * 95}`} fill="none" stroke={BLUE} strokeWidth={6} />
            <Arrow x={118} y={330 + d + s * 91} r={180 - s * 27} c={BLUE} k={1.5} />
          </g>
        ))}
        <Force a={[620, 330]} b={[860, 330]} c={WHITE} />
        <T x={880} y={262} a="end" s={34}>가는 방향</T>
        <Force a={[470, 330]} b={[470, tip]} c={YEL} w={22} />
        <Ball c={[470, 330]} r={110} back={back} />
        <T x={525} y={330 - s * 132} a="start" s={36} c={YEL}>{fig.above ? (back ? '왼쪽으로 미는 힘' : '오른쪽으로 미는 힘') : back ? '위로 미는 힘' : '아래로 미는 힘'}</T>
        <T x={970} y={34} a="end" s={32} c={BLUE}>{fig.above ? '공기 · 위에서 본 모습' : '공기 · 옆에서 본 모습'}</T>
      </>
    )
  } else if (fig.on === 'racket') {
    // 오른쪽으로 와서 라켓에 닿는다. 앞면이 위로 돌면(백스핀) 마찰은 아래로, 톱스핀은 반대
    const s = back ? 1 : -1
    const c: XY = [640, 320]
    body = (
      <>
        <Line a={[754, 170]} b={[754, 470]} c={RED} w={26} />
        <Line a={[754, 470]} b={[754, 570]} c="#c98b4b" w={26} />
        <T x={790} y={545} a="start" s={36}>라켓</T>
        <Line a={[110, 320]} b={[520, 320]} c={SUB} w={8} dash />
        <T x={110} y={270} a="start" s={36} c={SUB}>오는 공</T>
        <Force a={c} b={[300, 320 + s * 210]} c={YEL} />
        <Ball c={c} r={105} back={back} />
        <Force a={[810, 320 - s * 90]} b={[810, 320 + s * 90]} c={GREEN} w={14} />
        <T x={840} y={320} a="start" s={36} c={GREEN}>마찰</T>
        <T x={280} y={320 + s * 210 + (back ? 40 : -40)} a="end" s={42} c={YEL}>{back ? '아래로 튄다' : '위로 튄다'}</T>
      </>
    )
  } else if (fig.on === 'turn') {
    body = (
      <>
        <Ball c={[420, 330]} r={170} back={back} />
        <Force a={[640, 330]} b={[900, 330]} c={WHITE} />
        <T x={770} y={270} s={38}>가는 방향</T>
        <T x={420} y={115} s={38} c={BLUE}>{back ? '윗면은 뒤로' : '윗면은 앞으로'}</T>
        <T x={420} y={550} s={38} c={GREEN}>{back ? '밑면은 앞으로' : '밑면은 뒤로'}</T>
      </>
    )
  } else if (fig.on !== 'board') {
    const p: XY = [420, 560]
    const out: XY = back ? [560, 170] : [880, 330]
    body = (
      <>
        {fig.on === 'floor' ? <Ground y={564} /> : (
          <>
            <Line a={[p[0], 566]} b={[p[0] + 390, 566]} c="#ff8a3d" w={14} />
            <circle cx={p[0]} cy={566} r={18} fill="#ff8a3d" stroke={WHITE} strokeWidth={4} />
            <T x={p[0] + 420} y={566} a="start" s={36} c="#ff8a3d">링</T>
          </>
        )}
        <path d={`M90 150 Q330 210 ${p[0]} ${p[1] - 105}`} fill="none" stroke={SUB} strokeWidth={8} strokeDasharray="16 12" />
        <Line a={[p[0], p[1] - 105]} b={[720, 230]} c={SUB} w={6} dash />
        <T x={740} y={200} a="start" s={34} c={SUB}>회전 없음</T>
        <Force a={[p[0], p[1] - 105]} b={out} c={YEL} />
        <Ball c={[p[0], p[1] - 105]} r={105} back={back} />
        <Force a={back ? [p[0] - 10, 596] : [p[0] + 10, 596]} b={back ? [p[0] - 200, 596] : [p[0] + 200, 596]} c={RED} w={14} />
        <T x={back ? 200 : 640} y={596} a={back ? 'end' : 'start'} s={36} c={RED}>마찰</T>
      </>
    )
  } else {
    const c: XY = [640, 250]
    body = (
      <>
        <Line a={[754, 60]} b={[754, 470]} w={16} />
        <Line a={[480, 520]} b={[716, 520]} c="#ff8a3d" w={14} />
        <T x={460} y={522} a="end" s={36} c="#ff8a3d">링</T>
        <T x={790} y={90} a="start" s={36}>백보드</T>
        <path d={`M110 330 Q380 130 ${c[0]} ${c[1]}`} fill="none" stroke={SUB} strokeWidth={8} strokeDasharray="16 12" />
        <Line a={c} b={[330, 400]} c={SUB} w={6} dash />
        <T x={300} y={420} a="end" s={34} c={SUB}>회전 없음</T>
        <Force a={c} b={[590, 490]} c={YEL} />
        <Ball c={c} r={105} back={back} />
        <Force a={[800, 200]} b={[800, 400]} c={RED} w={14} />
        <T x={830} y={300} a="start" s={36} c={RED}>마찰</T>
      </>
    )
  }
  return (
    <Frame title={fig.text}>
      {body}
      <T x={500} y={655} s={42} c={YEL}>{fig.text}</T>
    </Frame>
  )
}

function Wobble({ fig }: { fig: Extract<SciFig, { kind: 'wobble' }> }) {
  return (
    <Frame title={fig.text}>
      {['M150 330 C320 330 430 250 560 270 S760 150 900 120', 'M150 330 C320 330 430 400 570 330 S780 330 900 330', 'M150 330 C320 330 430 330 540 400 S760 470 900 550'].map((d, i) => (
        <path key={d} d={d} fill="none" stroke={TONES[i]} strokeWidth={9} strokeDasharray="20 14" />
      ))}
      <circle cx={150} cy={330} r={70} fill="#ff9d5c" stroke={DARK} strokeWidth={5} />
      <T x={150} y={450} s={36}>회전 없음</T>
      <T x={910} y={334} a="start" s={44}>?</T>
      <T x={500} y={655} s={42} c={YEL}>{fig.text}</T>
    </Frame>
  )
}
/** 네트 1 m 앞에서 때려 네트 위를 스치는 곧은 길 */
function Net({ fig }: { fig: Extract<SciFig, { kind: 'net' }> }) {
  const k = 84
  const xy = (x: number, y: number): XY => [200 + x * k, 580 - y * k]
  const hits = fig.hits.map((h, i) => ({ ...h, c: TONES[h.tone ?? i], land: overNet(1, h.h, fig.net) }))
  return (
    <Frame title={hits.map((h) => `${h.h.toFixed(1)} m에서 치면 네트 뒤 ${h.land.toFixed(1)} m`).join(', ')}>
      <Ground y={584} />
      <Line a={xy(0, 0)} b={xy(0, fig.net)} w={12} />
      <Line a={xy(9, 0)} b={xy(9, 0.25)} w={8} />
      <T x={xy(9, 0)[0]} y={540} s={32} c={SUB}>끝줄</T>
      {hits.map((h, i) => (
        <g key={h.h}>
          <Line a={xy(-1, h.h)} b={xy(h.land, 0)} c={h.c} w={9} />
          <circle cx={xy(-1, h.h)[0]} cy={xy(-1, h.h)[1]} r={17} fill={h.c} />
          <circle cx={xy(h.land, 0)[0]} cy={580} r={15} fill={h.c} />
          <T x={970} y={60 + i * 56} a="end" s={40} c={h.c}>{`${h.h.toFixed(1)} m에서 → 네트 뒤 ${h.land.toFixed(1)} m`}</T>
        </g>
      ))}
      <T x={225} y={xy(0, fig.net)[1] - 24} a="start" s={32}>{`네트 ${fig.net.toFixed(2)} m`}</T>
      <T x={500} y={655} s={40} c={YEL}>{fig.text}</T>
    </Frame>
  )
}

/* ───────── 달리기: 힘의 방향 ───────── */
function Lean({ fig }: { fig: Extract<SciFig, { kind: 'lean' }> }) {
  const [c, s] = [Math.cos((fig.deg * Math.PI) / 180), Math.sin((fig.deg * Math.PI) / 180)]
  const foot: XY = [90, 575]
  const o: XY = [570, 575]
  // 발에서 어깨까지의 선이 힘의 각도와 같게 몸을 돌린다
  const pose = { n: fig.deg < 70 ? 'lean-push' : 'lean-run', j: 'toe_l', to: foot, m: 340 } as const
  const up = spot(pose, 'shoulder_r')
  const me: Stand = { ...pose, rot: (Math.atan2(foot[1] - up[1], up[0] - foot[0]) * 180) / Math.PI - fig.deg }
  const hip = spot(me, 'hip_l')
  const com: XY = [hip[0] + 40 * c, hip[1] - 40 * s]
  const k = 0.4
  const [fx, fy] = [fig.n * c, fig.n * s]
  const tip: XY = [o[0] + fx * k, o[1] - fy * k]
  return (
    <Frame title={`${fig.text}: 앞으로 ${fx.toFixed(0)} N, 위로 ${fy.toFixed(0)} N`}>
      <Ground y={594} />
      <Body3d {...me} />
      <Com p={com} />
      <Line a={[tip[0], tip[1]]} b={[tip[0], o[1]]} c={SUB} w={4} dash />
      <Line a={[tip[0], tip[1]]} b={[o[0], tip[1]]} c={SUB} w={4} dash />
      <Force a={o} b={[o[0], tip[1]]} c={BLUE} w={12} />
      <Force a={o} b={[tip[0], o[1]]} c={GREEN} w={20} />
      <Force a={o} b={tip} c={YEL} w={16} />
      <T x={970} y={50} a="end" s={38} c={YEL}>{`땅이 미는 힘 ${fig.n} N`}</T>
      <T x={970} y={300} a="end" s={36} c={BLUE}>{`위로 ${fy.toFixed(0)} N`}</T>
      <T x={970} y={500} a="end" s={40} c={GREEN}>{`앞으로 ${fx.toFixed(0)} N`}</T>
      <T x={500} y={655} s={42} c={YEL}>{fig.text}</T>
    </Frame>
  )
}

/* ───────── 회전: 편 몸과 모은 몸 (막대와 뭉치) ───────── */
function Tuck({ fig }: { fig: Extract<SciFig, { kind: 'tuck' }> }) {
  const open = fig.on === 'open'
  const c: XY = [400, 310]
  const r = open ? 262 : 190
  // 화살표 호: 편 몸은 짧게 하나, 모은 몸은 길게 셋
  const arc = (from: number, to: number) => {
    const p = (d: number): XY => [c[0] + Math.cos((d * Math.PI) / 180) * r, c[1] + Math.sin((d * Math.PI) / 180) * r]
    const [a, b] = [p(from), p(to)]
    return (
      <g key={from}>
        <path d={`M${a[0]} ${a[1]} A${r} ${r} 0 0 1 ${b[0]} ${b[1]}`} fill="none" stroke={YEL} strokeWidth={13} />
        <Arrow x={b[0]} y={b[1]} r={to + 90} c={YEL} k={2.4} />
      </g>
    )
  }
  return (
    <Frame title={`${fig.text}: ${open ? '느리게' : '빠르게'} 돈다`}>
      {open ? (
        <Body3d n="straight" j="hip_r" to={[370, 310]} m={240} rot={90} />
      ) : (
        <Body3d n="tuck-air" j="hip_r" to={[350, 390]} m={330} />
      )}
      <Com p={c} />
      {open ? arc(-75, -35) : [arc(-80, 0), arc(40, 120), arc(160, 240)]}
      <T x={970} y={250} a="end" s={36} c={RED}>{open ? '무게가 멀리' : '무게가 가까이'}</T>
      <T x={970} y={350} a="end" s={48} c={YEL}>{open ? '느리게 돈다' : '빠르게 돈다'}</T>
      <T x={500} y={655} s={42}>{fig.text}</T>
    </Frame>
  )
}

/* ───────── 원반 ───────── */
function Disc({ fig }: { fig: Extract<SciFig, { kind: 'disc' }> }) {
  const flip = fig.on === 'flip'
  return (
    <Frame title={fig.text}>
      {fig.on === 'lift' && [150, 205, 420, 475].map((y) => (
        <g key={y}>
          <path d={`M940 ${y} H640 Q400 ${y} 130 ${y + 90}`} fill="none" stroke={BLUE} strokeWidth={6} />
          <Arrow x={134} y={y + 88} r={161} c={BLUE} k={1.5} />
        </g>
      ))}
      <g transform={`rotate(${flip ? -48 : -6} 480 320)`}>
        <path d="M290 340 Q300 285 480 280 Q660 285 670 340 L648 340 Q640 316 480 314 Q320 316 312 340Z" fill="#ff9d5c" stroke={DARK} strokeWidth={5} strokeLinejoin="round" />
      </g>
      {fig.on === 'lift' && (
        <>
          <Force a={[540, 275]} b={[540, 70]} c={YEL} w={20} />
          <T x={575} y={90} a="start" s={38} c={YEL}>위로 미는 힘</T>
          <T x={940} y={540} a="end" s={34} c={BLUE}>공기를 아래로 꺾는다</T>
        </>
      )}
      {flip && (
        <>
          <Force a={[620, 300]} b={[620, 110]} c={RED} />
          <T x={655} y={130} a="start" s={36} c={RED}>앞쪽이 밀린다</T>
          <T x={500} y={560} s={50} c={RED}>뒤집힌다</T>
        </>
      )}
      {fig.on === 'spin' && (
        <>
          <path d="M300 240 A190 46 0 0 1 660 240" fill="none" stroke={YEL} strokeWidth={13} />
          <Arrow x={664} y={246} r={62} c={YEL} k={2.4} />
          <path d="M660 402 A190 46 0 0 1 300 402" fill="none" stroke={YEL} strokeWidth={13} />
          <Arrow x={296} y={396} r={-118} c={YEL} k={2.4} />
          <T x={500} y={560} s={50} c={GREEN}>기울지 않는다</T>
        </>
      )}
      {fig.on !== 'lift' && <Force a={[740, 320]} b={[930, 320]} c={WHITE} />}
      {fig.on !== 'lift' && <T x={835} y={385} s={34}>가는 방향</T>}
      <T x={500} y={655} s={42}>{fig.text}</T>
    </Frame>
  )
}

/* ───────── 공기 저항 ───────── */
function Slow({ fig }: { fig: Extract<SciFig, { kind: 'slow' }> }) {
  const xy = (x: number, v: number): XY => [120 + x * 80, 560 - v * 8.6]
  const pts = Array.from({ length: 51 }, (_, i) => xy(i / 5, slowed(fig.v, i / 5, SHUTTLE)).join(' '))
  return (
    <Frame title={fig.text}>
      <Line a={[120, 70]} b={[120, 560]} w={6} />
      <Line a={[120, 560]} b={[960, 560]} w={6} />
      <T x={120} y={36} s={34}>속도</T>
      <T x={960} y={598} a="end" s={34}>간 거리</T>
      <Line a={xy(0, fig.v)} b={xy(10, fig.v)} c={SUB} w={8} dash />
      <T x={940} y={92} a="end" s={36} c={SUB}>공기가 없다면</T>
      {fig.air && <path d={`M${pts.join(' L')}`} fill="none" stroke={YEL} strokeWidth={11} strokeLinecap="round" />}
      {fig.marks?.map((m) => {
        const p = xy(m, slowed(fig.v, m, SHUTTLE))
        return (
          <g key={m}>
            <circle cx={p[0]} cy={p[1]} r={17} fill={GREEN} stroke={DARK} strokeWidth={4} />
            <T x={Math.min(p[0] + 20, 960)} y={p[1] - (m > 8 ? 96 : 46)} a={m > 8 ? 'end' : 'start'} s={36} c={GREEN}>{`${m} m · ${slowed(fig.v, m, SHUTTLE).toFixed(0)} m/s`}</T>
          </g>
        )
      })}
      <T x={500} y={655} s={42} c={YEL}>{fig.text}</T>
    </Frame>
  )
}
/** 콕이 원점, 깃털이 +x 쪽으로 뻗은 셔틀콕 */
function Cock({ x, y, r, faint }: { x: number; y: number; r: number; faint?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`} opacity={faint ? 0.3 : 1}>
      <path d="M10 -26 L190 -86 L190 86 L10 26Z" fill="#dfe6ee" stroke={DARK} strokeWidth={5} strokeLinejoin="round" />
      {[-50, 0, 50].map((d) => <path key={d} d={`M14 ${d * 0.35} L190 ${d}`} stroke="#8b97a6" strokeWidth={4} />)}
      <path d="M82 -50 V50 M132 -66 V66" stroke="#8b97a6" strokeWidth={5} />
      <circle r={34} fill="#c98b4b" stroke={DARK} strokeWidth={5} />
    </g>
  )
}
function Shuttle({ fig }: { fig: Extract<SciFig, { kind: 'shuttle' }> }) {
  const drag = (a: XY, b: XY) => (
    <>
      <Force a={a} b={b} c={BLUE} />
      <T x={(a[0] + b[0]) / 2} y={a[1] + 62} s={36} c={BLUE}>공기 저항</T>
    </>
  )
  return (
    <Frame title={fig.text}>
      <Line a={[70, 190]} b={[70, 450]} c={RED} w={18} />
      <T x={40} y={500} a="start" s={34} c={RED}>라켓</T>
      <Cock x={150} y={320} r={0} faint={fig.on !== 'hit'} />
      {fig.on === 'hit' && <T x={250} y={180} s={36}>콕이 뒤에 있다</T>}
      {fig.on !== 'hit' && <Cock x={500} y={390} r={-90} faint={fig.on === 'fly'} />}
      {fig.on === 'turn' && drag([720, 230], [600, 230])}
      {fig.on === 'turn' && <T x={500} y={480} s={36}>깃털이 뒤로 밀린다</T>}
      {fig.on === 'fly' && <Cock x={900} y={320} r={180} />}
      {fig.on === 'fly' && <T x={810} y={180} s={36}>콕이 앞에 있다</T>}
      <Force a={[330, 570]} b={[690, 570]} c={WHITE} w={14} />
      <T x={300} y={570} a="end" s={36}>가는 방향</T>
      <T x={500} y={655} s={42} c={YEL}>{fig.text}</T>
    </Frame>
  )
}

/* ───────── 균형 · 차기 ───────── */
function Base({ fig }: { fig: Extract<SciFig, { kind: 'base' }> }) {
  const hand = fig.half < 0.1 // 물구나무: 손바닥이 기저면
  const k = hand ? 255 : 330
  const pose: Pose = hand ? 'handstand' : fig.turn ? 'curve' : fig.half > 0.2 ? 'wide' : 'narrow'
  const lean = fig.turn || hand ? 0 : (Math.atan2(fig.com[0], fig.com[1]) * 180) / Math.PI
  const foot: Stand = { n: pose, j: hand ? 'wrist_r' : fig.turn ? 'toe_l' : 'ankle_r', to: [500, 575], m: k, lean }
  if (pose === 'narrow' || pose === 'wide') foot.to = [500 - (spot(foot, 'ankle_l')[0] - 500) / 2, 575]
  const [x, y] = [500 + fig.com[0] * k, 590 - fig.com[1] * k]
  const [a, b] = [500 - fig.half * k, 500 + fig.half * k]
  // 곡선을 돌 때(turn)는 땅이 안쪽으로도 밀어 기저면 밖으로 기울어도 버틴다
  const ok = fig.turn || Math.abs(fig.com[0]) <= fig.half
  const c = ok ? GREEN : RED
  return (
    <Frame title={`${fig.text}: ${ok ? '버틴다' : '넘어간다'}`}>
      <Ground y={594} />
      <Body3d {...foot} />
      <Line a={[a, 594]} b={[b, 594]} c={c} w={20} />
      <Line a={[x, y]} b={[x, 580]} c={c} w={7} dash />
      <Com p={[x, y]} />
      <T x={x + 44} y={y} a="start" s={36} c={YEL}>무게중심</T>
      {!fig.turn && <T x={a - 24} y={560} a="end" s={36} c={c}>기저면</T>}
      <T x={970} y={60} a="end" s={52} c={c}>{fig.turn ? '돌면서 버틴다' : ok ? '버틴다' : '넘어간다'}</T>
      {fig.turn && <Force a={[b + 190, 540]} b={[b + 30, 540]} c={GREEN} />}
      {fig.turn && <T x={970} y={480} a="end" s={36} c={GREEN}>안쪽으로 미는 힘</T>}
      <T x={500} y={660} s={40}>{fig.text}</T>
    </Frame>
  )
}
/** 넓적다리 · 종아리 각도: 곧게 아래 = 0, 앞(오른쪽) = + */
const order = ['back', 'thigh', 'hit'] as const
function Kick({ fig }: { fig: Extract<SciFig, { kind: 'kick' }> }) {
  const at = (on: (typeof order)[number]): Stand => ({ n: `kick-${on}`, j: 'toe_l', to: [470, 592], m: 330 })
  const hip = spot(at(fig.on), 'hip_r')
  return (
    <Frame title={fig.text}>
      <Ground y={600} />
      <circle cx={640} cy={560} r={36} fill={WHITE} stroke={DARK} strokeWidth={5} />
      {order.slice(0, order.indexOf(fig.on)).map((o) => <Body3d key={o} {...at(o)} o={0.18} />)}
      <Body3d {...at(fig.on)} />
      <Dot p={hip} name="고관절" left lit={fig.on !== 'hit'} />
      <Dot p={spot(at(fig.on), 'knee_r')} name="무릎" lit={fig.on !== 'back'} />
      {fig.on === 'hit' && <Force a={[700, 540]} b={[900, 440]} c={GREEN} />}
      <T x={500} y={660} s={42} c={YEL}>{fig.text}</T>
    </Frame>
  )
}
function Strike({ fig }: { fig: Extract<SciFig, { kind: 'strike' }> }) {
  // 오른쪽으로 차 보내는 것을 위에서 본 그림: 차는 사람의 오른쪽 = 화면 아래
  const s = { mid: 0, right: 1, left: -1 }[fig.at]
  const y = 320 + s * 88
  const mid = s === 0
  const c = mid ? WHITE : YEL
  return (
    <Frame title={`${fig.text}: ${mid ? '돌지 않는다' : s > 0 ? '왼쪽으로 휜다' : '오른쪽으로 휜다'}`}>
      <path d={`M560 320 ${mid ? 'H880' : `Q760 320 910 ${320 - s * 170}`}`} fill="none" stroke={c} strokeWidth={9} strokeDasharray="20 14" />
      <Arrow x={mid ? 890 : 914} y={mid ? 320 : 320 - s * 176} r={mid ? 0 : -s * 48} c={c} k={2.6} />
      {mid ? <circle cx={430} cy={320} r={140} fill="#ff9d5c" stroke={DARK} strokeWidth={5} /> : <Ball c={[430, 320]} r={140} back={s > 0} />}
      <circle cx={430} cy={320} r={10} fill={DARK} />
      <Force a={[90, y]} b={[430 - Math.sqrt(140 ** 2 - (s * 88) ** 2), y]} c={RED} w={20} />
      <T x={90} y={y + (s < 0 ? -50 : 50)} a="start" s={36} c={RED}>차는 힘</T>
      <T x={970} y={34} a="end" s={32} c={SUB}>위에서 본 모습</T>
      <T x={500} y={570} s={50} c={c}>{mid ? '돌지 않는다' : s > 0 ? '왼쪽으로 휜다' : '오른쪽으로 휜다'}</T>
      <T x={500} y={650} s={38}>{fig.text}</T>
    </Frame>
  )
}

/* ───────── 멀리뛰기: 무게중심의 길과 발 ───────── */
const LINE_X = 170
const HEEL: XY = [880, 556]
/** 몸 = 자세 그림 + 무게중심(고관절에서 조금 위 앞) */
const J_OFF: Stand = { n: 'takeoff', j: 'toe_r', to: [LINE_X, 566], m: 240 }
const J_LAND: Stand = { n: 'legs-forward', j: 'ankle_r', to: HEEL, m: 240 }
const J_SIT: Stand = { n: 'land-sit', j: 'ankle_r', to: HEEL, m: 240 }
const comOf = (s: Stand): XY => { const h = spot(s, 'hip_r'); return [h[0] + 0.07 * s.m, h[1] - 0.09 * s.m] }
const [COM0, COM1] = [comOf(J_OFF), comOf(J_LAND)]
/** 이륙 ~ 착지 무게중심 길 (2차 곡선) */
const com = (s: number): XY => [COM0[0] + (COM1[0] - COM0[0]) * s, COM0[1] + (COM1[1] - COM0[1]) * s - 4 * 80 * s * (1 - s)]
/** 무게중심이 c에 오도록 놓기 */
const inAir = (n: Pose, c: XY): Stand => ({ n, j: 'hip_r', to: [c[0] - 0.07 * 240, c[1] + 0.09 * 240], m: 240 })
const Body = ({ s, faint }: { s: Stand; faint?: boolean }) => (
  <g opacity={faint ? 0.3 : 1}>
    <Body3d {...s} />
    <Com p={comOf(s)} />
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
  let body: ReactNode
  if (on === 'air-back' || on === 'air-front') {
    body = (
      <>
        {path}
        <Body s={inAir(on === 'air-back' ? 'hang' : 'legs-forward', com(0.55))} />
      </>
    )
  } else if (on === 'reach' || on === 'sit') {
    const reach = on === 'reach'
    const s = reach ? J_LAND : J_SIT
    const c = comOf(s)
    const seat = c[0] - 40
    body = (
      <>
        <Body s={s} />
        <Force a={[c[0] + 40, c[1] - 20]} b={reach ? [930, 330] : [c[0] - 30, 560]} c={reach ? GREEN : RED} w={14} />
        <T x={reach ? 560 : 330} y={reach ? 190 : 250} s={40} c={reach ? GREEN : RED}>{reach ? '무게중심이 발을 넘어간다' : '발을 못 넘고 주저앉는다'}</T>
        {!reach && <Dim a={LINE_X} b={seat} c={RED} y={600} text="기록이 짧아진다" />}
        {reach && <Dim a={LINE_X} b={HEEL[0]} c={GREEN} y={600} text="발뒤꿈치까지가 기록" />}
      </>
    )
  } else {
    const show = (p: typeof on) => on === 'all' || on === p
    body = (
      <>
        {show('flight') && <Body3d {...inAir('hang', com(0.42))} o={on === 'all' ? 0.55 : 1} />}
        {path}
        <Body s={J_OFF} faint={!show('takeoff')} />
        <Body s={J_LAND} faint={!show('landing')} />
        {show('takeoff') && <Dim a={LINE_X} b={COM0[0]} c={BLUE} y={600} text="이륙" />}
        {show('flight') && <Dim a={COM0[0]} b={COM1[0]} c={YEL} y={600} text="비행" />}
        {show('landing') && <Dim a={COM1[0]} b={HEEL[0]} c={GREEN} y={600} text="착지" />}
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
    case 'shot':
      return <Shot fig={fig} />
    case 'ring':
      return <Ring fig={fig} />
    case 'spin':
      return <Spin fig={fig} />
    case 'wobble':
      return <Wobble fig={fig} />
    case 'net':
      return <Net fig={fig} />
    case 'tuck':
      return <Tuck fig={fig} />
    case 'disc':
      return <Disc fig={fig} />
    case 'lean':
      return <Lean fig={fig} />
    case 'slow':
      return <Slow fig={fig} />
    case 'shuttle':
      return <Shuttle fig={fig} />
    case 'base':
      return <Base fig={fig} />
    case 'kick':
      return <Kick fig={fig} />
    case 'strike':
      return <Strike fig={fig} />
    case 'jump':
      return <Jump fig={fig} />
  }
}
