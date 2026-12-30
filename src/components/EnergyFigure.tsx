import type { EnergyFig } from '../data/bodyDecks'
import { AEROBIC, CROSS } from '../data/energyDeck'
import { Arrow, Frame, T, WHITE } from './bodyFigKit'

/** 에너지 대사 그림 (직접 그린 SVG). 모든 장에서 유산소 = 파랑, 무산소 = 주황, ATP = 노랑. 색에만 기대지 않게 이름을 함께 적는다 */
const YEL = '#ffd60a'
const AIR = '#3b78e7'
const NOAIR = '#e8752a'
const DARK = '#12161d'
const CARD = '#232a35'
const SUB = '#aeb6c4'
type Of<K extends EnergyFig['kind']> = { fig: Extract<EnergyFig, { kind: K }> }

const Bead = ({ x, y, r, c, t }: { x: number; y: number; r: number; c: string; t: string }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={c} stroke={DARK} strokeWidth={4} />
    <T x={x} y={y + 1} s={r > 40 ? 30 : 32} c={DARK}>{t}</T>
  </g>
)

function AtpCycle({ fig }: Of<'atpCycle'>) {
  const spend = fig.on === 'spend' || fig.on === 'both'
  const charge = fig.on === 'charge' || fig.on === 'both'
  const low = fig.on === 'low'
  const p = '#ff9f6b'
  return (
    <Frame title="ATP가 쪼개져 에너지를 내고 다시 붙는 순환">
      <path d="M230 235 C230 95 770 95 770 235" fill="none" stroke={spend ? YEL : '#3a4250'} strokeWidth={14} />
      <Arrow x={770} y={236} r={90} c={spend ? YEL : '#3a4250'} k={2.4} />
      <path d="M770 465 C770 605 230 605 230 465" fill="none" stroke={charge ? '#6ea8ff' : '#3a4250'} strokeWidth={14} />
      <Arrow x={230} y={464} r={-90} c={charge ? '#6ea8ff' : '#3a4250'} k={2.4} />
      <T x={500} y={60} s={44} c={spend ? YEL : SUB}>에너지가 나온다 → 근수축</T>
      <T x={500} y={640} s={44} c={charge ? '#9cc2ff' : SUB}>음식에서 얻은 에너지로 다시 붙인다</T>
      <rect x={40} y={262} width={380} height={176} rx={30} fill={CARD} stroke={low ? YEL : 'none'} strokeWidth={7} />
      <Bead x={104} y={325} r={42} c={WHITE} t="A" />
      {[180, 248, 316].map((x) => <Bead key={x} x={x} y={325} r={34} c={p} t="P" />)}
      <T x={230} y={404} s={44} c={YEL}>ATP</T>
      <rect x={580} y={262} width={380} height={176} rx={30} fill={CARD} />
      <Bead x={644} y={325} r={42} c={WHITE} t="A" />
      {[720, 788].map((x) => <Bead key={x} x={x} y={325} r={34} c={p} t="P" />)}
      <Bead x={900} y={325} r={34} c={p} t="P" />
      <T x={716} y={404} s={44}>ADP</T>
      <T x={900} y={404} s={36}>인산</T>
      {low && <T x={500} y={350} s={36} c={YEL}>몇 초</T>}
    </Frame>
  )
}

