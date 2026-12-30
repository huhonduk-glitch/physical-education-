import type { BreathFig, NerveFig } from '../data/bodyDecks'
import { GAS } from '../data/breathDeck'
import { bodySrc } from './Body3d'
import { Arrow, Frame, T, WHITE } from './bodyFigKit'

/** 호흡계 · 신경계 그림 (직접 그린 SVG + 3D 해부 모형). 산소 = 파랑, 이산화탄소 = 주황, 지금 볼 곳 = 노랑 */
const YEL = '#ffd60a'
const O2 = '#6ea8ff'
const CO2 = '#ff9f6b'
const DARK = '#12161d'
const CARD = '#232a35'
const LINE = '#3a4250'
const SUB = '#aeb6c4'
const RED = '#ff6b74'
type Fig = BreathFig | NerveFig
type Of<K extends Fig['kind']> = { fig: Extract<Fig, { kind: K }> }

function AirPath({ fig }: Of<'airPath'>) {
  const tag = (n: number, x: number, y: number, t: string) => (
    <T x={x} y={y} a="start" s={fig.on === n ? 50 : 40} c={fig.on === n ? YEL : fig.on > n ? WHITE : '#7c8697'}>{t}</T>
  )
  // 폐포 송이: 가는 관 끝에 달린 공기 주머니
  const sacs = [[0, -62], [58, -30], [62, 34], [0, 66], [-62, 34], [-58, -30], [0, 0]]
  return (
    <Frame title={`공기가 가는 길: ${['기관', '기관지', '폐포'][fig.on - 1]}`}>
      <image href={bodySrc('lungs')} x={20} y={40} width={522} height={619} />
      {fig.on === 1 && <rect x={246} y={36} width={68} height={225} rx={30} fill="none" stroke={YEL} strokeWidth={8} />}
      {fig.on === 2 && <ellipse cx={280} cy={285} rx={82} ry={52} fill="none" stroke={YEL} strokeWidth={8} />}
      <path d="M455 470 L640 360 M455 510 L640 640" stroke={fig.on === 3 ? YEL : LINE} strokeWidth={4} />
      <circle cx={455} cy={490} r={20} fill="none" stroke={fig.on === 3 ? YEL : LINE} strokeWidth={6} />
      <circle cx={770} cy={500} r={170} fill={CARD} stroke={fig.on === 3 ? YEL : LINE} strokeWidth={8} />
      <g opacity={fig.on === 3 ? 1 : 0.35}>
        <path d="M770 340 V440" stroke="#f2c3bd" strokeWidth={24} />
        {sacs.map(([x, y]) => <circle key={`${x},${y}`} cx={770 + x} cy={512 + y} r={42} fill="#f2c3bd" stroke="#c98f88" strokeWidth={5} />)}
        <path d="M640 560 C690 640 850 640 905 560" fill="none" stroke={RED} strokeWidth={12} strokeLinecap="round" />
      </g>
      {tag(1, 590, 80, '1 기관')}
      {tag(2, 590, 165, '2 기관지')}
      {tag(3, 590, 250, '3 폐포')}
    </Frame>
  )
}

/** 병 속 풍선 모형: 풍선 = 폐, 아래 막 = 가로막 */
function AirPump({ fig }: Of<'airPump'>) {
  const into = fig.on === 'in'
  const r = into ? 105 : 72
  const floor = into ? 590 : 440
  return (
    <Frame title={into ? '들숨: 막이 내려가 공간이 넓어지고 공기가 들어온다' : '날숨: 막이 올라가 공간이 좁아지고 공기가 나간다'}>
      <path d={`M215 190 Q120 200 120 300 V570 Q330 ${floor + (into ? 60 : -80)} 540 570 V300 Q540 200 445 190Z`} fill="#1c2733" stroke={SUB} strokeWidth={8} />
      <path d={`M120 570 Q330 ${floor + (into ? 60 : -80)} 540 570`} fill="none" stroke={YEL} strokeWidth={16} strokeLinecap="round" />
      <path d="M330 90 V220 M330 220 L235 290 M330 220 L425 290" stroke="#dfe5ee" strokeWidth={30} strokeLinecap="round" fill="none" />
      {[225, 435].map((x) => <ellipse key={x} cx={x} cy={280 + r * 0.95} rx={r * 0.88} ry={r} fill="#f2a9a2" stroke="#c98f88" strokeWidth={5} />)}
      <Arrow x={420} y={90} r={into ? 90 : -90} c={O2} k={3} />
      <T x={470} y={90} a="start" s={44} c={O2}>{into ? '공기가 들어온다' : '공기가 나간다'}</T>
      <Arrow x={330} y={into ? 655 : 610} r={into ? 90 : -90} c={YEL} k={2.6} />
      {([['공간', into ? '넓어진다' : '좁아진다'], ['안쪽 압력', into ? '낮아진다' : '높아진다'], ['가로막', into ? '수축' : '이완']] as const).map(([k, v], i) => (
        <g key={k}>
          <rect x={610} y={190 + i * 150} width={360} height={130} rx={24} fill={CARD} />
          <T x={790} y={228 + i * 150} s={32} c={SUB}>{k}</T>
          <T x={790} y={280 + i * 150} s={44} c={i === 2 ? YEL : WHITE}>{v}</T>
        </g>
      ))}
    </Frame>
  )
}

