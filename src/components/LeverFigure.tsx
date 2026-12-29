import type { ReactNode } from 'react'
import type { MechFig } from '../data/bodyDecks'
import { Body3d, pin, spot } from './Body3d'
import { Arrow, Frame, T, WHITE } from './bodyFigKit'

/** 지레 그림 (몸은 3D 해부 모형, 나머지는 직접 그린 SVG). 모든 장에서 받침점 = 노란 삼각형, 힘점 = 빨간 동그라미, 작용점 = 파란 네모 */
type XY = [number, number]
type P = 'F' | 'E' | 'L'
const YEL = '#ffd60a'
const COLOR: Record<P, string> = { F: YEL, E: '#ff6b74', L: '#6ea8ff' }
const NAME: Record<P, string> = { F: '받침점', E: '힘점', L: '작용점' }
const DARK = '#12161d'
const SUB = '#aeb6c4'
const GREY = '#8d97a8'

interface Lever {
  cls: 1 | 2 | 3
  F: XY
  E: XY
  L: XY
  eDir: XY
  lDir: XY
  /** 이름표 자리 */
  at: Record<P, XY>
  /** 작용점에 걸리는 것 */
  load: string
  title: string
}
const UP: XY = [0, -1]
const DOWN: XY = [0, 1]
const HEEL = { n: 'heel', j: 'toe_r', to: [700, 548] as XY, m: 1600 } as const
const heelAt = (j: string) => spot(HEEL, j).map(Math.round) as XY
export const LEVERS = {
  seesaw: { cls: 1, F: [500, 380], E: [820, 330], L: [180, 330], eDir: DOWN, lDir: DOWN, at: { F: [500, 520], E: [820, 130], L: [180, 130] }, load: '들리는 쪽의 무게', title: '시소' },
  barrow: { cls: 2, F: [170, 500], E: [860, 360], L: [430, 330], eDir: UP, lDir: DOWN, at: { F: [170, 630], E: [860, 170], L: [430, 520] }, load: '짐의 무게', title: '외바퀴 손수레' },
  tweezers: { cls: 3, F: [120, 350], E: [430, 262], L: [850, 322], eDir: DOWN, lDir: UP, at: { F: [150, 470], E: [430, 170], L: [820, 90] }, load: '물건이 버티는 힘', title: '핀셋' },
  head: { cls: 1, F: [470, 420], E: [320, 380], L: [610, 300], eDir: DOWN, lDir: DOWN, at: { F: [640, 470], E: [170, 380], L: [820, 300] }, load: '머리의 무게', title: '목 신전' },
  heel: { cls: 2, F: [700, 548], E: [heelAt('calcaneus:r')[0] - 40, heelAt('calcaneus:r')[1] - 10], L: heelAt('ankle_r'), eDir: UP, lDir: DOWN, at: { F: [850, 520], E: [200, 400], L: [730, 330] }, load: '몸무게', title: '발목 저측굴곡' },
  arm: { cls: 3, F: [300, 420], E: [390, 420], L: [790, 420], eDir: UP, lDir: DOWN, at: { F: [150, 420], E: [510, 330], L: [790, 210] }, load: '아령의 무게', title: '팔꿈치 굴곡' },
  knee: { cls: 3, F: [440, 250], E: [525, 289], L: [650, 418], eDir: [-0.53, -0.85], lDir: DOWN, at: { F: [390, 370], E: [660, 250], L: [830, 300] }, load: '정강이와 발의 무게', title: '무릎 신전' },
} satisfies Record<string, Lever>

