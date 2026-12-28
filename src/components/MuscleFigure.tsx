import type { MuscleFig } from '../data/bodyDecks'
import { Arrow, Frame, T, WHITE } from './bodyFigKit'

/** 근육 그림 (직접 그린 SVG). 마이오신 = 파랑 굵은 막대, 액틴 = 주황 가는 막대, 칼슘 = 초록 점으로 모든 장에서 같다 */
const MYOSIN = '#4f86f7'
const ACTIN = '#ff9f43'
const CA = '#5ff0a5'
const YEL = '#ffd60a'
const MUSCLE = '#d9535f'
const MUSCLE_OFF = '#6b3b43'
const TENDON = '#e9edf5'
const BONE = '#f3e3cf'
const DARK = '#12161d'
const SUB = '#aeb6c4'

/** 근절의 크기 (그림 단위). 필라멘트 길이는 쉴 때와 수축할 때가 같다 */
export const SARCO = { rest: 860, short: 720, thin: 340, thick: 540 }

/** 근절 한 칸. k = 줄인 배율, y = 가운데 */
function Sarco({ y, state, lit, k = 1 }: { y: number; state: 'rest' | 'short'; lit?: 'z' | 'thick' | 'thin' | 'overlap'; k?: number }) {
  const half = SARCO[state] / 2
  const o = (p: 'z' | 'thick' | 'thin') => (!lit || lit === p || (lit === 'overlap' && p !== 'z') ? 1 : 0.28)
  const rows = [-78, 0, 78]
  return (
    <g transform={`translate(500 ${y}) scale(${k})`}>
      {lit === 'overlap' && [-1, 1].map((s) => <rect key={s} x={s < 0 ? -SARCO.thick / 2 : half - SARCO.thin} y={-128} width={SARCO.thick / 2 - (half - SARCO.thin)} height={256} fill={YEL} fillOpacity={0.28} stroke={YEL} strokeWidth={4} strokeDasharray="14 10" />)}
      <g opacity={o('thick')}>
        {rows.map((r) => (
          <g key={r}>
            <rect className="thick" x={-SARCO.thick / 2} y={r - 13} width={SARCO.thick} height={26} rx={13} fill={MYOSIN} />
            {[-230, -190, -150, -110, 110, 150, 190, 230].map((x) => (
              <path key={x} d={`M${x} ${r - 12} l${x < 0 ? -10 : 10} -15 M${x} ${r + 12} l${x < 0 ? -10 : 10} 15`} stroke={MYOSIN} strokeWidth={9} strokeLinecap="round" />
            ))}
          </g>
        ))}
      </g>
      <g opacity={o('thin')}>
        {[-117, -39, 39, 117].map((r) => (
          <g key={r}>
            <rect className="thin" x={-half} y={r - 6} width={SARCO.thin} height={12} rx={6} fill={ACTIN} />
            <rect className="thin" x={half - SARCO.thin} y={r - 6} width={SARCO.thin} height={12} rx={6} fill={ACTIN} />
          </g>
        ))}
      </g>
      <g opacity={o('z')}>
        {[-half, half].map((x) => (
          <path key={x} d={`M${x} -150 l12 30 l-24 40 l24 40 l-24 40 l24 40 l-24 40 l12 40`} fill="none" stroke={WHITE} strokeWidth={11} strokeLinejoin="round" />
        ))}
      </g>
    </g>
  )
}