function GasSwap({ fig }: Of<'gasSwap'>) {
  const lung = fig.at === 'lung'
  const g = GAS[fig.at]
  const i = fig.on === 'o2' ? 0 : 1
  const c = i ? CO2 : O2
  const name = i ? '이산화탄소' : '산소'
  // 산소는 폐에서 피로 · 피에서 근육으로, 이산화탄소는 반대
  const down = lung ? !i : !!i
  const place = lung ? '폐포' : '근육'
  const level = (v: number | null, high: boolean) => (v === null ? (high ? '많다' : '적다') : `약 ${v}`)
  return (
    <Frame title={`${name}: ${down ? `${place}에서 피로` : `피에서 ${place}${lung ? '' : '으'}로`}`}>
      <rect x={40} y={40} width={920} height={230} rx={lung ? 110 : 26} fill={lung ? '#f2c3bd' : '#a8434a'} />
      <T x={210} y={155} s={56} c={lung ? DARK : WHITE}>{place}</T>
      <rect x={40} y={430} width={920} height={180} rx={90} fill="#8e2a33" stroke={RED} strokeWidth={8} />
      <T x={210} y={520} s={56}>피</T>
      {[[g.out[i], 155, down], [g.blood[i], 520, !down]].map(([v, y, high]) => (
        <g key={y as number}>
          <rect x={600} y={(y as number) - 50} width={320} height={100} rx={50} fill={DARK} />
          <T x={760} y={y as number} s={50} c={c}>{level(v as number | null, high as boolean)}</T>
        </g>
      ))}
      {[400, 480, 560].map((x, n) => <circle key={x} cx={x} cy={(down ? 155 : 520) + (n % 2 ? 26 : -26)} r={24} fill={c} stroke={DARK} strokeWidth={4} />)}
      <path d={down ? 'M480 290 V375' : 'M480 415 V325'} stroke={c} strokeWidth={26} />
      <Arrow x={480} y={down ? 412 : 290} r={down ? 90 : -90} c={c} k={3.6} />
      <T x={740} y={350} s={46} c={c}>{name}</T>
      <T x={500} y={655} s={34} c={SUB}>{g.out[i] === null ? '많은 쪽에서 적은 쪽으로 간다' : '압력(mmHg)이 높은 쪽에서 낮은 쪽으로'}</T>
    </Frame>
  )
}