/** 물건 · 뼈 (점 표시 아래에 깔린다) */
const SCENE: Record<keyof typeof LEVERS, ReactNode> = {
  seesaw: (
    <>
      <path d="M90 330 H910 V370 H90Z" fill="#7a5a3a" />
      <rect x={110} y={210} width={140} height={120} rx={14} fill="#3a4250" />
    </>
  ),
  barrow: (
    <>
      <path d="M170 500 L330 420 L880 360" stroke="#7a5a3a" strokeWidth={22} fill="none" strokeLinecap="round" />
      <path d="M265 250 H640 L575 408 H330Z" fill="#3a4250" />
      <path d="M560 405 V540" stroke="#7a5a3a" strokeWidth={16} />
      <circle cx={170} cy={500} r={72} fill="none" stroke={GREY} strokeWidth={18} />
    </>
  ),
  tweezers: (
    <>
      <path d="M120 350 Q400 500 860 384" fill="none" stroke="#4b5565" strokeWidth={24} strokeLinecap="round" />
      <path d="M120 350 Q400 200 860 316" fill="none" stroke="#c9d1de" strokeWidth={24} strokeLinecap="round" />
      <circle cx={880} cy={350} r={24} fill="#5c5448" />
    </>
  ),
  head: <Body3d n="neck" j="atlas:.*" to={[470, 420]} m={1950} />,
  heel: (
    <>
      <path d="M40 562 H960" stroke={GREY} strokeWidth={8} />
      <Body3d {...HEEL} />
    </>
  ),
  arm: <Body3d {...pin('arm-bone', ['elbow_r', 'knuckle_r'], [[300, 420], [790, 420]])} />,
  knee: <Body3d {...pin('knee-mid', ['knee_r', 'ankle_r'], [[440, 250], [732, 484]])} />,
}

/** 점 하나: 모양 + 힘 화살표 */
function Mark({ p, at: [x, y], dir, k = 1 }: { p: P | '?'; at: XY; dir?: XY; k?: number }) {
  const c = p === '?' ? WHITE : COLOR[p]
  const [tx, ty] = dir ? [x + dir[0] * 120 * k, y + dir[1] * 120 * k] : [x, y]
  return (
    <g>
      {dir && (
        <>
          <path d={`M${x} ${y} L${tx} ${ty}`} stroke={c} strokeWidth={14 * k} />
          <Arrow x={tx} y={ty} r={(Math.atan2(dir[1], dir[0]) * 180) / Math.PI} c={c} k={2 * k} />
        </>
      )}
      {p === 'F' && <path d={`M${x} ${y} l${42 * k} ${72 * k} h${-84 * k}Z`} fill={c} stroke={DARK} strokeWidth={5} />}
      {(p === 'E' || p === '?') && <circle cx={x} cy={y} r={24 * k} fill={c} stroke={DARK} strokeWidth={5} />}
      {p === 'L' && <rect x={x - 22 * k} y={y - 22 * k} width={44 * k} height={44 * k} fill={c} stroke={DARK} strokeWidth={5} />}
      {p === '?' && <T x={x} y={y + 1} c={DARK}>?</T>}
    </g>
  )
}

function LeverFig({ fig }: { fig: Extract<MechFig, { kind: 'lever' }> }) {
  const l: Lever = LEVERS[fig.of]
  const lit = (p: P) => !fig.on || fig.on.includes(p)
  const pts = (['F', 'L', 'E'] as const).filter(lit)
  return (
    <Frame title={fig.ask ? `${l.title}: 물음표 자리 맞히기` : `${l.title}: ${l.cls}종 지레`}>
      {SCENE[fig.of]}
      {pts.map((p) => (
        <Mark key={p} p={fig.ask === p ? '?' : p} at={l[p]} dir={p === 'E' ? l.eDir : p === 'L' ? l.lDir : undefined} />
      ))}
      {pts.map((p) => (
        <g key={p}>
          <T x={l.at[p][0]} y={l.at[p][1]} s={40} c={fig.ask === p ? WHITE : COLOR[p]}>{fig.ask === p ? '?' : NAME[p]}</T>
          {p === 'L' && <T x={l.at.L[0]} y={l.at.L[1] + 42} s={30}>{l.load}</T>}
        </g>
      ))}
      <T x={fig.of === 'head' ? 30 : 500} y={fig.of === 'head' ? 60 : 660} a={fig.of === 'head' ? 'start' : 'middle'} s={42} c={WHITE}>{fig.ask ? l.title : fig.on ? `${l.title}${fig.of === 'arm' ? ' (아령 들기)' : ''}` : `${l.title} = ${l.cls}종`}</T>
    </Frame>
  )
}