function Sarcomere({ fig }: { fig: Extract<MuscleFig, { kind: 'sarcomere' }> }) {
  if (fig.on === 'both') {
    const row = (state: 'rest' | 'short', y: number, name: string) => (
      <>
        <T x={500} y={y - 128} s={36} c={YEL}>{name}</T>
        <Sarco y={y} state={state} k={0.62} />
      </>
    )
    const [r, s] = [SARCO.rest * 0.31, SARCO.short * 0.31]
    return (
      <Frame title="쉴 때와 수축할 때의 근절 비교: 필라멘트 길이는 같고 겹친 곳이 늘어난다">
        {row('rest', 178, '쉴 때')}
        {row('short', 470, '수축할 때')}
        <path d={`M${500 - r} 278 V580 M${500 + r} 278 V580`} stroke={SUB} strokeWidth={3} strokeDasharray="10 10" />
        <Arrow x={500 - (r + s) / 2 - 2} y={470} r={0} c={YEL} k={1.8} />
        <Arrow x={500 + (r + s) / 2 + 2} y={470} r={180} c={YEL} k={1.8} />
        <T x={330} y={640} s={36} c={ACTIN}>액틴 길이 그대로</T>
        <T x={690} y={640} s={36} c="#9cc2ff">마이오신 길이 그대로</T>
      </Frame>
    )
  }
  const state = fig.on === 'short' ? 'short' : 'rest'
  const half = SARCO[state] / 2
  return (
    <Frame title={fig.on === 'short' ? '수축한 근절' : '쉬고 있는 근절'}>
      <Sarco y={330} state={state} lit={fig.lit} />
      <path d={`M${500 - half} 540 H${500 + half}`} stroke={SUB} strokeWidth={6} />
      <Arrow x={500 - half + 8} y={540} r={180} c={SUB} k={1.5} />
      <Arrow x={500 + half - 8} y={540} r={0} c={SUB} k={1.5} />
      <T x={500} y={590} s={38}>{fig.on === 'short' ? '근절이 짧아졌다' : '근절 한 칸'}</T>
      {fig.on === 'short' && (
        <>
          <Arrow x={46} y={330} r={0} c={YEL} k={2.4} />
          <Arrow x={954} y={330} r={180} c={YEL} k={2.4} />
        </>
      )}
      <T x={500 - half} y={138} s={36} a={fig.on === 'short' ? 'middle' : 'start'}>Z선</T>
      <T x={500 + half} y={138} s={36} a={fig.on === 'short' ? 'middle' : 'end'}>Z선</T>
      <rect x={236} y={652} width={34} height={14} rx={7} fill={ACTIN} />
      <T x={282} y={660} a="start" c={ACTIN}>액틴(가늘다)</T>
      <rect x={560} y={648} width={34} height={24} rx={12} fill={MYOSIN} />
      <T x={606} y={660} a="start" c="#9cc2ff">마이오신(굵다)</T>
    </Frame>
  )
}

const LEVELS = ['근육', '근섬유', '근원섬유', '근절']
function Level({ fig }: { fig: Extract<MuscleFig, { kind: 'level' }> }) {
  return (
    <Frame title="근육 → 근섬유 → 근원섬유 → 근절로 점점 작아진다">
      {LEVELS.map((name, i) => {
        const [x, y] = [20 + (i % 2) * 490, 20 + Math.floor(i / 2) * 340]
        const lit = fig.on === i + 1
        return (
          <g key={name} transform={`translate(${x} ${y})`} opacity={lit ? 1 : i + 1 < fig.on ? 0.6 : 0.25}>
            <rect width={470} height={320} rx={28} fill="#232a35" stroke={lit ? YEL : 'none'} strokeWidth={7} />
            <circle cx={48} cy={48} r={27} fill={lit ? YEL : '#3a4250'} />
            <T x={48} y={49} s={34} c={lit ? DARK : WHITE}>{i + 1}</T>
            <T x={92} y={50} s={42} a="start">{name}</T>
            {i === 0 && (
              <>
                <path d="M20 190 H112 M358 190 H450" stroke={TENDON} strokeWidth={22} strokeLinecap="round" />
                <path d="M92 190 Q160 96 235 96 Q310 96 378 190 Q310 284 235 284 Q160 284 92 190Z" fill={MUSCLE} />
                {[-60, -30, 0, 30, 60].map((d) => <path key={d} d={`M112 190 Q235 ${190 + d * 2.2} 358 190`} fill="none" stroke="#8e2f3a" strokeWidth={5} />)}
              </>
            )}
            {i === 1 && (
              <>
                {[[0, 128], [0, 196], [0, 264]].map(([, cy], n) => (
                  <g key={cy}>
                    <rect x={30} y={cy - 29} width={410} height={58} rx={29} fill={n === 1 ? MUSCLE : '#8e3a45'} />
                    {Array.from({ length: 15 }, (_, q) => <path key={q} d={`M${62 + q * 25} ${cy - 26} V${cy + 26}`} stroke="#7a2832" strokeWidth={5} />)}
                    <ellipse cx={120 + n * 90} cy={cy - 19} rx={20} ry={8} fill="#c9b3ff" />
                  </g>
                ))}
              </>
            )}
            {i === 2 && (
              <>
                {[128, 196, 264].map((cy, n) =>
                  Array.from({ length: 5 }, (_, q) => (
                    <g key={`${cy}-${q}`} opacity={n === 1 ? 1 : 0.55}>
                      <rect x={30 + q * 82} y={cy - 25} width={82} height={50} fill={ACTIN} fillOpacity={0.55} />
                      <rect x={46 + q * 82} y={cy - 25} width={50} height={50} fill={MYOSIN} />
                      <path d={`M${30 + q * 82} ${cy - 29} V${cy + 29} M${112 + q * 82} ${cy - 29} V${cy + 29}`} stroke={WHITE} strokeWidth={6} />
                    </g>
                  )),
                )}
              </>
            )}
            {i === 3 && (
              <g transform="translate(-15 40)">
                <g transform="translate(250 155) scale(0.47) translate(-500 0)">
                  <Sarco y={0} state="rest" />
                </g>
              </g>
            )}
          </g>
        )
      })}
    </Frame>
  )
}