function Neuron({ fig }: Of<'neuron'>) {
  const c = (n: number) => (fig.on === n ? YEL : fig.on > n ? O2 : '#566173')
  return (
    <Frame title={`신경 세포: ${['가지돌기가 받는다', '축삭을 따라 달린다', '끝에서 넘긴다'][fig.on - 1]}`}>
      <g stroke={c(1)} strokeWidth={16} strokeLinecap="round" fill="none">
        <path d="M200 340 L95 215 M130 257 L60 268 M200 340 L70 350 M200 340 L100 470 M133 427 L62 432 M200 340 L190 190 M195 255 L240 190 M200 340 L205 500" />
      </g>
      <path d="M250 340 H800" stroke={c(2)} strokeWidth={16} />
      {[300, 425, 550, 675].map((x) => <rect key={x} x={x} y={308} width={98} height={64} rx={30} fill={CARD} stroke={fig.on >= 2 ? WHITE : '#566173'} strokeWidth={6} />)}
      <g stroke={c(3)} strokeWidth={14} strokeLinecap="round" fill="none">
        <path d="M800 340 L890 230 M800 340 H905 M800 340 L890 450" />
      </g>
      {[[900, 220], [920, 340], [900, 460]].map(([x, y]) => <circle key={y} cx={x} cy={y} r={26} fill={c(3)} />)}
      <circle cx={200} cy={340} r={74} fill={c(1)} />
      <circle cx={200} cy={340} r={28} fill={DARK} />
      {fig.on === 2 && <path d="M285 290 Q349 215 411 290 Q474 215 536 290 Q599 215 661 290 Q724 215 785 290" fill="none" stroke={YEL} strokeWidth={9} />}
      {fig.on === 2 && <Arrow x={792} y={300} r={60} c={YEL} k={1.8} />}
      <T x={170} y={575} s={42} c={c(1)}>가지돌기</T>
      <T x={535} y={440} s={42} c={c(2)}>축삭</T>
      <T x={535} y={575} s={36} c={fig.on >= 2 ? WHITE : '#7c8697'}>감싼 것은 말이집</T>
      <T x={870} y={575} s={42} c={c(3)}>축삭 끝</T>
      <T x={500} y={80} s={44} c={YEL}>{['신호를 받는다', '마디를 건너뛰며 달린다', '다음 세포로 넘긴다'][fig.on - 1]}</T>
    </Frame>
  )
}

function Synapse({ fig }: Of<'synapse'>) {
  const drops = [[385, 385], [455, 402], [525, 385], [595, 402], [420, 425], [560, 425]]
  return (
    <Frame title={`시냅스: ${['신호가 끝에 왔다', '신경전달물질이 나온다', '수용체에 맞물린다'][fig.on - 1]}`}>
      <path d="M440 20 V120 C330 150 270 220 270 300 Q270 350 330 350 H670 Q730 350 730 300 C730 220 670 150 560 120 V20Z" fill="#31507f" stroke={fig.on === 1 ? YEL : O2} strokeWidth={8} />
      <path d="M200 470 H330 V500 H390 V470 H470 V500 H530 V470 H610 V500 H670 V470 H800 V600 H200Z" fill="#6f3a40" stroke={fig.on === 3 ? YEL : RED} strokeWidth={8} strokeLinejoin="round" />
      {[[380, 270], [460, 300], [540, 300], [620, 270], [500, 235]].map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={27} fill={CARD} stroke={WHITE} strokeWidth={5} />)}
      {[[380, 270], [460, 300], [540, 300], [620, 270], [500, 235]].map(([x, y]) => <circle key={`d${x},${y}`} cx={x} cy={y} r={11} fill={YEL} />)}
      {fig.on === 1 && <Arrow x={500} y={150} r={90} c={YEL} k={4} />}
      {fig.on === 2 && drops.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={13} fill={YEL} />)}
      {fig.on === 3 && [360, 500, 640].map((x) => <circle key={x} cx={x} cy={482} r={22} fill={YEL} stroke={DARK} strokeWidth={4} />)}
      <T x={760} y={225} a="start" s={38} c={O2}>보내는 쪽</T>
      <T x={760} y={410} a="start" s={38} c={fig.on === 2 ? YEL : SUB}>틈</T>
      <T x={820} y={535} a="start" s={38} c={RED}>받는 쪽</T>
      <T x={500} y={655} s={44} c={YEL}>{['전기 신호가 끝에 닿았다', '신경전달물질이 틈으로 나온다', '맞는 자리에 붙어 신호가 이어진다'][fig.on - 1]}</T>
    </Frame>
  )
}