function Classes({ fig }: { fig: Extract<MechFig, { kind: 'classes' }> }) {
  const rows: { cls: 1 | 2 | 3; order: P[]; e: XY }[] = [
    { cls: 1, order: ['L', 'F', 'E'], e: DOWN },
    { cls: 2, order: ['F', 'L', 'E'], e: UP },
    { cls: 3, order: ['F', 'E', 'L'], e: UP },
  ]
  const xs = [310, 565, 820]
  return (
    <Frame title="지레 세 가지: 가운데에 무엇이 있나">
      {rows.map(({ cls, order, e }, i) => {
        const y = 120 + i * 225
        return (
          <g key={cls} opacity={fig.on.includes(cls) ? 1 : 0.2}>
            <T x={40} y={y - 18} a="start" s={56}>{cls}종</T>
            <T x={40} y={y + 40} a="start" s={30} c={COLOR[order[1]]}>가운데 {NAME[order[1]]}</T>
            <path d={`M280 ${y} H850`} stroke="#5a6475" strokeWidth={16} strokeLinecap="round" />
            {order.map((p, n) => (
              <g key={p}>
                <Mark p={p} at={[xs[n], y]} dir={p === 'E' ? e : p === 'L' ? DOWN : undefined} k={0.6} />
                <T x={xs[n] + (p === 'F' ? 0 : 34)} y={p === 'F' ? y + 68 : y + (p === 'E' && e === UP ? -44 : 44)} a={p === 'F' ? 'middle' : 'start'} s={30} c={COLOR[p]}>{NAME[p]}</T>
              </g>
            ))}
          </g>
        )
      })}
    </Frame>
  )
}

const PLANES = {
  sagittal: { name: '시상면', axis: '좌우 축', move: '앞구르기 · 무릎 굴곡' },
  frontal: { name: '이마면', axis: '앞뒤 축', move: '옆돌기 · 팔 옆으로 들기' },
  transverse: { name: '수평면', axis: '위아래 축', move: '제자리 돌기 · 고개 젓기' },
}
function Plane({ fig }: { fig: Extract<MechFig, { kind: 'plane' }> }) {
  const p = PLANES[fig.on]
  const c: XY = [500, 310]
  // 비스듬히 본 세 방향: 좌우 · 위아래 · 앞뒤
  const X: XY = [1, 0]
  const Y: XY = [0, 1]
  const Z: XY = [0.72, -0.42]
  const [u, v, ax] = ({ sagittal: [Z, Y, X], frontal: [X, Y, Z], transverse: [X, Z, Y] } as const)[fig.on]
  const at = (a: number, b: number): XY => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b]
  const quad = [at(-200, -200), at(200, -200), at(200, 200), at(-200, 200)]
  const arc = Array.from({ length: 41 }, (_, i) => at(Math.cos((i / 40) * 5 - 0.6) * 165, Math.sin((i / 40) * 5 - 0.6) * 165))
  const [q, e] = [arc[39], arc[40]]
  const end = (s: number): XY => [c[0] + ax[0] * s, c[1] + ax[1] * s]
  const [a1, a2] = [end(-310), end(310)]
  return (
    <Frame title={`${p.name}과 ${p.axis}: ${p.move}`}>
      <path d={`M${a1} L${a2}`} stroke={WHITE} strokeWidth={10} strokeDasharray="22 14" />
      <Body3d n={`plane-${fig.on}`} j="lumbar" to={[500, 318]} m={290} />
      <path d={`M${quad.map((x) => x.join(' ')).join(' L')}Z`} fill={YEL} fillOpacity={0.16} stroke={YEL} strokeWidth={6} />
      <path d={`M${arc.map((x) => x.map(Math.round).join(' ')).join(' L')}`} fill="none" stroke="#5ff0a5" strokeWidth={12} />
      <Arrow x={e[0]} y={e[1]} r={(Math.atan2(e[1] - q[1], e[0] - q[0]) * 180) / Math.PI} c="#5ff0a5" k={2.6} />
      <T x={30} y={50} a="start" s={50} c={YEL}>{p.name}</T>
      <T x={970} y={50} a="end" s={42}>{p.axis}</T>
      <T x={500} y={660} s={42} c="#5ff0a5">{p.move}</T>
    </Frame>
  )
}