const WAY = {
  pcr: { name: 'ATP-PC 시스템', input: ['크레아틴인산'], mid: ['인산을', '넘긴다'], atp: 'ATP 1개', per: '1개를 쓰면', by: '크레아틴', speed: '가장 빠르다', time: '약 15초', c: NOAIR },
  gly: { name: '젖산 시스템', input: ['포도당'], mid: ['산소 없이', '쪼갠다'], atp: 'ATP 2개', per: '포도당 1개로', by: '젖산', speed: '빠르다', time: '약 1분', c: NOAIR },
  oxy: { name: '유산소 시스템', input: ['포도당 · 지방산', '+ 산소'], mid: ['미토콘드리아', '에서 분해'], atp: 'ATP 약 36개', per: '포도당 1개로', by: '이산화탄소 · 물', speed: '느리다', time: '오래 간다', c: AIR },
} as const
function EnergyWay({ fig }: Of<'energyWay'>) {
  const w = WAY[fig.of]
  const lit = (n: number) => fig.on >= n
  const ring = (n: number) => (fig.on === n ? YEL : 'none')
  const ink = (n: number) => (lit(n) ? WHITE : '#7c8697')
  return (
    <Frame title={`${w.name}: ${w.input.join(' ')} → ${w.atp}, ${w.by}`}>
      <rect x={30} y={24} width={940} height={84} rx={24} fill={w.c} />
      <T x={500} y={67} s={48}>{w.name}</T>
      <rect x={30} y={170} width={290} height={210} rx={28} fill={CARD} stroke={ring(1)} strokeWidth={7} />
      <T x={175} y={215} s={32} c={SUB}>재료</T>
      {w.input.map((t, i) => <T key={t} x={175} y={(w.input.length > 1 ? 278 : 300) + i * 56} s={36} c={ink(1)}>{t}</T>)}
      <Arrow x={344} y={275} r={0} c={ink(2)} k={2} />
      <rect x={372} y={170} width={256} height={210} rx={28} fill={lit(2) ? w.c : CARD} stroke={ring(2)} strokeWidth={7} />
      {w.mid.map((t, i) => <T key={t} x={500} y={247 + i * 56} s={36} c={ink(2)}>{t}</T>)}
      <Arrow x={652} y={275} r={0} c={ink(2)} k={2} />
      <rect x={680} y={170} width={290} height={210} rx={28} fill={lit(2) ? YEL : CARD} />
      <T x={825} y={232} s={32} c={lit(2) ? DARK : '#7c8697'}>{w.per}</T>
      <T x={825} y={305} s={42} c={lit(2) ? DARK : '#7c8697'}>{w.atp}</T>
      {([['남는 것', w.by], ['빠르기', w.speed], ['버티는 시간', w.time]] as const).map(([k, v], i) => (
        <g key={k}>
          <rect x={30 + i * 318} y={440} width={304} height={190} rx={28} fill={CARD} stroke={ring(3)} strokeWidth={7} />
          <T x={182 + i * 318} y={492} s={32} c={SUB}>{k}</T>
          <T x={182 + i * 318} y={566} s={i ? 46 : 38} c={ink(3)}>{v}</T>
        </g>
      ))}
    </Frame>
  )
}

/** t초 전력 운동의 유산소 몫 %. 표의 값 사이는 곧은 선으로 잇는다 */
export function aerobicAt(t: number): number {
  if (t === CROSS) return 50
  const i = Math.max(1, AEROBIC.findIndex(([s]) => s >= t))
  const [[a, p], [b, q]] = [AEROBIC[i - 1], AEROBIC[i]]
  return p + ((q - p) * (t - a)) / (b - a)
}
const when = (t: number) => (t === CROSS ? '약 80초' : t >= 120 ? `${t / 60}분` : `${t}초`)
function EnergyShare({ fig }: Of<'energyShare'>) {
  const [x0, x1, top, base] = [120, 950, 90, 510]
  const px = (t: number) => x0 + (t / 300) * (x1 - x0)
  const py = (v: number) => base - (v / 100) * (base - top)
  const line = AEROBIC.map(([t, v]) => `${px(t).toFixed(1)} ${py(v).toFixed(1)}`).join(' L')
  const v = Math.round(aerobicAt(fig.at))
  const [x, y] = [px(fig.at), py(v)]
  return (
    <Frame title={`${when(fig.at)} 전력 운동: 무산소 ${100 - v}%, 유산소 ${v}%`}>
      <rect x={x0} y={top} width={x1 - x0} height={base - top} fill={NOAIR} />
      <path d={`M${line} L${x1} ${base} L${x0} ${base}Z`} fill={AIR} />
      <path d={`M${line}`} fill="none" stroke={WHITE} strokeWidth={6} />
      <T x={600} y={150} s={42} c={DARK}>무산소</T>
      <T x={700} y={400} s={42}>유산소</T>
      {[100, 50, 0].map((n) => <T key={n} x={x0 - 14} y={py(n)} a="end" s={30} c={SUB}>{`${n}%`}</T>)}
      <path d={`M${x} ${top - 14} V${base + 14}`} stroke={YEL} strokeWidth={8} />
      <circle cx={x} cy={y} r={15} fill={YEL} stroke={DARK} strokeWidth={5} />
      <T x={Math.min(Math.max(x, 150), 910)} y={48} s={46} c={YEL}>{when(fig.at)}</T>
      {[0, 1, 2, 3, 4, 5].map((m) => <T key={m} x={Math.min(px(m * 60), 940)} y={base + 40} s={30} c={SUB}>{m ? `${m}분` : '0'}</T>)}
      <T x={535} y={base + 84} s={30} c={SUB}>전력으로 운동한 시간</T>
      <T x={500} y={654} s={44} c={YEL}>{`무산소 ${100 - v}% · 유산소 ${v}%`}</T>
    </Frame>
  )
}