function MotorUnit({ fig }: Of<'motorUnit'>) {
  // 신경 하나가 맡는 근섬유 (견주기 쉽게 줄여 그린 수)
  const units = [['small', 60, 3, O2, '작은 운동단위'], ['big', 420, 9, CO2, '큰 운동단위']] as const
  return (
    <Frame title={fig.on === 'all' ? '작은 운동단위와 큰 운동단위를 함께 쓴다' : `${fig.on === 'small' ? '작은' : '큰'} 운동단위`}>
      {units.map(([id, x, n, color, name]) => {
        const lit = fig.on === id || fig.on === 'all'
        const c = lit ? color : '#4a5361'
        const w = n * 56
        const mid = x + w / 2 + (n === 3 ? 60 : 0)
        const left = mid - w / 2
        return (
          <g key={id}>
            <T x={mid} y={48} s={40} c={lit ? c : '#7c8697'}>{name}</T>
            <circle cx={mid} cy={125} r={n === 3 ? 30 : 42} fill={c} />
            <path d={`M${mid} 125 V245`} stroke={c} strokeWidth={n === 3 ? 9 : 15} />
            {Array.from({ length: n }, (_, i) => {
              const fx = left + 28 + i * 56
              return (
                <g key={fx}>
                  <path d={`M${mid} 245 L${fx} 325`} stroke={c} strokeWidth={6} />
                  <rect x={fx - 22} y={325} width={44} height={225} rx={20} fill={lit ? '#c9474f' : '#3b2b30'} stroke={lit ? c : '#4a5361'} strokeWidth={5} />
                </g>
              )
            })}
          </g>
        )
      })}
      <T x={500} y={630} s={44} c={YEL}>{fig.on === 'small' ? '신경 하나 → 근섬유 몇 개' : fig.on === 'big' ? '신경 하나 → 근섬유 수천 개' : '함께 쓰면 힘이 커진다'}</T>
    </Frame>
  )
}

function Reflex({ fig }: Of<'reflex'>) {
  const kick = fig.on === 3
  const c = (n: number, color: string) => (fig.on === n ? YEL : fig.on > n ? color : '#4a5361')
  return (
    <Frame title={`무릎 반사: ${['힘줄을 치면 근육이 늘어난다', '척수가 바로 답한다', '무릎 신전'][fig.on - 1]}`}>
      {kick ? <image href={bodySrc('knee-straight')} x={369} y={241} width={624} height={208} /> : <image href={bodySrc('knee-bent')} x={370} y={240} width={440} height={428} />}
      <ellipse cx={150} cy={330} rx={104} ry={84} fill={CARD} stroke={fig.on >= 2 ? YEL : SUB} strokeWidth={8} />
      <T x={150} y={330} s={46} c={fig.on >= 2 ? YEL : WHITE}>척수</T>
      <path d="M600 330 C560 120 300 90 185 235" fill="none" stroke={c(1, O2)} strokeWidth={11} />
      <Arrow x={184} y={240} r={122} c={c(1, O2)} k={2} />
      <T x={400} y={95} s={40} c={c(1, O2)}>늘어났다고 알린다</T>
      <path d={kick ? 'M245 380 C330 480 470 470 560 370' : 'M245 380 C330 470 450 460 535 385'} fill="none" stroke={c(2, CO2)} strokeWidth={11} />
      <Arrow x={kick ? 564 : 540} y={kick ? 364 : 380} r={-45} c={c(2, CO2)} k={2} />
      <T x={215} y={510} s={40} c={c(2, CO2)}>수축하라고 보낸다</T>
      {fig.on === 1 && (
        <g>
          <Arrow x={775} y={415} r={180} c={YEL} k={3.6} />
          <path d="M795 415 H900" stroke={YEL} strokeWidth={18} />
          <T x={870} y={360} s={42} c={YEL}>톡</T>
        </g>
      )}
      {kick && <T x={780} y={205} s={46} c={YEL}>무릎 신전</T>}
      <T x={fig.on === 3 ? 500 : 210} y={kick ? 640 : 600} s={36} c={SUB}>{kick ? '뇌의 명령을 기다리지 않는다' : '뇌보다 먼저'}</T>
    </Frame>
  )
}

export default function BreathNerveFigure({ fig }: { fig: Fig }) {
  switch (fig.kind) {
    case 'airPath':
      return <AirPath fig={fig} />
    case 'airPump':
      return <AirPump fig={fig} />
    case 'gasSwap':
      return <GasSwap fig={fig} />
    case 'neuron':
      return <Neuron fig={fig} />
    case 'synapse':
      return <Synapse fig={fig} />
    case 'motorUnit':
      return <MotorUnit fig={fig} />
    case 'reflex':
      return <Reflex fig={fig} />
  }
}