/** 교재 예제의 값: 거리 cm, 질량 kg (OpenStax College Physics 2e 예제 9.4) */
export const ARM_EX = { effort: 4, fore: 16, load: 38, foreKg: 2.5, loadKg: 4, g: 9.8 }
export const bicepsForce = () => ((ARM_EX.fore * ARM_EX.foreKg + ARM_EX.load * ARM_EX.loadKg) * ARM_EX.g) / ARM_EX.effort

function Torque({ fig }: { fig: Extract<MechFig, { kind: 'torque' }> }) {
  const { effort, fore, load, foreKg, loadKg, g } = ARM_EX
  if (fig.on === 'calc') {
    const rows: [string, string, string][] = [
      ['책의 무게', `${(loadKg * g).toFixed(1)} N × ${load} cm`, COLOR.L],
      ['+ 아래팔 무게', `${foreKg * g} N × ${fore} cm`, COLOR.L],
      ['= 근육의 힘', `? N × ${effort} cm`, COLOR.E],
    ]
    return (
      <Frame title="아래팔로 책을 들고 있을 때 근육의 힘 계산">
        {rows.map(([a, b, c], i) => (
          <g key={a}>
            <rect x={40} y={36 + i * 128} width={920} height={108} rx={24} fill="#232a35" />
            <T x={80} y={91 + i * 128} a="start" s={44} c={c}>{a}</T>
            <T x={920} y={91 + i * 128} a="end" s={48}>{b}</T>
          </g>
        ))}
        <T x={500} y={490} s={68} c={COLOR.E}>근육의 힘 약 {Math.round(bicepsForce())} N</T>
        <T x={500} y={580} s={42}>팔과 책 무게를 더한 것의 약 7배</T>
        <T x={500} y={655} s={30} c={SUB}>교재 예제의 값</T>
      </Frame>
    )
  }
  const k = fig.on === 'bent' ? 15 : 16
  const deg = fig.on === 'bent' ? 60 : 0
  const cos = Math.cos((deg * Math.PI) / 180)
  const sin = Math.sin((deg * Math.PI) / 180)
  const elbow: XY = [200, fig.on === 'bent' ? 580 : 400]
  const on = (cm: number): XY => [elbow[0] + cm * k * cos, elbow[1] - cm * k * sin]
  const hand = on(load)
  const dim = (x2: number, y: number, c: string, text: string) => (
    <g>
      <path d={`M${elbow[0]} ${y} H${x2}`} stroke={c} strokeWidth={8} />
      <path d={`M${elbow[0]} ${y - 18} V${y + 18} M${x2} ${y - 18} V${y + 18}`} stroke={c} strokeWidth={6} />
      <T x={Math.max(x2 + 20, 0)} y={y} a="start" s={36} c={c}>{text}</T>
    </g>
  )
  return (
    <Frame title={fig.on === 'bent' ? '팔을 굽히면 무게까지의 수직 거리가 짧아진다' : '힘팔과 저항팔'}>
      <Body3d {...pin(fig.on === 'bent' ? 'arm-60' : 'arm-bone', ['elbow_r', 'knuckle_r'], [elbow, hand])} />
      {fig.on === 'bent' && <path d={`M${hand[0]} ${hand[1]} V655`} stroke={COLOR.L} strokeWidth={5} strokeDasharray="14 10" />}
      <Mark p="F" at={elbow} k={0.7} />
      <Mark p="L" at={hand} dir={DOWN} k={0.8} />
      {fig.on === 'arms' && <Mark p="E" at={on(effort)} dir={UP} k={0.8} />}
      {fig.on === 'arms' && dim(on(effort)[0], 510, COLOR.E, `힘팔 ${effort} cm`)}
      {dim(hand[0], fig.on === 'bent' ? 655 : 590, COLOR.L, `${fig.on === 'bent' ? '저항팔' : ''} ${Math.round(load * cos)} cm`)}
      {fig.on === 'arms' && <T x={470} y={556} s={36} c={COLOR.L}>저항팔</T>}
      {fig.on === 'bent' && <T x={960} y={90} a="end" s={40}>팔을 60° 굽혀 올리면</T>}
      {fig.on === 'bent' && <T x={960} y={150} a="end" s={40} c={COLOR.L}>저항팔이 반으로</T>}
      {fig.on === 'arms' && <T x={960} y={90} a="end" s={40}>관절에서 힘의 선까지</T>}
      {fig.on === 'arms' && <T x={960} y={146} a="end" s={40}>가장 짧은 거리</T>}
    </Frame>
  )
}