function EnergyBars({ fig }: Of<'energyBars'>) {
  const n = fig.bars.length
  const h = 460 / n
  const pcr = fig.names[1] !== '무산소'
  return (
    <Frame title={fig.bars.map(([k, v]) => `${k} ${fig.names[0]} ${v}%`).join(', ')}>
      {fig.names.map((t, i) => (
        <g key={t}>
          <rect x={290 + i * 330} y={34} width={36} height={36} rx={8} fill={i ? (pcr ? '#3a4250' : NOAIR) : pcr ? YEL : AIR} />
          <T x={340 + i * 330} y={53} a="start" s={36}>{t}</T>
        </g>
      ))}
      {fig.bars.map(([k, v], i) => {
        const shown = i < fig.on
        const now = i === fig.on - 1
        const y = 105 + i * h
        const bar = h - 34
        return (
          <g key={k}>
            <T x={270} y={y + bar / 2} a="end" s={k.length > 5 ? 40 : 46} c={now ? YEL : shown ? WHITE : '#7c8697'}>{k}</T>
            <rect x={290} y={y} width={670} height={bar} rx={14} fill={shown && !pcr ? NOAIR : CARD} stroke={now ? WHITE : 'none'} strokeWidth={5} />
            {shown && <rect x={290} y={y} width={6.7 * v} height={bar} rx={14} fill={pcr ? YEL : AIR} />}
            <T x={shown ? 290 + 3.35 * v : 625} y={y + bar / 2} s={shown ? 44 : 40} c={!shown ? '#7c8697' : pcr ? DARK : WHITE}>{shown ? `${v}%` : '?'}</T>
          </g>
        )
      })}
      <T x={500} y={640} s={34} c={SUB}>{fig.text}</T>
    </Frame>
  )
}

function Soreness({ fig }: Of<'soreness'>) {
  const cols = [['flat', '평지 45분', '늘었다', '없었다', 0], ['down', '내리막 45분', '그대로', '생겼다', 1]] as const
  return (
    <Frame title="평지와 내리막 달리기 뒤의 젖산과 근육통 비교">
      <T x={115} y={300} s={40} c={SUB}>젖산</T>
      <T x={115} y={490} s={40} c={SUB}>근육통</T>
      {cols.map(([id, name, lac, pain, tilt], i) => {
        const now = fig.on === id
        const seen = now || (id === 'flat' && fig.on === 'down')
        const x = 220 + i * 385
        return (
          <g key={id}>
            <rect x={x} y={30} width={365} height={560} rx={30} fill={CARD} stroke={now ? YEL : 'none'} strokeWidth={7} />
            <T x={x + 182} y={85} s={42} c={now ? YEL : seen ? WHITE : '#7c8697'}>{name}</T>
            <path d={tilt ? `M${x + 50} 140 L${x + 315} 190` : `M${x + 50} 165 H${x + 315}`} stroke={seen ? WHITE : '#7c8697'} strokeWidth={14} strokeLinecap="round" />
            {[[lac, 240, lac === '늘었다'], [pain, 430, pain === '생겼다']].map(([t, y, hot]) => (
              <g key={t as string}>
                <rect x={x + 25} y={y as number} width={315} height={125} rx={22} fill={!seen ? '#1a202a' : hot ? NOAIR : '#3a4250'} />
                <T x={x + 182} y={(y as number) + 63} s={46} c={seen ? WHITE : '#7c8697'}>{seen ? (t as string) : '?'}</T>
              </g>
            ))}
          </g>
        )
      })}
      <T x={500} y={645} s={38} c={YEL}>{fig.on === 'flat' ? '젖산이 늘어도 아프지 않았다' : '젖산이 늘지 않아도 아팠다'}</T>
    </Frame>
  )
}

export default function EnergyFigure({ fig }: { fig: EnergyFig }) {
  switch (fig.kind) {
    case 'atpCycle':
      return <AtpCycle fig={fig} />
    case 'energyWay':
      return <EnergyWay fig={fig} />
    case 'energyShare':
      return <EnergyShare fig={fig} />
    case 'energyBars':
      return <EnergyBars fig={fig} />
    case 'soreness':
      return <Soreness fig={fig} />
  }
}