const NERVE = { signal: '신경 신호가 도착', ach: '화학 신호를 내보낸다', spread: '근섬유 전체로 퍼진다', calcium: '창고에서 칼슘이 나온다', stop: '신호가 멈췄다', back: '칼슘을 창고로 되돌린다' }
function Nerve({ fig }: { fig: Extract<MuscleFig, { kind: 'nerve' }> }) {
  const at = Object.keys(NERVE).indexOf(fig.on)
  const bolt = (x: number, y: number, r = 0) => <path key={`${x}-${y}`} d="M6 -34 L-18 6 H0 L-8 36 L20 -8 H2Z" fill={YEL} transform={`translate(${x} ${y}) rotate(${r})`} />
  return (
    <Frame title={NERVE[fig.on]}>
      {/* 운동 신경 끝 */}
      <path d="M462 0 V120 Q462 176 372 196 Q342 206 350 238 Q360 262 400 262 H600 Q640 262 650 238 Q658 206 628 196 Q538 176 538 120 V0Z" fill="#b9a5ff" opacity={at <= 1 ? 1 : 0.35} />
      <T x={330} y={92} a="end">운동 신경</T>
      {at === 0 && [40, 125, 205].map((y) => bolt(500, y))}
      {/* 근섬유 */}
      <rect x={40} y={322} width={920} height={270} rx={60} fill={MUSCLE_OFF} stroke={at === 2 ? YEL : MUSCLE} strokeWidth={at === 2 ? 16 : 10} />
      <T x={70} y={290} a="start">근섬유</T>
      {at === 1 && [380, 430, 480, 530, 580, 620].map((x, i) => <circle key={x} cx={x} cy={282 + (i % 2) * 20} r={10} fill="#ff8ad1" />)}
      {at === 1 && <T x={672} y={280} a="start" s={32} c="#ff8ad1">아세틸콜린</T>}
      {at === 2 && [120, 280, 440, 600, 760, 890].map((x) => bolt(x, 346, 0))}
      {/* 칼슘 창고(근소포체)와 근원섬유 */}
      {[0, 1].map((i) => (
        <g key={i} opacity={at === 3 || at === 5 ? 1 : 0.55}>
          <rect x={130 + i * 390} y={396} width={350} height={62} rx={31} fill="#2f5d49" stroke={CA} strokeWidth={5} />
          <T x={305 + i * 390} y={428} s={32}>칼슘 창고</T>
        </g>
      ))}
      <rect x={90} y={516} width={820} height={34} rx={8} fill={MYOSIN} opacity={0.75} />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${130 + i * 74} 510 V556`} stroke={WHITE} strokeWidth={5} />)}
      {(at === 3 || at === 5) && (
        <>
          {[170, 230, 380, 440, 560, 620, 770, 830].map((x, i) => <circle key={x} cx={x} cy={478 + (i % 2) * 18} r={11} fill={CA} />)}
          <Arrow x={305} y={486} r={at === 3 ? 90 : -90} c={CA} k={2} />
          <Arrow x={695} y={486} r={at === 3 ? 90 : -90} c={CA} k={2} />
        </>
      )}
      {at === 5 && <T x={930} y={290} a="end" s={36} c={YEL}>ATP를 쓴다</T>}
      <T x={500} y={650} s={40} c={YEL}>{NERVE[fig.on]}</T>
    </Frame>
  )
}

const BRIDGE = {
  covered: ['붙을 자리가 덮여 있다', ''],
  open: ['칼슘이 붙어 자리가 열린다', ''],
  attach: ['머리가 액틴에 붙는다', 'ADP + 인산'],
  pull: ['머리가 꺾이며 끌어당긴다', ''],
  release: ['ATP가 붙어 떨어진다', 'ATP'],
  cock: ['머리를 다시 젖힌다', 'ADP + 인산'],
} as const
/** 액틴 구슬 두 칸만큼 당긴다 */
const PULL = 144
function Bridge({ fig }: { fig: Extract<MuscleFig, { kind: 'bridge' }> }) {
  const [text, tag] = BRIDGE[fig.on]
  const covered = fig.on === 'covered'
  const moved = fig.on === 'pull' || fig.on === 'release' || fig.on === 'cock'
  const bound = fig.on === 'attach' || fig.on === 'pull'
  const hx = fig.on === 'pull' || fig.on === 'release' ? 500 + PULL / 2 : 500 - PULL / 2
  const hy = bound ? 268 : 330
  const shift = moved ? PULL : 0
  return (
    <Frame title={text}>
      <T x={30} y={50} a="start" s={36} c={ACTIN}>액틴</T>
      {Array.from({ length: 17 }, (_, i) => 500 - PULL / 2 + (i - 9) * 72 + shift).map((x, i) => (
        <g key={i}>
          <circle cx={x} cy={170} r={37} fill={i === 9 ? '#ffc078' : ACTIN} stroke={i === 9 ? WHITE : '#b8651b'} strokeWidth={i === 9 ? 6 : 3} />
          <circle cx={x} cy={196} r={10} fill={YEL} stroke={DARK} strokeWidth={3} />
        </g>
      ))}
      {/* 가림 단백질: 자리를 덮거나 비켜난다 */}
      <path d={`M0 ${covered ? 198 : 146} ${Array.from({ length: 14 }, (_, i) => `q18 ${i % 2 ? 12 : -12} 72 0`).join(' ')}`} fill="none" stroke="#9b7bd6" strokeWidth={covered ? 30 : 14} strokeLinecap="round" />
      {covered ? <T x={970} y={262} a="end" c="#c9b3ff">가림 단백질</T> : [140, 356, 572, 788].map((x) => <circle key={x} cx={x + 36} cy={120} r={13} fill={CA} stroke={DARK} strokeWidth={3} />)}
      {!covered && <T x={970} y={64} a="end" s={36} c={CA}>칼슘</T>}
      {/* 마이오신 */}
      <rect x={0} y={500} width={1000} height={62} fill={MYOSIN} />
      <T x={30} y={470} a="start" s={36} c="#9cc2ff">마이오신</T>
      <path d={`M500 512 L${hx} ${hy}`} stroke={MYOSIN} strokeWidth={34} strokeLinecap="round" />
      <ellipse cx={hx} cy={hy} rx={52} ry={40} fill="#7ba5ff" stroke={bound ? YEL : WHITE} strokeWidth={6} />
      <T x={hx} y={hy + 1} s={32} c={DARK}>머리</T>
      {tag && (
        <g>
          <rect x={hx < 500 ? hx - 300 : hx + 74} y={hy + 20} width={226} height={58} rx={29} fill={tag === 'ATP' ? YEL : '#3a4250'} />
          <T x={hx < 500 ? hx - 187 : hx + 187} y={hy + 50} c={tag === 'ATP' ? DARK : WHITE}>{tag}</T>
        </g>
      )}
      {fig.on === 'pull' && (
        <>
          <path d="M600 60 H820" stroke={YEL} strokeWidth={18} />
          <Arrow x={832} y={60} r={0} c={YEL} k={2.6} />
        </>
      )}
      <T x={960} y={532} a="end" s={32}>근절 가운데 쪽</T>
      <Arrow x={978} y={532} r={0} k={1.2} />
      <T x={500} y={632} s={42} c={YEL}>{text}</T>
    </Frame>
  )
}

const JOBS = [
  ['떼어 낸다', '머리에 붙어 액틴에서 떨어지게'],
  ['다시 젖힌다', '쪼개지며 나온 에너지로'],
  ['칼슘을 되돌린다', '창고로 퍼 올리는 펌프'],
]
function Atp({ fig }: { fig: Extract<MuscleFig, { kind: 'atp' }> }) {
  return (
    <Frame title="ATP가 하는 세 가지 일">
      {JOBS.map(([name, line], i) => {
        const lit = fig.on >= i + 1
        const y = 30 + i * 222
        return (
          <g key={name}>
            <rect x={30} y={y} width={940} height={196} rx={28} fill={lit ? YEL : '#232a35'} />
            <circle cx={120} cy={y + 98} r={62} fill={lit ? DARK : '#3a4250'} />
            <T x={120} y={y + 99} s={40} c={lit ? YEL : SUB}>ATP</T>
            <T x={220} y={y + 72} a="start" s={54} c={lit ? DARK : SUB}>{name}</T>
            <T x={220} y={y + 138} a="start" s={38} c={lit ? DARK : SUB}>{line}</T>
          </g>
        )
      })}
    </Frame>
  )
}

type XY = [number, number]
const add = ([x, y]: XY, [dx, dy]: XY, k = 1): XY => [x + dx * k, y + dy * k]
/** 두 점 사이 근육: 짧을수록 두껍다. 양 끝은 힘줄 */
function Belly({ a, b, thick, on = true, tendon, bend = 0 }: { a: XY; b: XY; thick: number; on?: boolean; tendon?: boolean; bend?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const r = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  const t = 52
  return (
    <g transform={`translate(${a[0]} ${a[1]}) rotate(${r})`}>
      <path d={`M0 0 H${len}`} stroke={tendon ? YEL : TENDON} strokeWidth={tendon ? 22 : 16} strokeLinecap="round" />
      <path d={`M${t} 0 C${len * 0.3} ${-thick + bend} ${len * 0.7} ${-thick + bend} ${len - t} 0 C${len * 0.7} ${thick + bend} ${len * 0.3} ${thick + bend} ${t} 0Z`} fill={on ? MUSCLE : MUSCLE_OFF} stroke={on ? WHITE : 'none'} strokeWidth={4} />
      {[-0.4, 0, 0.4].map((k) => <path key={k} d={`M${t + 26} 0 Q${len / 2} ${k * thick * 1.7 + bend} ${len - t - 26} 0`} fill="none" stroke={on ? '#8e2f3a' : '#4a2a30'} strokeWidth={4} />)}
    </g>
  )
}
const Bone = ({ a, b, w = 34 }: { a: XY; b: XY; w?: number }) => (
  <g>
    <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={BONE} strokeWidth={w} strokeLinecap="round" />
    <circle cx={a[0]} cy={a[1]} r={w * 0.72} fill={BONE} />
    <circle cx={b[0]} cy={b[1]} r={w * 0.72} fill={BONE} />
  </g>
)

/** 아래팔 각도 (수평에서 아래로 +) */
const ARM = { up: -48, hold: 0, down: 46 }
export function armOf(pose: keyof typeof ARM) {
  const rad = (ARM[pose] * Math.PI) / 180
  const dir: XY = [Math.cos(rad), Math.sin(rad)]
  const elbow: XY = [400, 420]
  const from: XY = [442, 82]
  const insert = add(elbow, dir, 82)
  return { dir, elbow, from, insert, hand: add(elbow, dir, 285), muscle: Math.hypot(insert[0] - from[0], insert[1] - from[1]) }
}
function Arm({ fig }: { fig: Extract<MuscleFig, { kind: 'arm' }> }) {
  const { elbow, from, insert, hand, muscle } = armOf(fig.on)
  const names = { up: '짧아지며 든다', hold: '길이 그대로 버틴다', down: '늘어나며 천천히 내린다' }
  const move = fig.on === 'up' ? -90 : 90
  return (
    <Frame title={`위팔두갈래근: ${fig.text ?? names[fig.on]}`}>
      <Bone a={[400, 92]} b={elbow} w={44} />
      <Bone a={elbow} b={hand} />
      <Belly a={from} b={insert} thick={(330 * 82) / muscle} tendon={fig.lit === 'tendon'} />
      <circle cx={elbow[0]} cy={elbow[1]} r={26} fill={fig.lit === 'joint' ? YEL : '#8d97a8'} stroke={DARK} strokeWidth={5} />
      {/* 아령: 앞에서 본 원판 */}
      <circle cx={hand[0]} cy={hand[1]} r={54} fill="#3a4250" stroke="#8d97a8" strokeWidth={8} />
      <circle cx={hand[0]} cy={hand[1]} r={14} fill="#8d97a8" />
      <T x={360} y={270} a="end" c={BONE}>위팔뼈</T>
      <T x={360} y={420} a="end" c={fig.lit === 'joint' ? YEL : SUB}>팔꿈치 관절</T>
      <T x={360} y={170} a="end" s={38} c="#ff9aa2">위팔두갈래근</T>
      {fig.lit === 'tendon' && (
        <>
          <path d={`M${insert[0] + 10} ${insert[1] - 26} L620 300`} stroke={YEL} strokeWidth={5} />
          <T x={600} y={272} a="start" s={38} c={YEL}>힘줄이 뼈를 당긴다</T>
        </>
      )}
      {fig.lit === 'muscle' && [[130, 90], [390, -90]].map(([y, r]) => <Arrow key={y} x={530} y={y} r={r} c={YEL} k={2.4} />)}
      {fig.on !== 'hold' && fig.lit !== 'tendon' ? (
        <Arrow x={hand[0] + 100} y={hand[1]} r={move} c={YEL} k={3} />
      ) : (
        fig.on === 'hold' && !fig.lit && <T x={hand[0] + 90} y={hand[1]} a="start" s={38} c={YEL}>멈춤</T>
      )}
      <T x={500} y={fig.on === 'down' ? 60 : 640} s={42} a={fig.on === 'down' ? 'start' : 'middle'} c={YEL}>{fig.text ?? names[fig.on]}</T>
    </Frame>
  )
}

/** 앉은 자세의 무릎: 허벅지뼈는 가로, 정강뼈가 돈다 */
function Knee({ fig }: { fig: Extract<MuscleFig, { kind: 'knee' }> }) {
  const deg = { bent: 92, mid: 48, straight: 6 }[fig.pose]
  const rad = (deg * Math.PI) / 180
  const dir: XY = [Math.cos(rad), Math.sin(rad)]
  const front: XY = [Math.sin(rad), -Math.cos(rad)]
  const knee: XY = [570, 260]
  const n = Math.hypot(front[0], front[1] - 1) || 1
  const patella = add(knee, [front[0] / n, (front[1] - 1) / n], 66)
  const shin = add(add(knee, dir, 104), front, 24)
  const quad = fig.on !== 'ham'
  return (
    <Frame title={fig.text}>
      <Belly a={[120, 306]} b={add(add(knee, dir, 88), front, -28)} thick={quad ? 40 : 66} on={!quad} />
      <Bone a={[110, 260]} b={knee} w={48} />
      <Bone a={knee} b={add(knee, dir, 330)} w={40} />
      <Belly a={[120, 216]} b={patella} thick={quad ? 74 : 46} on={quad} tendon={fig.on === 'tendon'} />
      <path d={`M${patella[0]} ${patella[1]} L${shin[0]} ${shin[1]}`} stroke={fig.on === 'tendon' ? YEL : TENDON} strokeWidth={20} strokeLinecap="round" />
      <circle cx={patella[0]} cy={patella[1]} r={28} fill={BONE} stroke={DARK} strokeWidth={5} />
      <T x={330} y={96} s={38} c={quad ? '#ff9aa2' : SUB}>넙다리네갈래근 (앞)</T>
      <T x={330} y={430} s={38} c={quad ? SUB : '#ff9aa2'}>넙다리뒤근육 (뒤)</T>
      <T x={patella[0] + 40} y={patella[1] - 34} a="start" c={BONE}>무릎뼈</T>
      <T x={add(knee, dir, 230)[0] + front[0] * 48} y={add(knee, dir, 230)[1] - (deg < 30 ? -70 : 0)} a="start" c={BONE}>정강뼈</T>
      <T x={330} y={640} s={42} c={YEL}>{fig.text}</T>
    </Frame>
  )
}

export default function MuscleFigure({ fig }: { fig: MuscleFig }) {
  switch (fig.kind) {
    case 'level':
      return <Level fig={fig} />
    case 'sarcomere':
      return <Sarcomere fig={fig} />
    case 'nerve':
      return <Nerve fig={fig} />
    case 'bridge':
      return <Bridge fig={fig} />
    case 'atp':
      return <Atp fig={fig} />
    case 'arm':
      return <Arm fig={fig} />
    case 'knee':
      return <Knee fig={fig} />
  }
}