/** 힘은 손해, 거리 · 빠르기는 이득 (팔 길이 비율 4 : 38) */
function Gain({ fig }: { fig: Extract<MechFig, { kind: 'gain' }> }) {
  const elbow: XY = [190, 480]
  const pt = (cm: number, deg: number): XY => [elbow[0] + cm * 19 * Math.cos((deg * Math.PI) / 180), elbow[1] - cm * 19 * Math.sin((deg * Math.PI) / 180)]
  const ratio = (ARM_EX.load / ARM_EX.effort).toFixed(1)
  const sweep = (cm: number) => `M${pt(cm, 0)} A${cm * 19} ${cm * 19} 0 0 0 ${pt(cm, 30)}`
  return (
    <Frame title={fig.on === 'force' ? '힘은 손해: 근육이 무게보다 훨씬 큰 힘을 낸다' : '빠르기는 이득: 조금 짧아져도 손은 크게 움직인다'}>
      {fig.on === 'speed' && <Body3d {...pin('arm-30', ['elbow_r', 'knuckle_r'], [elbow, pt(38, 30)])} o={0.4} />}
      <Body3d {...pin('arm-bone', ['elbow_r', 'knuckle_r'], [elbow, pt(38, 0)])} />
      <Mark p="F" at={elbow} k={0.8} />
      {fig.on === 'force' ? (
        <>
          <path d={`M${pt(4, 0)[0] + 90} 440 V150`} stroke={COLOR.E} strokeWidth={34} />
          <Arrow x={pt(4, 0)[0] + 90} y={140} r={-90} c={COLOR.E} k={4} />
          <Mark p="L" at={pt(38, 0)} dir={DOWN} k={0.6} />
          <T x={410} y={200} a="start" s={44} c={COLOR.E}>근육의 큰 힘</T>
          <T x={840} y={400} s={40} c={COLOR.L}>손의 무게</T>
          <T x={500} y={650} s={44} c={YEL}>힘은 손해</T>
        </>
      ) : (
        <>
          <path d={sweep(4)} fill="none" stroke={COLOR.E} strokeWidth={14} />
          <path d={sweep(38)} fill="none" stroke={COLOR.L} strokeWidth={14} />
          <Arrow x={pt(38, 30)[0]} y={pt(38, 30)[1]} r={-120} c={COLOR.L} k={2.6} />
          <T x={236} y={545} a="start" s={40} c={COLOR.E}>붙은 곳 1</T>
          <T x={560} y={150} a="end" s={48} c={COLOR.L}>손은 {ratio}배</T>
          <T x={500} y={650} s={44} c={YEL}>거리 · 빠르기는 이득</T>
        </>
      )}
    </Frame>
  )
}

/** 계산을 위한 예시 숫자: 20 N 아령을 어깨에서 20 cm / 60 cm */
const REACH = { near: 20, far: 60, n: 20 }
export const reachTorque = (on: 'near' | 'far') => (REACH[on] / 100) * REACH.n
function Reach({ fig }: { fig: Extract<MechFig, { kind: 'reach' }> }) {
  const x = 260 + REACH[fig.on] * 9
  const far = fig.on === 'far'
  const me = { n: far ? 'reach-far' : 'reach-near', j: 'shoulder_r', to: [260, 300] as XY, m: 900 } as const
  const y = spot(me, 'knuckle_r')[1]
  return (
    <Frame title={far ? '아령을 몸에서 멀리' : '아령을 몸 가까이'}>
      <Body3d {...me} />
      <Mark p="F" at={[260, 300]} k={0.6} />
      <Mark p="L" at={[x, y]} dir={DOWN} k={0.9} />
      <path d={`M260 520 H${x} M260 500 V540 M${x} 500 V540`} stroke={COLOR.L} strokeWidth={8} />
      <T x={far ? 640 : x + 30} y={far ? 480 : 520} a={far ? 'middle' : 'start'} s={42} c={COLOR.L}>어깨에서 {REACH[fig.on]} cm</T>
      <T x={960} y={90} a="end" s={48} c={YEL}>돌림힘 {reachTorque(fig.on)} N·m</T>
      <T x={620} y={620} s={38}>{REACH.n} N 아령 (예시 숫자)</T>
    </Frame>
  )
}

function Bat({ fig }: { fig: Extract<MechFig, { kind: 'bat' }> }) {
  const short = fig.on === 'short'
  const px = short ? 300 : 130
  return (
    <Frame title={short ? '배트를 짧게 잡으면' : '배트를 길게 잡으면'}>
      <path d="M100 318 H420 Q600 316 700 292 H880 Q916 330 880 368 H700 Q600 344 420 342 H100Z" fill="#c79a5b" />
      <rect x={88} y={306} width={22} height={48} rx={8} fill="#c79a5b" />
      <circle cx={px} cy={330} r={30} fill="none" stroke={YEL} strokeWidth={10} />
      <circle cx={px} cy={330} r={8} fill={YEL} />
      <T x={px} y={410} s={38} c={YEL}>도는 축</T>
      <circle cx={760} cy={330} r={30} fill={COLOR.L} stroke={DARK} strokeWidth={5} />
      <T x={760} y={410} s={38} c={COLOR.L}>무거운 쪽</T>
      <path d={`M${px} 220 H760 M${px} 200 V240 M760 200 V240`} stroke={WHITE} strokeWidth={8} />
      <T x={(px + 760) / 2} y={170} s={44}>{short ? '가까워진다' : '멀다'}</T>
      <T x={500} y={520} s={48} c="#5ff0a5">{short ? '돌리기 쉽다' : '돌리기 어렵다'}</T>
      <T x={500} y={620} s={36} c={SUB}>지레가 아니라 「회전 관성」 이야기</T>
    </Frame>
  )
}

export default function LeverFigure({ fig }: { fig: MechFig }) {
  switch (fig.kind) {
    case 'lever':
      return <LeverFig fig={fig} />
    case 'classes':
      return <Classes fig={fig} />
    case 'plane':
      return <Plane fig={fig} />
    case 'torque':
      return <Torque fig={fig} />
    case 'gain':
      return <Gain fig={fig} />
    case 'reach':
      return <Reach fig={fig} />
    case 'bat':
      return <Bat fig={fig} />
  }
}
