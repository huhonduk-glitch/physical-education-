import type { ReactNode } from 'react'

/**
 * 경기장 그림 (2026-10-27): 공식 규칙서 치수 그대로 미터 단위로 그린다(사진 · 남의 그림을 쓰지 않음 → 저작권 걱정 없음).
 * 숫자 출처는 src/data/sports.ts 각 종목 '경기장' 절의 조항. PPT로 내보낼 때도 이 SVG를 그림으로 바꿔 쓴다.
 */
export type CourtId = 'basketball' | 'football' | 'futsal' | 'netball' | 'tchoukball' | 'ultimate' | 'tabletennis' | 'pickleball' | 'kinball' | 'bigvolleyball' | 'platebaseball' | 'badminton' | 'badmintonPlay' | 'badmintonServe' | 'badmintonDoublesOrder' | 'badmintonSinglesOrder' | 'tennis' | 'tennisPlay' | 'tennisServe' | 'tennisScore' | 'tennisDoublesOrder' | 'ttServe' | 'ttDoublesOrder' | 'pbDoublesSeq' | 'volleyball' | 'volleyballRotation' | 'baseball' | 'strikeZone' | 'baseballOuts' | 'softball' | 'teeball' | 'handball' | 'floorball' | 'relayZone' | 'longJump' | 'discgolfHole'

const INK = '#1f2937'
const LINE = '#ffffff'

/** 치수 표시: 양쪽 화살표 줄 + 글자 */
function Dim({ x1, y1, x2, y2, label, size, dx = 0, dy = 0 }: { x1: number; y1: number; x2: number; y2: number; label: string; size: number; dx?: number; dy?: number }) {
  const mx = (x1 + x2) / 2 + dx
  const my = (y1 + y2) / 2 + dy
  const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1)
  return (
    <g stroke={INK} fill={INK}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={size * 0.08} markerStart="url(#arr)" markerEnd="url(#arr)" />
      <text x={mx} y={my} fontSize={size} stroke="none" textAnchor="middle" dominantBaseline="middle" transform={vertical ? `rotate(-90 ${mx} ${my})` : undefined} paintOrder="stroke">
        {label}
      </text>
    </g>
  )
}

function Frame({ w, h, m, title, children }: { w: number; h: number; m: number; title: string; children: ReactNode }) {
  const font = Math.max(w, h) / 34
  return (
    <svg viewBox={`${-m} ${-m} ${w + m * 2} ${h + m * 2}`} className="h-auto w-full" role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg" style={{ fontFamily: 'Pretendard, "Malgun Gothic", sans-serif' }}>
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill={INK} />
        </marker>
      </defs>
      <rect x={-m} y={-m} width={w + m * 2} height={h + m * 2} fill="#f6f7f9" />
      <g fontSize={font}>{children}</g>
    </svg>
  )
}

function Basketball() {
  const W = 28
  const H = 15
  const lw = 0.1
  const end = (flip: boolean) => {
    const X = (x: number) => (flip ? W - x : x)
    const s = flip ? -1 : 1
    const b = 1.575 // 바스켓 중심 (2.5.4)
    const yLine = 7.5 - 0.9 // 3점 직선: 사이드라인에서 0.9 m
    const meet = b + Math.sqrt(6.75 ** 2 - yLine ** 2)
    return (
      <g>
        {/* 제한구역 4.9 m × 5.8 m (2.5.3) */}
        <rect x={flip ? W - 5.8 : 0} y={7.5 - 2.45} width={5.8} height={4.9} fill="#b5723a" stroke={LINE} strokeWidth={lw} />
        {/* 자유투 반원 r 1.8 */}
        <circle cx={X(5.8)} cy={7.5} r={1.8} fill="none" stroke={LINE} strokeWidth={lw} />
        {/* 3점 선 */}
        <path d={`M ${X(0)} ${7.5 - yLine} L ${X(meet)} ${7.5 - yLine} A 6.75 6.75 0 0 ${flip ? 0 : 1} ${X(meet)} ${7.5 + yLine} L ${X(0)} ${7.5 + yLine}`} fill="none" stroke={LINE} strokeWidth={lw} />
        {/* 노차지 반원 r 1.25 · 바스켓 */}
        <path d={`M ${X(b)} ${7.5 - 1.25} A 1.25 1.25 0 0 ${flip ? 0 : 1} ${X(b)} ${7.5 + 1.25}`} fill="none" stroke={LINE} strokeWidth={lw * 0.8} />
        <line x1={X(1.2)} y1={7.5 - 0.9} x2={X(1.2)} y2={7.5 + 0.9} stroke={INK} strokeWidth={0.12} />
        <circle cx={X(b)} cy={7.5} r={0.23} fill="none" stroke="#f97316" strokeWidth={0.08} />
        <text x={X(b + 0.6 * s)} y={7.5 - 1.6} fontSize={0.95} fill={LINE} textAnchor="middle">
          링
        </text>
      </g>
    )
  }
  return (
    <Frame w={W} h={H} m={5} title="농구 코트 28 m × 15 m">
      <rect x={0} y={0} width={W} height={H} fill="#d39a5f" stroke={LINE} strokeWidth={lw} />
      <line x1={14} y1={0} x2={14} y2={H} stroke={LINE} strokeWidth={lw} />
      <circle cx={14} cy={7.5} r={1.8} fill="none" stroke={LINE} strokeWidth={lw} />
      {end(false)}
      {end(true)}
      <Dim x1={0} y1={-1.76} x2={W} y2={-1.76} label="28 m" size={1.22} dy={-0.94} />
      <Dim x1={-1.76} y1={0} x2={-1.76} y2={H} label="15 m" size={1.22} dx={-0.94} />
      <Dim x1={0} y1={H + 1.76} x2={5.8} y2={H + 1.76} label="자유투 선 5.8 m" size={1.01} dy={1.01} />
      <Dim x1={1.575} y1={7.5} x2={1.575 + 6.75} y2={7.5} label="3점 6.75 m" size={0.81} dy={-0.74} />
      <text x={W - 7} y={H + 2.84} fontSize={1.01} fill={INK} textAnchor="middle">
        링 높이 3.05 m · 중앙 원 반지름 1.8 m
      </text>
    </Frame>
  )
}

function Football() {
  // 길이 90~120 m · 너비 45~90 m 중 예시 105 × 68 (Law 1). 나머지는 규칙서 고정 치수
  const W = 105
  const H = 68
  const lw = 0.35
  const end = (flip: boolean) => {
    const X = (x: number) => (flip ? W - x : x)
    const pa = 40.32
    const ga = 18.32
    return (
      <g fill="none" stroke={LINE} strokeWidth={lw}>
        <rect x={flip ? W - 16.5 : 0} y={(H - pa) / 2} width={16.5} height={pa} />
        <rect x={flip ? W - 5.5 : 0} y={(H - ga) / 2} width={5.5} height={ga} />
        <circle cx={X(11)} cy={H / 2} r={0.35} fill={LINE} />
        {/* 페널티 아크: 페널티 마크에서 9.15 m, 페널티 에어리어 밖만 */}
        <path d={`M ${X(16.5)} ${H / 2 - Math.sqrt(9.15 ** 2 - 5.5 ** 2)} A 9.15 9.15 0 0 ${flip ? 0 : 1} ${X(16.5)} ${H / 2 + Math.sqrt(9.15 ** 2 - 5.5 ** 2)}`} />
        <rect x={flip ? W : -2} y={H / 2 - 3.66} width={2} height={7.32} fill="#e5e7eb" stroke={INK} strokeWidth={0.25} />
      </g>
    )
  }
  return (
    <Frame w={W} h={H} m={19} title="축구 경기장">
      <rect x={0} y={0} width={W} height={H} fill="#3e8e4f" stroke={LINE} strokeWidth={lw} />
      <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke={LINE} strokeWidth={lw} />
      <circle cx={W / 2} cy={H / 2} r={9.15} fill="none" stroke={LINE} strokeWidth={lw} />
      {[
        [0, 0, 0, 1],
        [W, 0, 1, 1],
        [0, H, 0, 0],
        [W, H, 1, 0],
      ].map(([x, y, fx, fy]) => (
        <path key={`${x}${y}`} d={`M ${x + (fx ? -1 : 1)} ${y} A 1 1 0 0 ${fx !== fy ? 1 : 0} ${x} ${y + (fy ? 1 : -1)}`} fill="none" stroke={LINE} strokeWidth={lw} />
      ))}
      {end(false)}
      {end(true)}
      <Dim x1={0} y1={-6.75} x2={W} y2={-6.75} label="길이 90~120 m (그림은 105 m)" size={4.05} dy={-3.51} />
      <Dim x1={-8.1} y1={0} x2={-8.1} y2={H} label="너비 45~90 m (68 m)" size={4.05} dx={-3.51} />
      <Dim x1={0} y1={H + 5.4} x2={16.5} y2={H + 5.4} label="16.5 m" size={3.51} dy={3.24} />
      <Dim x1={W - 11} y1={H + 5.4} x2={W} y2={H + 5.4} label="페널티 마크 11 m" size={3.51} dy={3.24} />
      <Dim x1={W / 2} y1={H / 2} x2={W / 2 + 9.15} y2={H / 2} label="9.15 m" size={3.24} dy={-2.43} />
      <text x={W / 2} y={H + 15.53} fontSize={3.78} fill={INK} textAnchor="middle">
        골대 7.32 m × 2.44 m · 골 에어리어 5.5 m · 코너 아크 1 m
      </text>
    </Frame>
  )
}

function Futsal() {
  // 길이 25~42 m · 너비 16~25 m 중 예시 40 × 20 (Law 1)
  const W = 40
  const H = 20
  const lw = 0.12
  const end = (flip: boolean) => {
    const X = (x: number) => (flip ? W - x : x)
    const p = 1.58 // 골대 바깥(3 m + 8 cm 기둥 둘)의 반
    const c = H / 2
    const sweep = flip ? 0 : 1
    return (
      <g fill="none" stroke={LINE} strokeWidth={lw}>
        {/* 페널티 에어리어: 골대 바깥에서 반지름 6 m 사분원 + 3.16 m 직선 */}
        <path d={`M ${X(0)} ${c - p - 6} A 6 6 0 0 ${sweep} ${X(6)} ${c - p} L ${X(6)} ${c + p} A 6 6 0 0 ${sweep} ${X(0)} ${c + p + 6}`} />
        <circle cx={X(6)} cy={c} r={0.15} fill={LINE} />
        <circle cx={X(10)} cy={c} r={0.15} fill={LINE} />
        <rect x={flip ? W : -1} y={c - 1.5} width={1} height={3} fill="#e5e7eb" stroke={INK} strokeWidth={0.08} />
      </g>
    )
  }
  return (
    <Frame w={W} h={H} m={8} title="풋살 경기장">
      <rect x={0} y={0} width={W} height={H} fill="#2f6fb0" stroke={LINE} strokeWidth={lw} />
      <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke={LINE} strokeWidth={lw} />
      <circle cx={W / 2} cy={H / 2} r={3} fill="none" stroke={LINE} strokeWidth={lw} />
      {end(false)}
      {end(true)}
      {/* 교체 지역: 하프라인에서 5 m 떨어진 곳부터 5 m */}
      {[W / 2 - 10, W / 2 - 5, W / 2 + 5, W / 2 + 10].map((x) => (
        <line key={x} x1={x} y1={H - 0.4} x2={x} y2={H + 0.54} stroke={INK} strokeWidth={0.1} />
      ))}
      <Dim x1={0} y1={-2.43} x2={W} y2={-2.43} label="길이 25~42 m (그림은 40 m)" size={1.62} dy={-1.35} />
      <Dim x1={-2.7} y1={0} x2={-2.7} y2={H} label="너비 16~25 m (20 m)" size={1.49} dx={-1.35} />
      <Dim x1={0} y1={H + 2.16} x2={6} y2={H + 2.16} label="6 m" size={1.35} dy={1.22} />
      <Dim x1={0} y1={H + 4.59} x2={10} y2={H + 4.59} label="10 m 마크" size={1.35} dy={1.22} />
      <text x={W / 2} y={H + 2.03} fontSize={1.22} fill={INK} textAnchor="middle">
        ↑ 교체 지역 5 m
      </text>
      <text x={W - 9} y={H + 5.4} fontSize={1.35} fill={INK} textAnchor="middle">
        골대 3 m × 2 m · 중앙 원 반지름 3 m
      </text>
    </Frame>
  )
}

function Netball() {
  const W = 30.5
  const H = 15.25
  const lw = 0.1
  return (
    <Frame w={W} h={H} m={5} title="넷볼 코트 30.5 m × 15.25 m">
      <rect x={0} y={0} width={W} height={H} fill="#3b82c4" stroke={LINE} strokeWidth={lw} />
      <line x1={W / 3} y1={0} x2={W / 3} y2={H} stroke={LINE} strokeWidth={lw} />
      <line x1={(W * 2) / 3} y1={0} x2={(W * 2) / 3} y2={H} stroke={LINE} strokeWidth={lw} />
      <circle cx={W / 2} cy={H / 2} r={0.45} fill="none" stroke={LINE} strokeWidth={lw} />
      <path d={`M 0 ${H / 2 - 4.9} A 4.9 4.9 0 0 1 0 ${H / 2 + 4.9}`} fill="#2f6ea8" stroke={LINE} strokeWidth={lw} />
      <path d={`M ${W} ${H / 2 - 4.9} A 4.9 4.9 0 0 0 ${W} ${H / 2 + 4.9}`} fill="#2f6ea8" stroke={LINE} strokeWidth={lw} />
      <circle cx={0} cy={H / 2} r={0.25} fill="#f97316" />
      <circle cx={W} cy={H / 2} r={0.25} fill="#f97316" />
      {['골 서드', '센터 서드', '골 서드'].map((t, i) => (
        <text key={i} x={(W / 6) * (i * 2 + 1)} y={1.4} fontSize={1.15} fill={LINE} textAnchor="middle">
          {t}
        </text>
      ))}
      <text x={2.6} y={H / 2 + 0.3} fontSize={0.95} fill={LINE} textAnchor="middle">
        골 서클
      </text>
      <Dim x1={0} y1={-1.76} x2={W} y2={-1.76} label="30.5 m" size={1.22} dy={-0.94} />
      <Dim x1={-1.76} y1={0} x2={-1.76} y2={H} label="15.25 m" size={1.22} dx={-0.94} />
      <Dim x1={0} y1={H + 1.76} x2={4.9} y2={H + 1.76} label="반지름 4.9 m" size={1.01} dy={1.01} />
      <text x={W - 8} y={H + 2.84} fontSize={1.01} fill={INK} textAnchor="middle">
        골대 높이 3.05 m · 중앙 원 지름 0.9 m
      </text>
    </Frame>
  )
}

function Tchoukball() {
  // 길이 26~29 m · 너비 15~17 m 중 예시 28 × 16 (규칙 1.1)
  const W = 28
  const H = 16
  const lw = 0.1
  return (
    <Frame w={W} h={H} m={5} title="츄크볼 경기장">
      <rect x={0} y={0} width={W} height={H} fill="#4f7fbf" stroke={LINE} strokeWidth={lw} />
      <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke={LINE} strokeWidth={lw} />
      <path d={`M 0 ${H / 2 - 3} A 3 3 0 0 1 0 ${H / 2 + 3}`} fill="#c2410c" stroke={LINE} strokeWidth={lw} />
      <path d={`M ${W} ${H / 2 - 3} A 3 3 0 0 0 ${W} ${H / 2 + 3}`} fill="#c2410c" stroke={LINE} strokeWidth={lw} />
      <rect x={0.2} y={H / 2 - 0.5} width={0.5} height={1} fill="#111827" />
      <rect x={W - 0.7} y={H / 2 - 0.5} width={0.5} height={1} fill="#111827" />
      <text x={0.4} y={H / 2 - 3.5} fontSize={0.95} fill={LINE} textAnchor="start">
        금지 구역
      </text>
      <text x={2.4} y={H / 2 + 0.25} fontSize={0.81} fill={LINE} textAnchor="start">
        ← 프레임
      </text>
      <Dim x1={0} y1={-1.76} x2={W} y2={-1.76} label="길이 26~29 m (그림은 28 m)" size={1.15} dy={-0.94} />
      <Dim x1={-1.76} y1={0} x2={-1.76} y2={H} label="너비 15~17 m" size={1.15} dx={-0.94} />
      <Dim x1={W - 3} y1={H + 1.62} x2={W} y2={H + 1.62} label="반지름 3 m" size={1.01} dy={1.01} />
    </Frame>
  )
}

function Ultimate() {
  const W = 100
  const H = 37
  const lw = 0.3
  return (
    <Frame w={W} h={H} m={12} title="얼티미트 경기장 100 m × 37 m">
      <rect x={0} y={0} width={W} height={H} fill="#3e8e4f" stroke={LINE} strokeWidth={lw} />
      <rect x={0} y={0} width={18} height={H} fill="#2f7a40" stroke={LINE} strokeWidth={lw} />
      <rect x={W - 18} y={0} width={18} height={H} fill="#2f7a40" stroke={LINE} strokeWidth={lw} />
      {[36, W - 36].map((x) => (
        <g key={x} stroke={LINE} strokeWidth={lw * 1.4}>
          <line x1={x - 1} y1={H / 2 - 1} x2={x + 1} y2={H / 2 + 1} />
          <line x1={x - 1} y1={H / 2 + 1} x2={x + 1} y2={H / 2 - 1} />
        </g>
      ))}
      <text x={9} y={H / 2} fontSize={3.51} fill={LINE} textAnchor="middle">
        엔드존
      </text>
      <text x={W - 9} y={H / 2} fontSize={3.51} fill={LINE} textAnchor="middle">
        엔드존
      </text>
      <text x={W / 2} y={H / 2} fontSize={3.78} fill={LINE} textAnchor="middle">
        센트럴 존
      </text>
      <text x={36} y={H / 2 + 4} fontSize={2.7} fill={LINE} textAnchor="middle">
        브릭 마크
      </text>
      <Dim x1={0} y1={-4.05} x2={W} y2={-4.05} label="100 m" size={3.51} dy={-2.7} />
      <Dim x1={-4.05} y1={0} x2={-4.05} y2={H} label="37 m" size={3.51} dx={-2.7} />
      <Dim x1={0} y1={H + 4.05} x2={18} y2={H + 4.05} label="18 m" size={3.24} dy={2.7} />
      <Dim x1={18} y1={H + 4.05} x2={W - 18} y2={H + 4.05} label="64 m" size={3.24} dy={2.7} />
    </Frame>
  )
}

function TableTennis() {
  // cm 단위로 그림(글자가 너무 작으면 브라우저가 깨뜨림). 274 × 152.5 cm, 흰 선 2 cm, 가운데 선 3 mm, 네트 15.25 cm (2.1 · 2.2)
  const W = 274
  const H = 152.5
  return (
    <Frame w={W} h={H} m={55} title="탁구대 2.74 m × 1.525 m">
      <rect x={0} y={0} width={W} height={H} fill="#1d4e89" />
      <rect x={1} y={1} width={W - 2} height={H - 2} fill="none" stroke={LINE} strokeWidth={2} />
      <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke={LINE} strokeWidth={0.6} strokeDasharray="3 2" />
      <line x1={W / 2} y1={-15.25} x2={W / 2} y2={H + 15.25} stroke="#111827" strokeWidth={2.5} />
      <text x={W / 2 + 4} y={-6} fontSize={8} fill={INK} textAnchor="start">
        네트 높이 15.25 cm
      </text>
      <text x={W * 0.25} y={H * 0.42} fontSize={7.5} fill={LINE} textAnchor="middle">
        복식 가운데 선(점선)
      </text>
      <Dim x1={0} y1={-30} x2={W} y2={-30} label="2.74 m" size={10} dy={-8} />
      <Dim x1={-30} y1={0} x2={-30} y2={H} label="1.525 m" size={10} dx={-8} />
      <text x={W / 2} y={H + 38} fontSize={9} fill={INK} textAnchor="middle">
        높이 76 cm · 공 지름 40 mm
      </text>
    </Frame>
  )
}

function Pickleball() {
  // dm 단위(×10). 20 × 44 피트 = 6.10 m × 13.41 m, 키친 7 피트 = 2.13 m (3.A.1 · 3.A.4.c)
  const W = 134.1
  const H = 61
  const k = 21.3
  const lw = 0.5
  return (
    <Frame w={W} h={H} m={24} title="피클볼 코트 6.10 m × 13.41 m">
      <rect x={0} y={0} width={W} height={H} fill="#2f6f9f" stroke={LINE} strokeWidth={lw} />
      <rect x={W / 2 - k} y={0} width={k * 2} height={H} fill="#e07b39" stroke={LINE} strokeWidth={lw} />
      <line x1={0} y1={H / 2} x2={W / 2 - k} y2={H / 2} stroke={LINE} strokeWidth={lw} />
      <line x1={W / 2 + k} y1={H / 2} x2={W} y2={H / 2} stroke={LINE} strokeWidth={lw} />
      <line x1={W / 2} y1={-3} x2={W / 2} y2={H + 3} stroke="#111827" strokeWidth={0.9} />
      <text x={W / 2 - k / 2} y={H / 2} fontSize={4.2} fill={LINE} textAnchor="middle" dominantBaseline="middle">
        키친
      </text>
      <text x={W / 2 + k / 2} y={H / 2} fontSize={4.2} fill={LINE} textAnchor="middle" dominantBaseline="middle">
        키친
      </text>
      <text x={(W / 2 - k) / 2} y={H / 4} fontSize={3.6} fill={LINE} textAnchor="middle">
        서비스 코트
      </text>
      <Dim x1={0} y1={-9} x2={W} y2={-9} label="13.41 m (44 피트)" size={4.8} dy={-3.8} />
      <Dim x1={-9} y1={0} x2={-9} y2={H} label="6.10 m (20 피트)" size={4.8} dx={-3.8} />
      <Dim x1={W / 2} y1={H + 8} x2={W / 2 + k} y2={H + 8} label="2.13 m" size={4.2} dy={3.8} />
      <text x={W / 2} y={H + 20} fontSize={4} fill={INK} textAnchor="middle">
        네트 높이 가장자리 91 cm · 가운데 86 cm
      </text>
    </Frame>
  )
}

function Kinball() {
  // dm 단위(×10). 공식 코트 20 m × 20 m, 공 지름 1.2 m, 공격 구역 = 공에서 1.8 m (제2조 · 2.4.1 · 제7조)
  const W = 200
  const c = 100
  const p = (n: number) => n * 10
  return (
    <Frame w={W} h={W} m={32} title="킨볼 코트 20 m × 20 m">
      <rect x={0} y={0} width={W} height={W} fill="#c9a26b" stroke={LINE} strokeWidth={1.2} />
      <circle cx={c} cy={c} r={p(0.6 + 1.8)} fill="#ffffff" opacity={0.35} stroke={LINE} strokeWidth={0.8} strokeDasharray="4 3" />
      <circle cx={c} cy={c} r={p(0.6)} fill="#f3d34a" stroke="#111827" strokeWidth={0.6} />
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        return <circle key={i} cx={c + Math.cos(a) * p(1.05)} cy={c + Math.sin(a) * p(1.05)} r={p(0.34)} fill="#2563eb" />
      })}
      {(['#6b7280', '#111827'] as const).map((col, t) =>
        [0, 1, 2, 3].map((i) => <circle key={`${t}-${i}`} cx={(t === 0 ? 40 : 160) + (i % 2) * 14} cy={(t === 0 ? 45 : 150) + Math.floor(i / 2) * 14} r={p(0.34)} fill={col} />),
      )}
      <text x={c} y={c - 30} fontSize={7} fill={INK} textAnchor="middle">
        공격 구역 (공에서 1.8 m)
      </text>
      <text x={47} y={33} fontSize={7} fill={INK} textAnchor="middle">
        회색 팀
      </text>
      <text x={167} y={186} fontSize={7} fill={INK} textAnchor="middle">
        검정 팀
      </text>
      <text x={c} y={c + 31} fontSize={7} fill={INK} textAnchor="middle">
        파랑 팀 (치는 팀 4명 모두 공에)
      </text>
      <Dim x1={0} y1={-14} x2={W} y2={-14} label="20 m" size={8.5} dy={-7.5} />
      <Dim x1={-14} y1={0} x2={-14} y2={W} label="20 m" size={8.5} dx={-7.5} />
    </Frame>
  )
}

function BigVolleyball() {
  // dm 단위(×10). 배드민턴 복식 코트 13.40 m × 6.10 m, 짧은 서비스 라인은 네트에서 1.98 m (BWF 경기 규칙 제1조) — 빅발리볼은 이 코트를 그대로 쓴다
  const W = 134
  const H = 61
  const s = 19.8
  const lw = 0.5
  return (
    <Frame w={W} h={H} m={24} title="빅발리볼 코트 (배드민턴 복식 코트 13.4 m × 6.1 m)">
      <rect x={0} y={0} width={W} height={H} fill="#3a7d5c" stroke={LINE} strokeWidth={lw} />
      <line x1={W / 2 - s} y1={0} x2={W / 2 - s} y2={H} stroke={LINE} strokeWidth={lw} />
      <line x1={W / 2 + s} y1={0} x2={W / 2 + s} y2={H} stroke={LINE} strokeWidth={lw} />
      <line x1={W / 2} y1={-3} x2={W / 2} y2={H + 3} stroke="#111827" strokeWidth={1} />
      {[0, 1].map((side) =>
        [0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={`${side}-${i}`} cx={side === 0 ? 14 + (i % 3) * 13 : W - 14 - (i % 3) * 13} cy={H / 4 + Math.floor(i / 3) * (H / 2)} r={2.6} fill={side === 0 ? '#2563eb' : '#e07b39'} />
        )),
      )}
      <text x={W / 2 - s / 2} y={H / 2} fontSize={3.6} fill={LINE} textAnchor="middle" dominantBaseline="middle">
        네트 앞
      </text>
      <text x={W / 2 - s - 2} y={H / 2} fontSize={3.4} fill={LINE} textAnchor="end" dominantBaseline="middle">
        서브는 이 줄 뒤에서 →
      </text>
      <Dim x1={0} y1={-9} x2={W} y2={-9} label="13.4 m" size={4.8} dy={-3.8} />
      <Dim x1={-9} y1={0} x2={-9} y2={H} label="6.1 m" size={4.8} dx={-3.8} />
      <Dim x1={W / 2} y1={H + 8} x2={W / 2 + s} y2={H + 8} label="1.98 m" size={4.2} dy={3.8} />
      <text x={W / 2} y={H + 20} fontSize={4} fill={INK} textAnchor="middle">
        네트 1.55 m(초 · 여중) ~ 1.75 m(남고) · 한 팀 6명
      </text>
    </Frame>
  )
}

/*
 * 배드민턴 (2026-12-17): cm 단위. BWF Laws of Badminton(2025-04-26 v5.0) 제1조 · Diagram A —
 * 13.40 m × 6.10 m(복식), 단식 옆줄은 복식 옆줄 0.46 m 안쪽(5.18 m), 짧은 서비스 라인은 네트에서 1.98 m,
 * 복식 롱 서비스 라인은 끝줄 0.76 m 안쪽, 센터 라인은 짧은 서비스 라인 ~ 끝줄. 선(40 mm)은 그 구역에 들어감(1.3).
 * 그림 방향: 왼쪽 선수는 오른쪽(→)을 보고 서므로 그 선수의 '오른쪽 서비스 코트'는 그림 아래쪽이다.
 */
const BD = { L: 1340, W: 610, side: 46, ssl: 198, dl: 76 }
const BD_GREEN = '#2f7a56'
const BD_OUT = '#9aa39f'
const BD_TARGET = '#f2c14e'
const BD_SERVER = '#8cc0f0'
type BdArea = { x1: number; y1: number; x2: number; y2: number }
const bdNet = BD.L / 2
/** 서버(왼쪽 편 오른쪽 코트, 그림 아래) · 받는 곳(오른쪽 편 오른쪽 코트, 그림 위) */
const BD_SERVE: Record<'singles' | 'doubles', { from: BdArea; to: BdArea }> = {
  singles: { from: { x1: 0, y1: BD.W / 2, x2: bdNet - BD.ssl, y2: BD.W - BD.side }, to: { x1: bdNet + BD.ssl, y1: BD.side, x2: BD.L, y2: BD.W / 2 } },
  doubles: { from: { x1: BD.dl, y1: BD.W / 2, x2: bdNet - BD.ssl, y2: BD.W }, to: { x1: bdNet + BD.ssl, y1: 0, x2: BD.L - BD.dl, y2: BD.W / 2 } },
}
const mid = (a: BdArea) => ({ x: (a.x1 + a.x2) / 2, y: (a.y1 + a.y2) / 2 })
const box = (a: BdArea, fill: string, key?: string) => <rect key={key} x={a.x1} y={a.y1} width={a.x2 - a.x1} height={a.y2 - a.y1} fill={fill} />

function BdLines({ lw = 5 }: { lw?: number }) {
  const { L, W, side, ssl, dl } = BD
  const ln = (x1: number, y1: number, x2: number, y2: number, k: string) => <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={LINE} strokeWidth={lw} />
  return (
    <g>
      <rect x={0} y={0} width={L} height={W} fill="none" stroke={LINE} strokeWidth={lw} />
      {ln(0, side, L, side, 's1')}
      {ln(0, W - side, L, W - side, 's2')}
      {ln(dl, 0, dl, W, 'd1')}
      {ln(L - dl, 0, L - dl, W, 'd2')}
      {ln(bdNet - ssl, 0, bdNet - ssl, W, 'v1')}
      {ln(bdNet + ssl, 0, bdNet + ssl, W, 'v2')}
      {ln(0, W / 2, bdNet - ssl, W / 2, 'c1')}
      {ln(bdNet + ssl, W / 2, L, W / 2, 'c2')}
      <line x1={bdNet} y1={-24} x2={bdNet} y2={W + 24} stroke="#111827" strokeWidth={lw * 2.4} />
      <circle cx={bdNet} cy={-24} r={13} fill="#111827" />
      <circle cx={bdNet} cy={W + 24} r={13} fill="#111827" />
    </g>
  )
}

/** 코트 하나. area = 경기 중 안(in)으로 치는 곳, serve = 서비스 코트 보이기 */
function BdCourt({ x = 0, y = 0, area, serve, sides = false, children }: { x?: number; y?: number; area?: 'singles' | 'doubles'; serve?: 'singles' | 'doubles'; sides?: boolean; children?: ReactNode }) {
  const { L, W, side } = BD
  const s = serve ? BD_SERVE[serve] : null
  const t = { fontSize: 46, fill: LINE, fillOpacity: 0.75, textAnchor: 'middle' as const, dominantBaseline: 'middle' as const, fontWeight: 700 }
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={L} height={W} fill={area === 'singles' ? BD_OUT : BD_GREEN} />
      {area === 'singles' && box({ x1: 0, y1: side, x2: L, y2: W - side }, BD_GREEN)}
      {s && box(s.from, BD_SERVER)}
      {s && box(s.to, BD_TARGET)}
      <BdLines />
      {area === 'singles' && [side / 2, W - side / 2].map((cy) => (
        <text key={cy} x={L / 4} y={cy} {...t} fontSize={34} fill="#111827" fillOpacity={0.8}>아웃</text>
      ))}
      {sides && (
        <g>
          <text x={(bdNet - BD.ssl) / 2} y={W * 0.25} {...t}>왼쪽</text>
          <text x={(bdNet - BD.ssl) / 2} y={W * 0.75} {...t}>오른쪽</text>
          <text x={L - (bdNet - BD.ssl) / 2} y={W * 0.25} {...t}>오른쪽</text>
          <text x={L - (bdNet - BD.ssl) / 2} y={W * 0.75} {...t}>왼쪽</text>
        </g>
      )}
      {s && <BdArrow from={mid(s.from)} to={mid(s.to)} />}
      {children}
    </g>
  )
}

function BdArrow({ from, to }: { from: { x: number; y: number }; to: { x: number; y: number } }) {
  const cx = (from.x + to.x) / 2
  const cy = Math.min(from.y, to.y) - 60
  return (
    <g>
      <path d={`M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`} fill="none" stroke="#111827" strokeWidth={9} strokeDasharray="26 16" markerEnd="url(#bdarr)" />
      <circle cx={from.x} cy={from.y} r={22} fill="#1d4ed8" stroke={LINE} strokeWidth={6} />
    </g>
  )
}

const BdDefs = () => (
  <defs>
    <marker id="bdarr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 0 L10 5 L0 10 z" fill="#111827" />
    </marker>
  </defs>
)

function BadmintonLines() {
  const { L, W, side, ssl, dl } = BD
  // 번호를 단 선과 그 이름 (BWF Diagram A의 선 이름을 우리말로)
  const marks: { n: number; x: number; y: number; name: string }[] = [
    { n: 1, x: 0, y: W * 0.62, name: '끝줄 = 단식 롱 서비스 라인' },
    { n: 2, x: dl, y: W * 0.38, name: '복식 롱 서비스 라인' },
    { n: 3, x: bdNet - ssl, y: W * 0.62, name: '짧은 서비스 라인' },
    { n: 4, x: (bdNet - ssl) * 0.55, y: W / 2, name: '센터 라인' },
    { n: 5, x: L * 0.3, y: side, name: '단식 옆줄' },
    { n: 6, x: L * 0.3, y: W, name: '복식 옆줄' },
  ]
  return (
    <Frame w={L + 1080} h={W + 180} m={150} title="배드민턴 코트 선 이름과 치수 (BWF 경기 규칙 제1조)">
      <BdCourt sides />
      {marks.map((m) => (
        <g key={m.n}>
          <circle cx={m.x} cy={m.y} r={34} fill="#f97316" stroke={LINE} strokeWidth={5} />
          <text x={m.x} y={m.y + 2} fontSize={44} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{m.n}</text>
        </g>
      ))}
      <Dim x1={0} y1={-80} x2={L} y2={-80} label="13.40 m" size={56} dy={-40} />
      <Dim x1={-80} y1={0} x2={-80} y2={W} label="6.10 m (복식)" size={48} dx={-40} />
      <Dim x1={L + 70} y1={side} x2={L + 70} y2={W - side} label="5.18 m (단식)" size={48} dx={40} />
      <Dim x1={0} y1={W + 80} x2={dl} y2={W + 80} label="0.76" size={44} dy={46} />
      <Dim x1={dl} y1={W + 80} x2={bdNet - ssl} y2={W + 80} label="3.88 m" size={50} dy={46} />
      <Dim x1={bdNet - ssl} y1={W + 80} x2={bdNet} y2={W + 80} label="1.98 m" size={50} dy={46} />
      <text x={bdNet + 30} y={W + 140} fontSize={48} fill={INK}>네트: 가운데 1.524 m · 옆줄 위 1.55 m</text>
      {marks.map((m, i) => (
        <g key={m.n} transform={`translate(${L + 200} ${20 + i * 115})`}>
          <circle cx={0} cy={0} r={34} fill="#f97316" />
          <text x={0} y={2} fontSize={44} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{m.n}</text>
          <text x={56} y={2} fontSize={58} fill={INK} dominantBaseline="middle">{m.name}</text>
        </g>
      ))}
    </Frame>
  )
}

/** 두 코트를 옆으로 견줌 (장 전체 그림용) */
type PairRow = { label: string; note: string; area?: 'singles' | 'doubles'; serve?: 'singles' | 'doubles'; half?: 'right' | 'left' }
function BdPair({ title, rows, Court = BdCourt }: { title: string; rows: PairRow[]; Court?: (p: PairRow & { x?: number; y?: number }) => ReactNode }) {
  const gap = 200
  const top = 230
  return (
    <Frame w={rows.length * (BD.L + gap) - gap} h={BD.W + top + 40} m={110} title={title}>
      <BdDefs />
      {rows.map((r, i) => {
        const x = i * (BD.L + gap)
        return (
          <g key={r.label}>
            <text x={x} y={90} fontSize={84} fontWeight={800} fill={INK}>{r.label}</text>
            <text x={x} y={170} fontSize={50} fill={INK}>{r.note}</text>
            <Court {...r} x={x} y={top} />
          </g>
        )
      })}
    </Frame>
  )
}

const BadmintonPlay = () => (
  <BdPair
    title="배드민턴 단식과 복식 경기 코트 비교"
    rows={[
      { label: '단식', note: '안쪽 옆줄 · 끝줄 안 — 길고 좁게', area: 'singles' },
      { label: '복식', note: '바깥 옆줄 · 끝줄 안 — 넓게', area: 'doubles' },
    ]}
  />
)
const BadmintonServe = () => (
  <BdPair
    title="배드민턴 단식과 복식 서비스 코트 비교"
    rows={[
      { label: '단식 서비스', note: '안쪽 옆줄 ~ 끝줄 — 좁고 길게', serve: 'singles' },
      { label: '복식 서비스', note: '바깥 옆줄 ~ 복식 롱 서비스 라인 — 넓고 짧게', serve: 'doubles' },
    ]}
  />
)

/** 복식 서브 순서 (제11조): A1이 처음 서브, 받는 사람은 B1 */

/*
 * 테니스 (2026-12-17): ITF Rules of Tennis 2026 제1조 — 23.77 m × 단식 8.23 m · 복식 10.97 m, 서비스 라인은 네트에서 6.40 m,
 * 센터 서비스 라인은 두 서비스 라인 사이, 센터 마크는 끝줄 가운데 10 cm. 배드민턴 그림과 같은 크기로 보이게 1 = 1.774 cm(23.77 m = 1340).
 */
const TU = 2377 / 1340
const TN = { L: 1340, W: 1097 / TU, alley: 137 / TU, svc: 640 / TU }
const tnNet = TN.L / 2
type TnArea = { x1: number; y1: number; x2: number; y2: number }
const tnBox = (a: TnArea, fill: string) => <rect x={a.x1} y={a.y1} width={a.x2 - a.x1} height={a.y2 - a.y1} fill={fill} />

function TnLines({ lw = 5 }: { lw?: number }) {
  const { L, W, alley, svc } = TN
  const ln = (x1: number, y1: number, x2: number, y2: number, k: string) => <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={LINE} strokeWidth={lw} />
  return (
    <g>
      <rect x={0} y={0} width={L} height={W} fill="none" stroke={LINE} strokeWidth={lw} />
      {ln(0, alley, L, alley, 's1')}
      {ln(0, W - alley, L, W - alley, 's2')}
      {ln(tnNet - svc, alley, tnNet - svc, W - alley, 'v1')}
      {ln(tnNet + svc, alley, tnNet + svc, W - alley, 'v2')}
      {ln(tnNet - svc, W / 2, tnNet + svc, W / 2, 'c')}
      {ln(0, W / 2, 16, W / 2, 'm1')}
      {ln(L - 16, W / 2, L, W / 2, 'm2')}
      <line x1={tnNet} y1={-28} x2={tnNet} y2={W + 28} stroke="#111827" strokeWidth={lw * 2.4} />
      <circle cx={tnNet} cy={-28} r={13} fill="#111827" />
      <circle cx={tnNet} cy={W + 28} r={13} fill="#111827" />
    </g>
  )
}

/** 테니스 코트 하나. area = 랠리 때 인, serve = 서버가 서는 곳(끝줄 뒤) · 받는 서비스 코트, half = 오른쪽(듀스) · 왼쪽(애드) */
function TnCourt({ x = 0, y = 0, area, serve, half = 'right', sides = false, children }: { x?: number; y?: number; area?: 'singles' | 'doubles'; serve?: 'singles' | 'doubles'; half?: 'right' | 'left'; sides?: boolean; children?: ReactNode }) {
  const { L, W, alley, svc } = TN
  // 왼쪽 선수는 오른쪽(→)을 보고 서므로 그 선수의 오른쪽 = 그림 아래
  const right = half === 'right'
  const edge = serve === 'singles' ? alley : 0
  const from: TnArea = right ? { x1: -90, y1: W / 2, x2: -8, y2: W - edge } : { x1: -90, y1: edge, x2: -8, y2: W / 2 }
  const to: TnArea = right ? { x1: tnNet, y1: alley, x2: tnNet + svc, y2: W / 2 } : { x1: tnNet, y1: W / 2, x2: tnNet + svc, y2: W - alley }
  const t = { fontSize: 46, fill: LINE, fillOpacity: 0.8, textAnchor: 'middle' as const, dominantBaseline: 'middle' as const, fontWeight: 700 }
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={L} height={W} fill={area === 'singles' ? BD_OUT : BD_GREEN} />
      {area === 'singles' && tnBox({ x1: 0, y1: alley, x2: L, y2: W - alley }, BD_GREEN)}
      {serve && tnBox(from, BD_SERVER)}
      {serve && tnBox(to, BD_TARGET)}
      <TnLines />
      {area === 'singles' && [alley / 2, W - alley / 2].map((cy) => (
        <text key={cy} x={L / 4} y={cy} {...t} fontSize={34} fill="#111827">아웃</text>
      ))}
      {sides && (
        <g>
          <text x={tnNet - svc / 2} y={W * 0.33} {...t}>왼쪽</text>
          <text x={tnNet - svc / 2} y={W * 0.67} {...t}>오른쪽</text>
          <text x={tnNet + svc / 2} y={W * 0.33} {...t}>오른쪽</text>
          <text x={tnNet + svc / 2} y={W * 0.67} {...t}>왼쪽</text>
        </g>
      )}
      {serve && <BdArrow from={{ x: (from.x1 + from.x2) / 2, y: (from.y1 + from.y2) / 2 }} to={{ x: (to.x1 + to.x2) / 2, y: (to.y1 + to.y2) / 2 }} />}
      {children}
    </g>
  )
}

function TennisLines() {
  const { L, W, alley, svc } = TN
  const marks: { n: number; x: number; y: number; name: string }[] = [
    { n: 1, x: 0, y: W * 0.3, name: '베이스라인 (끝줄)' },
    { n: 2, x: L * 0.2, y: alley, name: '단식 사이드라인' },
    { n: 3, x: L * 0.2, y: W, name: '복식 사이드라인' },
    { n: 4, x: tnNet - svc, y: W * 0.72, name: '서비스 라인' },
    { n: 5, x: tnNet - svc / 2, y: W / 2, name: '센터 서비스 라인' },
    { n: 6, x: 8, y: W / 2, name: '센터 마크' },
  ]
  return (
    <Frame w={L + 1080} h={W + 180} m={150} title="테니스 코트 선 이름과 치수 (ITF 테니스 규칙 제1조)">
      <TnCourt sides />
      {marks.map((m) => (
        <g key={m.n}>
          <circle cx={m.x} cy={m.y} r={34} fill="#f97316" stroke={LINE} strokeWidth={5} />
          <text x={m.x} y={m.y + 2} fontSize={44} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{m.n}</text>
        </g>
      ))}
      <Dim x1={0} y1={-80} x2={L} y2={-80} label="23.77 m" size={56} dy={-40} />
      <Dim x1={-80} y1={0} x2={-80} y2={W} label="10.97 m (복식)" size={48} dx={-40} />
      <Dim x1={L + 70} y1={alley} x2={L + 70} y2={W - alley} label="8.23 m (단식)" size={48} dx={40} />
      <Dim x1={tnNet - svc} y1={W + 80} x2={tnNet} y2={W + 80} label="6.40 m" size={50} dy={46} />
      <Dim x1={0} y1={W + 80} x2={tnNet - svc} y2={W + 80} label="5.49 m" size={50} dy={46} />
      <text x={tnNet + 30} y={W + 140} fontSize={48} fill={INK}>네트: 가운데 0.914 m · 기둥 1.07 m</text>
      {marks.map((m, i) => (
        <g key={m.n} transform={`translate(${L + 200} ${20 + i * 115})`}>
          <circle cx={0} cy={0} r={34} fill="#f97316" />
          <text x={0} y={2} fontSize={44} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{m.n}</text>
          <text x={56} y={2} fontSize={58} fill={INK} dominantBaseline="middle">{m.name}</text>
        </g>
      ))}
    </Frame>
  )
}

const TennisPlay = () => (
  <BdPair
    title="테니스 단식과 복식 경기 코트 비교"
    Court={TnCourt}
    rows={[
      { label: '단식', note: '안쪽 사이드라인 · 베이스라인 안', area: 'singles' },
      { label: '복식', note: '바깥 사이드라인(복도까지) · 베이스라인 안', area: 'doubles' },
    ]}
  />
)
const TennisServe = () => (
  <BdPair
    title="테니스 서브 위치 — 오른쪽(듀스 코트)과 왼쪽(애드 코트)"
    Court={TnCourt}
    rows={[
      { label: '오른쪽에서', note: '게임 첫 점 · 이 게임에서 짝수 점을 끝낸 뒤', serve: 'singles', half: 'right' },
      { label: '왼쪽에서', note: '이 게임에서 홀수 점을 끝낸 뒤', serve: 'singles', half: 'left' },
    ]}
  />
)

/** 점수 부르기 (제5조): 0(러브) → 15 → 30 → 40 → 게임, 40-40 듀스 */
function TennisScore() {
  const step = (x: number, y: number, big: string, small: string, fill: string, k: string) => (
    <g key={k} transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={230} height={230} rx={30} fill={fill} />
      <text x={115} y={110} fontSize={100} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{big}</text>
      <text x={115} y={192} fontSize={42} fill={LINE} textAnchor="middle">{small}</text>
    </g>
  )
  const arrow = (x: number, y: number, k: string) => <text key={k} x={x} y={y} fontSize={80} fill={INK} textAnchor="middle" dominantBaseline="middle">→</text>
  const pts = [
    ['0', '러브'],
    ['15', '1점'],
    ['30', '2점'],
    ['40', '3점'],
  ]
  return (
    <Frame w={1560} h={1000} m={60} title="테니스 점수 부르기 (ITF 테니스 규칙 제5조)">
      <text x={0} y={60} fontSize={64} fontWeight={800} fill={INK}>한 게임 점수</text>
      {pts.map(([b, sm], i) => step(i * 330, 110, b, sm, '#2563eb', `p${i}`))}
      {pts.map((_, i) => arrow(i * 330 + 280, 225, `a${i}`))}
      {step(4 * 330, 110, '게임', '4점', '#16a34a', 'g')}
      <text x={0} y={470} fontSize={64} fontWeight={800} fill={INK}>40 : 40이 되면</text>
      {step(0, 520, '듀스', '40 : 40', '#ea580c', 'd')}
      {arrow(280, 635, 'd1')}
      {step(330, 520, '어드', '한 점 앞섬', '#7c3aed', 'ad')}
      {arrow(610, 635, 'd2')}
      {step(660, 520, '게임', '또 이기면', '#16a34a', 'g2')}
      <text x={960} y={600} fontSize={50} fill={INK}>어드에서 지면</text>
      <text x={960} y={670} fontSize={50} fill={INK}>다시 듀스 ↺</text>
      <text x={0} y={860} fontSize={54} fill={INK}>서버 점수를 먼저 불러요: 서버 2점 · 받는 쪽 1점 = “30 : 15”</text>
      <text x={0} y={950} fontSize={54} fill={INK}>세트: 6게임 먼저(2게임 차) · 6 : 6이면 타이브레이크</text>
    </Frame>
  )
}

/** 복식 서브 순서 (제14 · 15조): 게임마다 팀을 바꿔, 팀 안에서는 번갈아 */
function TennisDoublesOrder() {
  const games = [
    ['1게임', 'A1', 'A팀이 정함'],
    ['2게임', 'B1', 'B팀이 정함'],
    ['3게임', 'A2', '1게임 서버 짝'],
    ['4게임', 'B2', '2게임 서버 짝'],
    ['5게임', 'A1', '처음으로'],
  ]
  return (
    <Frame w={1800} h={900} m={60} title="테니스 복식 서브 순서 (ITF 테니스 규칙 제14 · 15조)">
      <text x={0} y={60} fontSize={64} fontWeight={800} fill={INK}>서브는 한 게임 동안 한 사람이 해요</text>
      {games.map(([g, who, note], i) => {
        const x = i * 360
        const a = who[0] === 'A'
        return (
          <g key={g} transform={`translate(${x} 110)`}>
            <rect x={0} y={0} width={330} height={330} rx={30} fill={a ? '#2563eb' : '#ea580c'} />
            <text x={165} y={70} fontSize={56} fontWeight={700} fill={LINE} textAnchor="middle">{g}</text>
            <text x={165} y={190} fontSize={110} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{who}</text>
            <text x={165} y={290} fontSize={40} fill={LINE} textAnchor="middle">서브</text>
            <text x={165} y={400} fontSize={46} fill={INK} textAnchor="middle">{note}</text>
          </g>
        )
      })}
      <text x={0} y={620} fontSize={64} fontWeight={800} fill={INK}>받는 쪽은 한 점마다 번갈아 받아요</text>
      <text x={0} y={710} fontSize={52} fill={INK}>첫 점은 받는 팀이 정한 사람 → 다음 점은 그 짝 → 다시 처음 사람 …</text>
      <text x={0} y={790} fontSize={52} fill={INK}>서브가 돌아온 뒤에는 두 사람 중 누가 쳐도 돼요 (둘이 함께 치면 실점)</text>
    </Frame>
  )
}


/*
 * 탁구 (2026-12-17): ITTF 규칙 2.1.1 탁구대 2.74 m × 1.525 m, 2.1.6 복식 가운데 선, 2.6.3 서브(복식은 오른쪽 반 코트끼리),
 * 2.8 치는 순서, 2.13 서브 · 받기 순서. 1 = 0.25 cm (2.74 m = 1096)
 */
const TT = { L: 1096, W: 610 }
const TT_BLUE = '#1f4e8c'
function TtTable({ x = 0, y = 0, serve }: { x?: number; y?: number; serve?: 'singles' | 'doubles' }) {
  const { L, W } = TT
  const dbl = serve === 'doubles'
  // 왼쪽 서버는 오른쪽(→)을 보므로 서버의 오른쪽 반 = 그림 아래, 받는 사람(←)의 오른쪽 반 = 그림 위
  const b1 = { x: L * 0.27, y: dbl ? W * 0.75 : W * 0.6 }
  const b2 = { x: L * 0.73, y: dbl ? W * 0.25 : W * 0.4 }
  const start = { x: -70, y: dbl ? W * 0.8 : W * 0.65 }
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={L} height={W} fill={TT_BLUE} />
      {serve && (dbl ? <rect x={0} y={W / 2} width={L / 2} height={W / 2} fill={BD_SERVER} opacity={0.85} /> : <rect x={0} y={0} width={L / 2} height={W} fill={BD_SERVER} opacity={0.55} />)}
      {serve && (dbl ? <rect x={L / 2} y={0} width={L / 2} height={W / 2} fill={BD_TARGET} /> : <rect x={L / 2} y={0} width={L / 2} height={W} fill={BD_TARGET} />)}
      <rect x={0} y={0} width={L} height={W} fill="none" stroke={LINE} strokeWidth={8} />
      <line x1={0} y1={W / 2} x2={L} y2={W / 2} stroke={LINE} strokeWidth={dbl ? 5 : 2} strokeDasharray={dbl ? undefined : '14 12'} opacity={dbl ? 1 : 0.6} />
      <line x1={L / 2} y1={-40} x2={L / 2} y2={W + 40} stroke="#111827" strokeWidth={14} />
      {serve && (
        <g>
          <path d={`M ${start.x} ${start.y} Q ${(start.x + b1.x) / 2} ${b1.y - 120} ${b1.x} ${b1.y} Q ${(b1.x + b2.x) / 2} ${Math.min(b1.y, b2.y) - 160} ${b2.x} ${b2.y}`} fill="none" stroke="#111827" strokeWidth={9} strokeDasharray="26 16" markerEnd="url(#bdarr)" />
          {[b1, b2].map((b, i) => (
            <g key={i}>
              <circle cx={b.x} cy={b.y} r={30} fill={LINE} stroke="#111827" strokeWidth={6} />
              <text x={b.x} y={b.y + 2} fontSize={38} fontWeight={800} fill="#111827" textAnchor="middle" dominantBaseline="middle">{i + 1}</text>
            </g>
          ))}
          <circle cx={start.x} cy={start.y} r={22} fill="#1d4ed8" stroke={LINE} strokeWidth={6} />
        </g>
      )}
    </g>
  )
}
const TtServe = () => (
  <BdPair
    title="탁구 단식 서브와 복식 서브 (ITTF 규칙 2.6.3)"
    Court={TtTable}
    rows={[
      { label: '단식', note: '내 코트 ①에 한 번 → 상대 코트 ② 어디든 한 번', serve: 'singles' },
      { label: '복식', note: '내 오른쪽 반 ① → 상대 오른쪽 반 ② (대각선)', serve: 'doubles' },
    ]}
  />
)

/** 복식 치는 순서(2.8.2)와 서브 순서(2.13.5) */
function TtDoublesOrder() {
  const card = (x: number, y: number, top: string, big: string, fill: string, k: string) => (
    <g key={k} transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={300} height={250} rx={30} fill={fill} />
      <text x={150} y={62} fontSize={48} fontWeight={700} fill={LINE} textAnchor="middle">{top}</text>
      <text x={150} y={170} fontSize={84} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{big}</text>
    </g>
  )
  const hits: [string, string, string][] = [
    ['① 서브', 'A1', '#2563eb'],
    ['② 받기', 'B1', '#ea580c'],
    ['③', 'A2', '#2563eb'],
    ['④', 'B2', '#ea580c'],
    ['⑤', 'A1', '#2563eb'],
  ]
  const serves: [string, string, string][] = [
    ['1 · 2점', 'A1 → B1', '#2563eb'],
    ['3 · 4점', 'B1 → A2', '#ea580c'],
    ['5 · 6점', 'A2 → B2', '#2563eb'],
    ['7 · 8점', 'B2 → A1', '#ea580c'],
  ]
  return (
    <Frame w={1880} h={1000} m={60} title="탁구 복식 치는 순서와 서브 순서 (ITTF 규칙 2.8.2 · 2.13.5)">
      <text x={0} y={60} fontSize={64} fontWeight={800} fill={INK}>치는 순서 — 짝과 번갈아 한 번씩</text>
      {hits.map(([t, b, f], i) => card(i * 380, 100, t, b, f, `h${i}`))}
      {hits.slice(1).map((_, i) => (
        <text key={i} x={i * 380 + 340} y={235} fontSize={70} fill={INK} textAnchor="middle" dominantBaseline="middle">→</text>
      ))}
      <text x={0} y={510} fontSize={64} fontWeight={800} fill={INK}>서브 순서 — 2점마다, 받던 사람이 서버가 돼요</text>
      {serves.map(([t, b, f], i) => (
        <g key={i} transform={`translate(${i * 470} 550)`}>
          <rect x={0} y={0} width={420} height={250} rx={30} fill={f} />
          <text x={210} y={62} fontSize={48} fontWeight={700} fill={LINE} textAnchor="middle">{t}</text>
          <text x={210} y={170} fontSize={80} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{b}</text>
        </g>
      ))}
      <text x={0} y={900} fontSize={50} fill={INK}>서버 → 받는 사람. 다음 서버 = 방금 받은 사람, 다음 받는 사람 = 방금 서버의 짝</text>
      <text x={0} y={975} fontSize={50} fill={INK}>10 : 10부터는 1점마다 서브를 바꿔요 (2.13.3)</text>
    </Frame>
  )
}


/** 피클볼 복식 서브 차례 (USA Pickleball 2026 규칙 5.B · 6.B.2) */
function PbDoublesSeq() {
  const steps: [string, string, string, string][] = [
    ['게임 시작', '0 - 0 - 2', '첫 서브 팀은 한 명만', '#7c3aed'],
    ['1번 서버', '이기면 계속', '1점마다 좌우 바꿔 서브', '#2563eb'],
    ['랠리를 지면', '2번 서버', '짝이 이어서 서브', '#0891b2'],
    ['또 지면', '사이드 아웃', '서브가 상대 팀으로', '#ea580c'],
  ]
  return (
    <Frame w={1880} h={1000} m={60} title="피클볼 복식 서브 차례와 점수 부르기 (USA Pickleball 규칙 5.B · 6.B.2)">
      <text x={0} y={60} fontSize={64} fontWeight={800} fill={INK}>복식은 두 사람이 모두 져야 서브가 넘어가요</text>
      {steps.map(([top, big, note, fill], i) => (
        <g key={i} transform={`translate(${i * 475} 100)`}>
          <rect x={0} y={0} width={410} height={290} rx={30} fill={fill} />
          <text x={210} y={66} fontSize={50} fontWeight={700} fill={LINE} textAnchor="middle">{top}</text>
          <text x={210} y={170} fontSize={62} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{big}</text>
          <text x={210} y={252} fontSize={38} fill={LINE} textAnchor="middle">{note}</text>
          {i < steps.length - 1 && <text x={447} y={150} fontSize={70} fill={INK} textAnchor="middle" dominantBaseline="middle">→</text>}
        </g>
      ))}
      <text x={0} y={510} fontSize={64} fontWeight={800} fill={INK}>점수는 숫자 세 개로 불러요</text>
      {[
        ['5', '서브 팀 점수', '#2563eb'],
        ['3', '받는 팀 점수', '#ea580c'],
        ['1', '서버 번호(1 · 2)', '#16a34a'],
      ].map(([n, label, fill], i) => (
        <g key={i} transform={`translate(${i * 560} 550)`}>
          <rect x={0} y={0} width={500} height={230} rx={30} fill={fill} />
          <text x={250} y={110} fontSize={110} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{n}</text>
          <text x={250} y={200} fontSize={46} fill={LINE} textAnchor="middle">{label}</text>
        </g>
      ))}
      <text x={0} y={880} fontSize={50} fill={INK}>“5 - 3 - 1” = 서브 팀 5점, 받는 팀 3점, 지금 1번 서버</text>
      <text x={0} y={960} fontSize={50} fill={INK}>서브 팀 점수가 0 · 짝수면 처음 서버가 오른쪽, 홀수면 왼쪽에 서요 (5.B.3)</text>
    </Frame>
  )
}


/*
 * 배구 (2026-12-17): FIVB 2025-2028 규칙 1.1 코트 18 × 9 m · 프리 존 3 m 이상, 1.3.4 공격선(가운데 선에서 3 m),
 * 1.4.2 서비스 존(끝선 뒤 너비 9 m), 2.1 네트 남 2.43 · 여 2.24 m, 2.4 안테나, 7.4 자리 번호, 7.6.2 로테이션. 1 = 1.343 cm
 */
const VU = 1800 / 1340
const VB = { L: 1340, W: 900 / VU, att: 300 / VU, free: 300 / VU }
const VB_ORANGE = '#c2672b'
function VolleyballLines() {
  const { L, W, att, free } = VB
  const net = L / 2
  const marks: { n: number; x: number; y: number; name: string }[] = [
    { n: 1, x: 0, y: W * 0.3, name: '엔드 라인 (끝선)' },
    { n: 2, x: L * 0.2, y: 0, name: '사이드 라인' },
    { n: 3, x: net + att, y: W * 0.7, name: '공격선 (어택 라인)' },
    { n: 4, x: net, y: W * 0.85, name: '센터 라인 (네트 아래)' },
    { n: 5, x: -free / 2, y: W * 0.85, name: '서비스 존 (끝선 뒤)' },
    { n: 6, x: net + 60, y: -60, name: '안테나 (네트 양 끝, 빨강)' },
  ]
  return (
    <Frame w={L + 1180} h={W + 260} m={260} title="배구 코트 선 이름과 치수 (FIVB 배구 규칙 1 · 2조)">
      <rect x={-free} y={-free} width={L + free * 2} height={W + free * 2} fill="#d9a066" opacity={0.35} />
      <text x={-free + 20} y={-free + 60} fontSize={46} fill={INK}>프리 존 (3 m 이상)</text>
      <rect x={0} y={0} width={L} height={W} fill={VB_ORANGE} />
      <rect x={net - att} y={0} width={att * 2} height={W} fill="#a8532a" />
      <rect x={0} y={0} width={L} height={W} fill="none" stroke={LINE} strokeWidth={6} />
      <line x1={net - att} y1={0} x2={net - att} y2={W} stroke={LINE} strokeWidth={6} />
      <line x1={net + att} y1={0} x2={net + att} y2={W} stroke={LINE} strokeWidth={6} />
      <line x1={net} y1={-30} x2={net} y2={W + 30} stroke="#111827" strokeWidth={14} />
      {[-60, W + 60].map((y) => <line key={y} x1={net} y1={y - 30} x2={net} y2={y + 30} stroke="#e11d48" strokeWidth={12} />)}
      {[0, W].map((y) => <line key={y} x1={-15} y1={y} x2={-30} y2={y} stroke={LINE} strokeWidth={6} />)}
      <text x={net - att / 2} y={W * 0.18} fontSize={44} fill={LINE} textAnchor="middle" dominantBaseline="middle">앞 지역</text>
      <text x={net + att / 2} y={W * 0.18} fontSize={44} fill={LINE} textAnchor="middle" dominantBaseline="middle">앞 지역</text>
      {marks.map((m) => (
        <g key={m.n}>
          <circle cx={m.x} cy={m.y} r={34} fill="#2563eb" stroke={LINE} strokeWidth={5} />
          <text x={m.x} y={m.y + 2} fontSize={44} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{m.n}</text>
        </g>
      ))}
      <Dim x1={0} y1={W + free + 70} x2={L} y2={W + free + 70} label="18 m" size={56} dy={46} />
      <Dim x1={L + free + 70} y1={0} x2={L + free + 70} y2={W} label="9 m" size={56} dx={60} />
      <Dim x1={net} y1={W + 150} x2={net + att} y2={W + 150} label="3 m" size={50} dy={46} />
      {marks.map((m, i) => (
        <g key={m.n} transform={`translate(${L + free + 260} ${-80 + i * 120})`}>
          <circle cx={0} cy={0} r={34} fill="#2563eb" />
          <text x={0} y={2} fontSize={44} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{m.n}</text>
          <text x={56} y={2} fontSize={56} fill={INK} dominantBaseline="middle">{m.name}</text>
        </g>
      ))}
      <text x={L + free + 210} y={680} fontSize={50} fill={INK}>네트 높이: 남자 2.43 m · 여자 2.24 m</text>
    </Frame>
  )
}

/** 자리 번호(7.4.1)와 로테이션(7.6.2): 네트가 위 */
function VolleyballRotation() {
  const S = 900
  const cell = (c: number, r: number) => ({ x: S * (c + 0.5) / 3, y: r === 0 ? S * 0.2 : S * 0.66 })
  const pos: Record<number, { x: number; y: number }> = { 4: cell(0, 0), 3: cell(1, 0), 2: cell(2, 0), 5: cell(0, 1), 6: cell(1, 1), 1: cell(2, 1) }
  const half = (x: number, title: string, note: string, arrows: boolean) => (
    <g transform={`translate(${x} 0)`}>
      <text x={0} y={-150} fontSize={72} fontWeight={800} fill={INK}>{title}</text>
      <text x={0} y={-80} fontSize={46} fill={INK}>{note}</text>
      <rect x={0} y={0} width={S} height={S} fill={VB_ORANGE} />
      <rect x={0} y={0} width={S} height={S * 0.33} fill="#a8532a" />
      <rect x={0} y={0} width={S} height={S} fill="none" stroke={LINE} strokeWidth={6} />
      <line x1={0} y1={S * 0.33} x2={S} y2={S * 0.33} stroke={LINE} strokeWidth={6} />
      <line x1={-30} y1={0} x2={S + 30} y2={0} stroke="#111827" strokeWidth={14} />
      <text x={S + 40} y={10} fontSize={44} fill={INK} dominantBaseline="middle">네트</text>
      {arrows &&
        ([[2, 1], [1, 6], [6, 5], [5, 4], [4, 3], [3, 2]] as const).map(([a, b]) => {
          const p = pos[a]
          const q = pos[b]
          const k = 0.3
          return <line key={a} x1={p.x + (q.x - p.x) * k} y1={p.y + (q.y - p.y) * k} x2={q.x - (q.x - p.x) * k} y2={q.y - (q.y - p.y) * k} stroke="#111827" strokeWidth={10} markerEnd="url(#bdarr)" />
        })}
      {Object.entries(pos).map(([n, p]) => (
        <g key={n}>
          <circle cx={p.x} cy={p.y} r={70} fill={n === '1' && arrows ? '#1d4ed8' : LINE} stroke="#111827" strokeWidth={6} />
          <text x={p.x} y={p.y + 4} fontSize={80} fontWeight={800} fill={n === '1' && arrows ? LINE : '#111827'} textAnchor="middle" dominantBaseline="middle">{n}</text>
        </g>
      ))}
      {arrows && <text x={S * 0.83} y={S + 80} fontSize={46} fill={INK} textAnchor="middle">1번 자리가 서브</text>}
    </g>
  )
  return (
    <Frame w={2200} h={1240} m={60} title="배구 자리 번호와 로테이션 (FIVB 배구 규칙 7.4 · 7.6)">
      <BdDefs />
      <g transform="translate(0 220)">
        {half(0, '자리 번호', '앞줄 4 · 3 · 2 / 뒷줄 5 · 6 · 1', false)}
        {half(1150, '로테이션', '서브권을 얻으면 시계 방향으로 한 칸', true)}
      </g>
    </Frame>
  )
}


/*
 * 야구 (2026-12-17): WBSC 공식 야구 규칙 2025-2026 — 2.1.1 내야 한 변 27.43 m, 2.1.2 파울 기둥까지 83.82 m 이상,
 * 2.1.3 표 홈 → 투수판 18.44 m(60피트 6인치), 6.78 스트라이크 존, 9.10 · 10.7 아웃. 1 = 10 cm, 홈 플레이트가 아래
 */
const BB_GRASS = '#3f7d3a'
const BB_DIRT = '#c8955f'
type FieldSpec = { title: string; pitch: number | null; specs: [string, string][]; tee?: boolean }
const BASEBALL_SPEC: FieldSpec = {
  title: '야구장 — 내야와 외야 (WBSC 공식 야구 규칙 2.1)',
  pitch: 18.44 / 27.43,
  specs: [
    ['루 사이', '27.43 m (90피트)'],
    ['홈 → 투수판', '18.44 m (60피트 6인치)'],
    ['홈 → 파울 기둥', '83.82 m 이상'],
    ['12세 이하', '루 22.86 m · 투수 15.54 m'],
  ],
}
/** 내야 · 외야 그림 (루 사이를 같은 크기로 그리고, 투수판은 루 사이에 대한 비율로) */
function BaseballField({ spec = BASEBALL_SPEC }: { spec?: FieldSpec }) {
  const side = 274.3
  const home = { x: 0, y: 0 }
  const r = side / Math.SQRT2
  const first = { x: r, y: -r }
  const second = { x: 0, y: -2 * r }
  const third = { x: -r, y: -r }
  const mound = { x: 0, y: -(spec.pitch ?? 0) * side }
  const foul = 838 / Math.SQRT2
  const base = (b: { x: number; y: number }, k: string) => <rect key={k} x={b.x - 14} y={b.y - 14} width={28} height={28} fill={LINE} stroke="#111827" strokeWidth={3} transform={`rotate(45 ${b.x} ${b.y})`} />
  const tag = (x: number, y: number, t: string, anchor: 'start' | 'middle' | 'end' = 'middle') => <text x={x} y={y} fontSize={38} fontWeight={700} fill={INK} textAnchor={anchor} dominantBaseline="middle">{t}</text>
  return (
    <Frame w={1720} h={900} m={60} title={spec.title}>
      <g transform="translate(560 820)">
        <path d={`M 0 0 L ${-foul} ${-foul} A ${foul * 1.42} ${foul * 1.42} 0 0 1 ${foul} ${-foul} Z`} fill={BB_GRASS} />
        <path d={`M ${home.x} ${home.y} L ${first.x} ${first.y} L ${second.x} ${second.y} L ${third.x} ${third.y} Z`} fill={BB_GRASS} stroke={BB_DIRT} strokeWidth={26} strokeLinejoin="round" />
        <line x1={0} y1={0} x2={-foul} y2={-foul} stroke={LINE} strokeWidth={5} />
        <line x1={0} y1={0} x2={foul} y2={-foul} stroke={LINE} strokeWidth={5} />
        {spec.pitch !== null && <circle cx={mound.x} cy={mound.y} r={28} fill={BB_DIRT} stroke="#8a5a2b" strokeWidth={3} />}
        {spec.pitch !== null && <rect x={-10} y={mound.y - 3} width={20} height={6} fill={LINE} />}
        {spec.tee && <rect x={-6} y={-46} width={12} height={40} fill="#111827" />}
        {spec.tee && <circle cx={0} cy={-54} r={12} fill="#fde047" stroke="#111827" strokeWidth={3} />}
        {base(first, 'b1')}
        {base(second, 'b2')}
        {base(third, 'b3')}
        <path d="M -14 -6 L 14 -6 L 14 6 L 0 18 L -14 6 Z" fill={LINE} stroke="#111827" strokeWidth={3} />
        {tag(0, 58, '홈 플레이트')}
        {tag(first.x + 34, first.y, '1루', 'start')}
        {tag(second.x, second.y - 40, '2루')}
        {tag(third.x - 34, third.y, '3루', 'end')}
        {spec.pitch !== null && tag(48, mound.y, '투수판', 'start')}
        {spec.tee && tag(-28, -54, '티', 'end')}
        {tag(-foul + 40, -foul + 90, '파울 라인', 'start')}
        <text x={0} y={-2 * r - 190} fontSize={52} fontWeight={800} fill={LINE} textAnchor="middle">외야 (페어 지역)</text>
        <text x={0} y={spec.tee ? -130 : -80} fontSize={40} fontWeight={800} fill={LINE} textAnchor="middle">내야</text>
        <text x={-foul + 10} y={-60} fontSize={44} fill={INK} textAnchor="start">파울 지역</text>
        <text x={foul - 10} y={-60} fontSize={44} fill={INK} textAnchor="end">파울 지역</text>
      </g>
      <g transform="translate(1120 120)">
        {spec.specs.map(([a, b], i) => (
          <g key={a} transform={`translate(0 ${i * 150})`}>
            <text x={0} y={0} fontSize={44} fontWeight={800} fill={INK}>{a}</text>
            <text x={0} y={60} fontSize={42} fill={INK}>{b}</text>
          </g>
        ))}
      </g>
    </Frame>
  )
}

const SOFTBALL_SPEC: FieldSpec = {
  title: '소프트볼 경기장 (WBSC 소프트볼 규칙 부록 F)',
  pitch: 13.11 / 18.29,
  specs: [
    ['루 사이', '18.29 m (60피트)'],
    ['홈 → 투수판', '여자 13.11 m · 남자 14.02 m'],
    ['15세 이하 여자', '투수 거리 12.19 m'],
    ['1루', '두 칸짜리 더블 베이스'],
  ],
}
const TEEBALL_SPEC: FieldSpec = {
  title: '티볼 경기장 (학교 운동장에 맞춤)',
  pitch: null,
  tee: true,
  specs: [
    ['루 사이', '약 15~18 m (운동장에 맞춤)'],
    ['투수', '없음 — 티 위의 공을 쳐요'],
    ['티 높이', '타자 허리 높이로 조절'],
  ],
}

/** 스트라이크 존 (6.78): 홈 플레이트 위, 무릎 아래 ~ 어깨 위와 바지 위 가운데 */
function StrikeZone() {
  const C = { skin: '#f2c9a0', shirt: '#2563eb', pants: '#e5e7eb', ink: '#111827' }
  return (
    <Frame w={1500} h={900} m={50} title="스트라이크 존 (WBSC 공식 야구 규칙 6.78)">
      <g transform="translate(230 40)">
        <circle cx={120} cy={70} r={60} fill={C.skin} stroke={C.ink} strokeWidth={4} />
        <rect x={60} y={140} width={130} height={250} rx={30} fill={C.shirt} stroke={C.ink} strokeWidth={4} />
        <rect x={60} y={390} width={130} height={170} rx={20} fill={C.pants} stroke={C.ink} strokeWidth={4} />
        <rect x={70} y={560} width={50} height={230} rx={20} fill={C.pants} stroke={C.ink} strokeWidth={4} />
        <rect x={130} y={560} width={50} height={230} rx={20} fill={C.pants} stroke={C.ink} strokeWidth={4} />
        <line x1={190} y1={230} x2={300} y2={120} stroke="#8a5a2b" strokeWidth={22} strokeLinecap="round" />
        <rect x={320} y={265} width={260} height={380} fill="#fde047" opacity={0.55} stroke="#ca8a04" strokeWidth={8} strokeDasharray="22 12" />
        <text x={450} y={455} fontSize={46} fontWeight={800} fill={C.ink} textAnchor="middle" dominantBaseline="middle">스트라이크</text>
        <text x={450} y={520} fontSize={46} fontWeight={800} fill={C.ink} textAnchor="middle" dominantBaseline="middle">존</text>
        <line x1={20} y1={140} x2={600} y2={140} stroke={C.ink} strokeWidth={3} strokeDasharray="10 8" />
        <line x1={20} y1={390} x2={600} y2={390} stroke={C.ink} strokeWidth={3} strokeDasharray="10 8" />
        <line x1={20} y1={645} x2={600} y2={645} stroke={C.ink} strokeWidth={3} strokeDasharray="10 8" />
        <path d="M 320 830 L 580 830 L 580 800 L 450 780 L 320 800 Z" fill={LINE} stroke={C.ink} strokeWidth={4} />
        <text x={450} y={870} fontSize={40} fill={C.ink} textAnchor="middle">홈 플레이트 위</text>
      </g>
      <g transform="translate(880 120)">
        <text x={0} y={60} fontSize={50} fill={INK}>어깨 위</text>
        <text x={0} y={190} fontSize={50} fontWeight={800} fill="#ca8a04">↑ 위쪽 끝 = 가운데</text>
        <text x={0} y={330} fontSize={50} fill={INK}>바지 위</text>
        <text x={0} y={585} fontSize={50} fontWeight={800} fill="#ca8a04">↓ 아래쪽 끝 = 무릎 아래</text>
        <text x={0} y={720} fontSize={42} fill={INK}>공이 조금이라도 존을 지나면</text>
        <text x={0} y={780} fontSize={42} fill={INK}>스트라이크 (치려는 자세로 판단)</text>
      </g>
    </Frame>
  )
}

/** 아웃이 되는 경우 (9.10 · 10.7 · 6.32) */
function BaseballOuts() {
  const outs: [string, string, string, string][] = [
    ['삼진', '스트라이크 3개', '9.10.2', '#2563eb'],
    ['플라이 아웃', '뜬 공을 바로 잡음', '9.10.1', '#0891b2'],
    ['포스 아웃', '꼭 가야 할 루를 먼저 밟음', '6.32 · 10.7.6', '#7c3aed'],
    ['태그 아웃', '루에서 떨어진 주자를 공으로 터치', '10.7.4', '#ea580c'],
  ]
  return (
    <Frame w={1800} h={760} m={60} title="야구 아웃이 되는 경우 (WBSC 공식 야구 규칙 9.10 · 10.7)">
      <text x={0} y={60} fontSize={64} fontWeight={800} fill={INK}>아웃 3개면 공격과 수비를 바꿔요</text>
      {outs.map(([t, d, ref, fill], i) => (
        <g key={t} transform={`translate(${(i % 2) * 910} ${110 + Math.floor(i / 2) * 320})`}>
          <rect x={0} y={0} width={870} height={280} rx={30} fill={fill} />
          <text x={40} y={95} fontSize={82} fontWeight={800} fill={LINE}>{t}</text>
          <text x={40} y={180} fontSize={50} fill={LINE}>{d}</text>
          <text x={40} y={245} fontSize={38} fill={LINE} opacity={0.85}>규칙 {ref}</text>
        </g>
      ))}
    </Frame>
  )
}


/*
 * 핸드볼 (2026-12-17): IHF 실내 핸드볼 규칙 2025-07-01 제1조 — 40 × 20 m, 골 3 m × 2 m, 골 에어리어(골대에서 반지름 6 m),
 * 프리 스로 라인(9 m, 점선), 7 m 선(1 m), 골키퍼 제한선(4 m), 교대 라인(센터 라인에서 4.5 m). 1 = 2.985 cm
 */
const HU = 4000 / 1340
const HB = { L: 1340, W: 2000 / HU, m: 100 / HU }
function hbArea(R: number) {
  const cy = HB.W / 2
  const p = 150 / HU
  return `M 0 ${cy - p - R} A ${R} ${R} 0 0 1 ${R} ${cy - p} L ${R} ${cy + p} A ${R} ${R} 0 0 1 0 ${cy + p + R}`
}
function HbHalf() {
  const { W, m } = HB
  const cy = W / 2
  return (
    <g>
      <path d={`${hbArea(6 * m)} Z`} fill="#93c5fd" stroke={LINE} strokeWidth={5} />
      <path d={hbArea(9 * m)} fill="none" stroke={LINE} strokeWidth={5} strokeDasharray="14 12" />
      <line x1={7 * m} y1={cy - 0.5 * m} x2={7 * m} y2={cy + 0.5 * m} stroke={LINE} strokeWidth={6} />
      <line x1={4 * m} y1={cy - 0.15 * m} x2={4 * m} y2={cy + 0.15 * m} stroke={LINE} strokeWidth={6} />
      <rect x={-22} y={cy - 1.5 * m} width={22} height={3 * m} fill="#e11d48" />
    </g>
  )
}
function HandballLines() {
  const { L, W, m } = HB
  const cy = W / 2
  const marks: { n: number; x: number; y: number; name: string }[] = [
    { n: 1, x: 2.6 * m, y: cy + 3 * m, name: '골 에어리어 (6 m) — 골키퍼만' },
    { n: 2, x: 9.4 * m, y: cy - 4 * m, name: '프리 스로 라인 (9 m, 점선)' },
    { n: 3, x: 7 * m, y: cy + 1.2 * m, name: '7 m 선 — 7 m 던지기' },
    { n: 4, x: 4 * m, y: cy - 1.1 * m, name: '골키퍼 제한선 (4 m)' },
    { n: 5, x: L / 2 + 40, y: W * 0.2, name: '센터 라인 · 스로오프 원' },
    { n: 6, x: L / 2 - 2.25 * m, y: -36, name: '교대 라인 (센터에서 4.5 m)' },
  ]
  return (
    <Frame w={L + 1150} h={W + 200} m={140} title="핸드볼 코트 선 이름과 치수 (IHF 핸드볼 규칙 제1조)">
      <rect x={0} y={0} width={L} height={W} fill="#2f6fae" />
      <rect x={0} y={0} width={L} height={W} fill="none" stroke={LINE} strokeWidth={6} />
      <line x1={L / 2} y1={0} x2={L / 2} y2={W} stroke={LINE} strokeWidth={5} />
      <circle cx={L / 2} cy={cy} r={2 * m} fill="none" stroke={LINE} strokeWidth={5} />
      {[-1, 1].map((k) => <line key={k} x1={L / 2 + k * 4.5 * m} y1={-12} x2={L / 2 + k * 4.5 * m} y2={12} stroke={LINE} strokeWidth={6} />)}
      <defs>
        <clipPath id="hbclip">
          <rect x={-30} y={0} width={L + 60} height={W} />
        </clipPath>
      </defs>
      <g clipPath="url(#hbclip)">
        <HbHalf />
        <g transform={`translate(${L} 0) scale(-1 1)`}>
          <HbHalf />
        </g>
      </g>
      {marks.map((k) => (
        <g key={k.n}>
          <circle cx={k.x} cy={k.y} r={32} fill="#f97316" stroke={LINE} strokeWidth={5} />
          <text x={k.x} y={k.y + 2} fontSize={42} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{k.n}</text>
        </g>
      ))}
      <Dim x1={0} y1={W + 70} x2={L} y2={W + 70} label="40 m" size={56} dy={46} />
      <Dim x1={-70} y1={0} x2={-70} y2={W} label="20 m" size={52} dx={-46} />
      {marks.map((k, i) => (
        <g key={k.n} transform={`translate(${L + 200} ${30 + i * 115})`}>
          <circle cx={0} cy={0} r={32} fill="#f97316" />
          <text x={0} y={2} fontSize={42} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{k.n}</text>
          <text x={54} y={2} fontSize={52} fill={INK} dominantBaseline="middle">{k.name}</text>
        </g>
      ))}
      <text x={L + 160} y={W + 60} fontSize={50} fill={INK}>골: 너비 3 m · 높이 2 m (빨강)</text>
    </Frame>
  )
}


/*
 * 플로어볼 (2026-12-17): IFF 경기 규칙 2026 — 101 링크 40 × 20 m, 102 골 구역 4 × 5 m(짧은 판에서 2.85 m),
 * 골키퍼 구역 1 × 2.5 m(골 구역 뒷선에서 0.65 m 앞), 그 뒷선 = 골라인, 골대 1.6 m, 페이스오프 점(옆 판에서 1.5 m). 1 = 2.985 cm
 */
function FlHalf() {
  const { W, m } = HB
  const cy = W / 2
  return (
    <g>
      <rect x={2.85 * m} y={cy - 2.5 * m} width={4 * m} height={5 * m} fill="#bfdbfe" stroke="#1e3a8a" strokeWidth={5} />
      <rect x={3.5 * m} y={cy - 1.25 * m} width={1 * m} height={2.5 * m} fill="#93c5fd" stroke="#1e3a8a" strokeWidth={5} />
      <rect x={3.5 * m - 22} y={cy - 0.8 * m} width={22} height={1.6 * m} fill="#e11d48" />
      {[1.5 * m, W - 1.5 * m].map((y) => <circle key={y} cx={3.5 * m} cy={y} r={12} fill="#1e3a8a" />)}
    </g>
  )
}
function FloorballRink() {
  const { L, W, m } = HB
  const cy = W / 2
  const marks: { n: number; x: number; y: number; name: string }[] = [
    { n: 1, x: 6.85 * m + 34, y: cy - 2 * m, name: '골 구역 (4 m × 5 m)' },
    { n: 2, x: 4 * m, y: cy + 2 * m, name: '골키퍼 구역 (1 m × 2.5 m)' },
    { n: 3, x: 3.5 * m, y: cy - 1.25 * m - 40, name: '골라인 · 골 (너비 1.6 m)' },
    { n: 4, x: 3.5 * m + 40, y: 1.5 * m + 36, name: '페이스오프 점' },
    { n: 5, x: L / 2 + 40, y: W * 0.25, name: '센터 라인 · 센터 점' },
    { n: 6, x: L * 0.3, y: -40, name: '판 (링크를 둘러싼 낮은 벽)' },
  ]
  return (
    <Frame w={L + 1100} h={W + 200} m={140} title="플로어볼 링크 선 이름과 치수 (IFF 경기 규칙 101 · 102)">
      <rect x={0} y={0} width={L} height={W} rx={3 * m} fill="#e5e7eb" stroke="#374151" strokeWidth={14} />
      <line x1={L / 2} y1={0} x2={L / 2} y2={W} stroke="#1e3a8a" strokeWidth={5} />
      <circle cx={L / 2} cy={cy} r={12} fill="#1e3a8a" />
      {[1.5 * m, W - 1.5 * m].map((y) => <circle key={y} cx={L / 2} cy={y} r={12} fill="#1e3a8a" />)}
      <FlHalf />
      <g transform={`translate(${L} 0) scale(-1 1)`}>
        <FlHalf />
      </g>
      {marks.map((k) => (
        <g key={k.n}>
          <circle cx={k.x} cy={k.y} r={32} fill="#f97316" stroke={LINE} strokeWidth={5} />
          <text x={k.x} y={k.y + 2} fontSize={42} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{k.n}</text>
        </g>
      ))}
      <Dim x1={0} y1={W + 70} x2={L} y2={W + 70} label="40 m" size={56} dy={46} />
      <Dim x1={-70} y1={0} x2={-70} y2={W} label="20 m" size={52} dx={-46} />
      <Dim x1={0} y1={W + 150} x2={3.5 * m} y2={W + 150} label="3.5 m" size={44} dy={40} />
      {marks.map((k, i) => (
        <g key={k.n} transform={`translate(${L + 200} ${30 + i * 115})`}>
          <circle cx={0} cy={0} r={32} fill="#f97316" />
          <text x={0} y={2} fontSize={42} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{k.n}</text>
          <text x={54} y={2} fontSize={52} fill={INK} dominantBaseline="middle">{k.name}</text>
        </g>
      ))}
    </Frame>
  )
}


/*
 * 육상 (2026-12-18): World Athletics C2.1 기술 규칙(2026-12판) — TR24.3 바통 구역 30 m · 출발선(스크래치 라인)은 구역 시작에서 20 m,
 * 바통 위치만으로 판정 · TR14 레인 너비 1.22 m. 1 m = 40
 */
function RelayZone() {
  const u = 40
  const L = 40 * u
  const lane = 130
  const y0 = 120
  const z0 = 5 * u
  const z1 = z0 + 30 * u
  const sc = z0 + 20 * u
  const run = (x: number, color: string, label: string) => (
    <g>
      <circle cx={x} cy={y0 + lane / 2} r={30} fill={color} stroke={LINE} strokeWidth={5} />
      <text x={x} y={y0 + lane + 66} fontSize={46} fontWeight={700} fill={INK} textAnchor="middle">{label}</text>
    </g>
  )
  return (
    <Frame w={L} h={540} m={60} title="이어달리기 바통 넘기는 구역 (World Athletics 기술 규칙 24.3)">
      <rect x={0} y={y0} width={L} height={lane} fill="#c2410c" />
      <line x1={0} y1={y0} x2={L} y2={y0} stroke={LINE} strokeWidth={6} />
      <line x1={0} y1={y0 + lane} x2={L} y2={y0 + lane} stroke={LINE} strokeWidth={6} />
      <rect x={z0} y={y0} width={z1 - z0} height={lane} fill="#fde68a" opacity={0.45} />
      {[z0, z1].map((x) => <line key={x} x1={x} y1={y0 - 30} x2={x} y2={y0 + lane + 30} stroke="#facc15" strokeWidth={12} />)}
      <line x1={sc} y1={y0} x2={sc} y2={y0 + lane} stroke={LINE} strokeWidth={10} strokeDasharray="18 12" />
      <text x={sc} y={y0 - 40} fontSize={46} fontWeight={800} fill={INK} textAnchor="middle">출발선(구간 시작)</text>
      <text x={z0} y={y0 - 40} fontSize={46} fill={INK} textAnchor="middle">구역 시작</text>
      <text x={z1} y={y0 - 40} fontSize={46} fill={INK} textAnchor="middle">구역 끝</text>
      {run(z0 - 2.5 * u, '#2563eb', '앞 주자 (바통)')}
      {run(z0 + 6 * u, '#16a34a', '받는 주자')}
      <path d={`M ${z0 + 7.5 * u} ${y0 + lane / 2} L ${z0 + 12 * u} ${y0 + lane / 2}`} stroke={LINE} strokeWidth={10} markerEnd="url(#arr)" />
      <Dim x1={z0} y1={y0 + lane + 150} x2={sc} y2={y0 + lane + 150} label="20 m" size={50} dy={44} />
      <Dim x1={sc} y1={y0 + lane + 150} x2={z1} y2={y0 + lane + 150} label="10 m" size={50} dy={44} />
      <Dim x1={z0} y1={y0 + lane + 270} x2={z1} y2={y0 + lane + 270} label="바통 넘기는 구역 30 m (4×100 m)" size={50} dy={44} />
      <text x={L - 20} y={y0 + lane / 2} fontSize={56} fontWeight={800} fill={LINE} textAnchor="end" dominantBaseline="middle">→</text>
      <text x={L - 10} y={y0 + lane + 66} fontSize={46} fill={INK} textAnchor="end">달리는 방향</text>
    </Frame>
  )
}

/* World Athletics C2.1 TR29 도움닫기 길 너비 1.22 m · 발구름판 1.22 m × 0.20 m, 앞 끝 = 구름선 · 모래밭 너비 2.75~3 m ·
 * TR30 구름선 → 모래밭 앞 1~3 m, 구름선 → 모래밭 끝 10 m 이상 · TR29 기록은 몸이 남긴 가장 가까운 자국 → 구름선, 구름선에 수직. 1 m = 80 */
function LongJumpPit() {
  const u = 80
  const cy = 260
  const board = 6 * u
  const pit0 = board + 0.2 * u + 2 * u
  const pitL = 8 * u
  const mark = pit0 + 3.4 * u
  return (
    <Frame w={pit0 + pitL + 40} h={540} m={110} title="멀리뛰기 발구름판과 모래밭 (World Athletics 기술 규칙 29 · 30)">
      <rect x={0} y={cy - 0.61 * u} width={board} height={1.22 * u} fill="#c2410c" />
      <text x={board / 2} y={cy} fontSize={46} fill={LINE} textAnchor="middle" dominantBaseline="middle">도움닫기 길 →</text>
      <Dim x1={-40} y1={cy - 0.61 * u} x2={-40} y2={cy + 0.61 * u} label="1.22 m" size={40} dx={-34} />
      <rect x={board} y={cy - 0.61 * u} width={0.2 * u} height={1.22 * u} fill="#ffffff" stroke={INK} strokeWidth={4} />
      <rect x={board + 0.2 * u} y={cy - 0.61 * u} width={2 * u} height={1.22 * u} fill="#c2410c" />
      <line x1={board + 0.2 * u} y1={cy - 1.9 * u} x2={board + 0.2 * u} y2={cy + 1.9 * u} stroke="#e11d48" strokeWidth={8} />
      <text x={board + 0.2 * u} y={cy - 1.9 * u - 24} fontSize={48} fontWeight={800} fill="#e11d48" textAnchor="middle">구름선</text>
      <text x={board + 0.1 * u} y={cy + 0.61 * u + 60} fontSize={42} fill={INK} textAnchor="end">발구름판 (흰색) 1.22 m × 0.20 m</text>
      <rect x={pit0} y={cy - 1.5 * u} width={pitL} height={3 * u} fill="#fcd9a0" stroke="#b45309" strokeWidth={5} />
      <text x={pit0 + pitL - 30} y={cy + 1.5 * u - 30} fontSize={44} fill="#7c2d12" textAnchor="end">모래밭 · 너비 2.75~3 m</text>
      <ellipse cx={mark + 0.3 * u} cy={cy + 0.15 * u} rx={0.5 * u} ry={0.22 * u} fill="#b45309" opacity={0.6} />
      <ellipse cx={mark - 0.05 * u} cy={cy - 0.35 * u} rx={0.16 * u} ry={0.12 * u} fill="#7c2d12" />
      <text x={mark + 0.6 * u} y={cy - 0.95 * u} fontSize={42} fill={INK} textAnchor="middle">가장 가까운 자국</text>
      <line x1={board + 0.2 * u} y1={cy - 0.35 * u} x2={mark - 0.05 * u} y2={cy - 0.35 * u} stroke="#2563eb" strokeWidth={8} markerEnd="url(#arr)" />
      <text x={(board + 0.2 * u + pit0) / 2} y={cy - 0.35 * u - 28} fontSize={46} fontWeight={800} fill="#2563eb" textAnchor="middle">기록</text>
      <Dim x1={board + 0.2 * u} y1={cy + 2.9 * u} x2={pit0} y2={cy + 2.9 * u} label="1~3 m" size={44} dy={40} />
      <Dim x1={board + 0.2 * u} y1={cy - 2.9 * u} x2={pit0 + pitL} y2={cy - 2.9 * u} label="구름선 → 모래밭 끝 10 m 이상" size={44} dy={-38} />
    </Frame>
  )
}


/*
 * 플라잉디스크 골프 한 홀 (2026-12-18): PDGA 공식 규칙(웹판 2026-01-01) — 802 라이(원반 바로 뒤) · 806 퍼팅 구역 10 m ·
 * OB(선 포함) 벌타 1. 홀 길이 · 모양은 예시(규칙에 정해진 길이 없음). 1 m = 12
 */
function DiscGolfHole() {
  const u = 12
  const W = 110 * u
  const H = 44 * u
  const tee = { x: 4 * u, y: H / 2 }
  const basket = { x: 98 * u, y: H / 2 - 4 * u }
  const disc = { x: 52 * u, y: H / 2 + 6 * u }
  const ob = H - 6 * u
  return (
    <Frame w={W} h={H + 60} m={60} title="플라잉디스크 골프 한 홀 — 티에서 바스켓까지 (PDGA 공식 규칙)">
      <rect x={0} y={0} width={W} height={ob} fill="#4d7c0f" rx={40} />
      <rect x={0} y={ob} width={W} height={H - ob} fill="#a8a29e" />
      <line x1={0} y1={ob} x2={W} y2={ob} stroke="#e11d48" strokeWidth={10} strokeDasharray="30 18" />
      <text x={W - 20} y={ob + 66} fontSize={46} fontWeight={800} fill="#9f1239" textAnchor="end">OB 선 — 선을 넘으면(선 포함) 벌타 1</text>
      <rect x={tee.x - 1.5 * u} y={tee.y - 2.5 * u} width={5 * u} height={5 * u} fill="#d6d3d1" stroke={LINE} strokeWidth={5} />
      <text x={tee.x + u} y={tee.y - 3.5 * u} fontSize={46} fontWeight={800} fill={LINE} textAnchor="middle">티</text>
      <path d={`M ${tee.x + 4 * u} ${tee.y} Q ${30 * u} ${tee.y - 14 * u} ${disc.x} ${disc.y}`} fill="none" stroke="#fde047" strokeWidth={8} strokeDasharray="20 14" markerEnd="url(#arr)" />
      <text x={28 * u} y={tee.y - 11 * u} fontSize={44} fill={LINE} textAnchor="middle">1번째 던지기</text>
      <circle cx={disc.x} cy={disc.y} r={22} fill="#f97316" stroke={LINE} strokeWidth={5} />
      <rect x={disc.x - 1.6 * u - 22} y={disc.y - 1.1 * u} width={1.6 * u} height={2.2 * u} fill="none" stroke={LINE} strokeWidth={5} />
      <text x={disc.x + 20} y={disc.y + 74} fontSize={42} fill={LINE} textAnchor="end">라이 (원반 바로 뒤)</text>
      <circle cx={basket.x} cy={basket.y} r={10 * u} fill="#65a30d" stroke={LINE} strokeWidth={5} strokeDasharray="16 12" />
      <text x={W - 30} y={basket.y + 10 * u + 50} fontSize={42} fill={LINE} textAnchor="end">퍼팅 구역 (반지름 10 m)</text>
      <path d={`M ${disc.x + 2 * u} ${disc.y} Q ${72 * u} ${disc.y - 2 * u} ${basket.x - 2 * u} ${basket.y + u}`} fill="none" stroke="#fde047" strokeWidth={8} strokeDasharray="20 14" markerEnd="url(#arr)" />
      <text x={70 * u} y={disc.y - 4 * u} fontSize={44} fill={LINE} textAnchor="middle">2번째 던지기</text>
      <circle cx={basket.x} cy={basket.y} r={36} fill="#facc15" stroke={INK} strokeWidth={6} />
      <text x={basket.x} y={basket.y - 54} fontSize={46} fontWeight={800} fill={LINE} textAnchor="middle">바스켓</text>
    </Frame>
  )
}

type BdStep = { head: string; score: string; note: string; a: [string, string]; b: [string, string]; srv: string; rcv: string }
// a = [A팀 오른쪽 서비스 코트(그림 아래), 왼쪽(그림 위)], b = [B팀 오른쪽(그림 위), 왼쪽(그림 아래)] — 빈 글자 = 아무도 없음
function BdOrder({ title, steps, summary }: { title: string; steps: BdStep[]; summary: string[] }) {
  const pos = (who: string, p: BdStep) => {
    const { L, W } = BD
    const xA = (bdNet - BD.ssl) * 0.55
    const xB = L - xA
    if (p.a[0] === who) return { x: xA, y: W * 0.75 }
    if (p.a[1] === who) return { x: xA, y: W * 0.25 }
    if (p.b[0] === who) return { x: xB, y: W * 0.25 }
    return { x: xB, y: W * 0.75 }
  }
  const colW = BD.L + 140
  const rowH = BD.W + 420
  const rows = Math.ceil((steps.length + 1) / 3)
  return (
    <Frame w={colW * 3 - 140} h={rowH * rows - 30} m={60} title={title}>
      <BdDefs />
      {steps.map((st, i) => {
        const x = (i % 3) * colW
        const y = Math.floor(i / 3) * rowH + 290
        const from = pos(st.srv, st)
        const end = pos(st.rcv, st)
        // 화살촉이 받는 선수 원에 가리지 않게 원 바깥에서 멈춘다
        const dx = from.x - end.x
        const dy = from.y - 60 - end.y
        const k = 80 / Math.hypot(dx, dy)
        const to = { x: end.x + dx * k, y: end.y + dy * k }
        return (
          <g key={st.head}>
            <text x={x} y={y - 190} fontSize={100} fontWeight={800} fill={INK}>{st.head}</text>
            <text x={x + BD.L} y={y - 190} fontSize={100} fontWeight={800} fill="#1d4ed8" textAnchor="end">A {st.score} B</text>
            <text x={x} y={y - 80} fontSize={70} fill={INK}>{st.note}</text>
            <BdCourt x={x} y={y}>
              <path d={`M ${from.x} ${from.y} Q ${(from.x + to.x) / 2} ${Math.min(from.y, to.y) - 60} ${to.x} ${to.y}`} fill="none" stroke={BD_TARGET} strokeWidth={12} strokeDasharray="30 18" markerEnd="url(#bdarr)" />
              {[...st.a, ...st.b].filter(Boolean).map((who) => {
                const p = pos(who, st)
                const team = who[0] === 'A'
                return (
                  <g key={who}>
                    <circle cx={p.x} cy={p.y} r={56} fill={team ? '#2563eb' : '#ea580c'} stroke={who === st.srv ? BD_TARGET : LINE} strokeWidth={who === st.srv ? 14 : 6} />
                    <text x={p.x} y={p.y + 3} fontSize={52} fontWeight={800} fill={LINE} textAnchor="middle" dominantBaseline="middle">{who}</text>
                  </g>
                )
              })}
            </BdCourt>
          </g>
        )
      })}
      <g transform={`translate(${(steps.length % 3) * colW} ${(rows - 1) * rowH + 200})`}>
        {summary.map((t, i) => (
          <text key={t} x={0} y={i * 125 - 60} fontSize={84} fontWeight={i === summary.length - 1 ? 800 : 500} fill={INK}>{t}</text>
        ))}
      </g>
    </Frame>
  )
}

/** 복식 서브 순서 (제11조): A1이 처음 서브, 받는 사람은 B1 */
const BadmintonDoublesOrder = () => (
  <BdOrder
    title="배드민턴 복식 서브 순서 (BWF 경기 규칙 제11조)"
    steps={[
      { head: '① 시작', score: '0 : 0', note: '0점(짝수) → 오른쪽 A1이 서브', a: ['A1', 'A2'], b: ['B1', 'B2'], srv: 'A1', rcv: 'B1' },
      { head: '② A팀 득점', score: '1 : 0', note: '서버 A1만 왼쪽으로 옮김', a: ['A2', 'A1'], b: ['B1', 'B2'], srv: 'A1', rcv: 'B2' },
      { head: '③ B팀 득점', score: '1 : 1', note: '자리 그대로 · 왼쪽 B2가 서브', a: ['A2', 'A1'], b: ['B1', 'B2'], srv: 'B2', rcv: 'A1' },
      { head: '④ B팀 득점', score: '1 : 2', note: '서버 B2만 오른쪽으로 옮김', a: ['A2', 'A1'], b: ['B2', 'B1'], srv: 'B2', rcv: 'A2' },
      { head: '⑤ A팀 득점', score: '2 : 2', note: '자리 그대로 · 오른쪽 A2가 서브', a: ['A2', 'A1'], b: ['B2', 'B1'], srv: 'A2', rcv: 'B2' },
    ]}
    summary={['팀 점수 짝수 → 오른쪽', '팀 점수 홀수 → 왼쪽', '서브 팀 득점 → 서버만 옮김', '받는 팀 득점 → 자리 그대로', '서브 차례', 'A1 → B2 → A2 → B1 …']}
  />
)

/** 단식 서브 순서 (제10조) */
const BadmintonSinglesOrder = () => (
  <BdOrder
    title="배드민턴 단식 서브 순서 (BWF 경기 규칙 제10조)"
    steps={[
      { head: '① 시작', score: '0 : 0', note: '0점(짝수) → 오른쪽에서 서브', a: ['A', ''], b: ['B', ''], srv: 'A', rcv: 'B' },
      { head: '② A 득점', score: '1 : 0', note: '1점(홀수) → 왼쪽으로 옮김', a: ['', 'A'], b: ['', 'B'], srv: 'A', rcv: 'B' },
      { head: '③ B 득점', score: '1 : 1', note: 'B가 서브권 · 1점 → 왼쪽', a: ['', 'A'], b: ['', 'B'], srv: 'B', rcv: 'A' },
      { head: '④ B 득점', score: '1 : 2', note: '2점(짝수) → 오른쪽으로 옮김', a: ['A', ''], b: ['B', ''], srv: 'B', rcv: 'A' },
      { head: '⑤ A 득점', score: '2 : 2', note: 'A가 서브권 · 2점 → 오른쪽', a: ['A', ''], b: ['B', ''], srv: 'A', rcv: 'B' },
    ]}
    summary={['서버 점수 짝수 → 오른쪽', '서버 점수 홀수 → 왼쪽', '서버 득점 → 옆 칸으로', '리시버 득점 → 서브권 넘어감', '받는 사람은 늘 대각선']}
  />
)

function PlateBaseball() {
  // 크기는 학교 운동장에 맞춘다(공식 규격 없음) — 배치만 그림
  const c = 100
  const d = 62
  const home = { x: c, y: 180 }
  const base = (dx: number, dy: number) => ({ x: home.x + dx, y: home.y + dy })
  const b1 = base(d, -d)
  const b2 = base(0, -2 * d)
  const b3 = base(-d, -d)
  return (
    <Frame w={200} h={200} m={14} title="플레이트 야구 경기장 (배치만, 크기는 운동장에 맞춤)">
      <path d={`M ${home.x} ${home.y} L ${b1.x + 60} ${b1.y - 60} A 170 170 0 0 0 ${b3.x - 60} ${b3.y - 60} Z`} fill="#86b97a" />
      <path d={`M ${home.x} ${home.y} L ${b1.x} ${b1.y} L ${b2.x} ${b2.y} L ${b3.x} ${b3.y} Z`} fill="#c9a26b" stroke={LINE} strokeWidth={1.2} />
      {[b1, b2, b3].map((b, i) => (
        <rect key={i} x={b.x - 4} y={b.y - 4} width={8} height={8} fill={LINE} transform={`rotate(45 ${b.x} ${b.y})`} />
      ))}
      <path d={`M ${home.x - 5} ${home.y} L ${home.x + 5} ${home.y} L ${home.x + 5} ${home.y + 4} L ${home.x} ${home.y + 8} L ${home.x - 5} ${home.y + 4} Z`} fill={LINE} />
      <rect x={home.x - 7} y={home.y - 20} width={14} height={9} fill="#e07b39" stroke="#111827" strokeWidth={0.6} />
      <circle cx={c} cy={home.y - 70} r={4} fill="#2563eb" />
      <line x1={c} y1={home.y - 64} x2={c} y2={home.y - 24} stroke="#2563eb" strokeWidth={1.2} strokeDasharray="3 2" markerEnd="url(#arr)" />
      <circle cx={home.x - 12} cy={home.y + 2} r={4} fill="#2563eb" />
      <text x={b1.x + 8} y={b1.y + 4} fontSize={7} fill={INK}>1루</text>
      <text x={b2.x} y={b2.y - 8} fontSize={7} fill={INK} textAnchor="middle">2루</text>
      <text x={b3.x - 8} y={b3.y + 4} fontSize={7} fill={INK} textAnchor="end">3루</text>
      <text x={c - 7} y={home.y - 70} fontSize={6.5} fill={INK} textAnchor="end" dominantBaseline="middle">투수(우리 편)</text>
      <text x={c + 4} y={home.y - 44} fontSize={6} fill={INK} dominantBaseline="middle">굴림</text>
      <text x={home.x + 10} y={home.y - 15} fontSize={6.5} fill={INK} dominantBaseline="middle">플레이트(경사판)</text>
      <text x={home.x - 18} y={home.y + 2} fontSize={6.5} fill={INK} textAnchor="end" dominantBaseline="middle">타자</text>
      <text x={c} y={8} fontSize={6.5} fill={INK} textAnchor="middle">크기는 운동장에 맞춰요 · 최대 2루까지</text>
    </Frame>
  )
}

export default function CourtDiagram({ court }: { court: CourtId }) {
  switch (court) {
    case 'basketball':
      return <Basketball />
    case 'football':
      return <Football />
    case 'futsal':
      return <Futsal />
    case 'netball':
      return <Netball />
    case 'tchoukball':
      return <Tchoukball />
    case 'ultimate':
      return <Ultimate />
    case 'tabletennis':
      return <TableTennis />
    case 'pickleball':
      return <Pickleball />
    case 'kinball':
      return <Kinball />
    case 'bigvolleyball':
      return <BigVolleyball />
    case 'platebaseball':
      return <PlateBaseball />
    case 'badminton':
      return <BadmintonLines />
    case 'badmintonPlay':
      return <BadmintonPlay />
    case 'badmintonServe':
      return <BadmintonServe />
    case 'badmintonDoublesOrder':
      return <BadmintonDoublesOrder />
    case 'badmintonSinglesOrder':
      return <BadmintonSinglesOrder />
    case 'tennis':
      return <TennisLines />
    case 'tennisPlay':
      return <TennisPlay />
    case 'tennisServe':
      return <TennisServe />
    case 'tennisScore':
      return <TennisScore />
    case 'tennisDoublesOrder':
      return <TennisDoublesOrder />
    case 'ttServe':
      return <TtServe />
    case 'ttDoublesOrder':
      return <TtDoublesOrder />
    case 'pbDoublesSeq':
      return <PbDoublesSeq />
    case 'volleyball':
      return <VolleyballLines />
    case 'volleyballRotation':
      return <VolleyballRotation />
    case 'baseball':
      return <BaseballField />
    case 'strikeZone':
      return <StrikeZone />
    case 'baseballOuts':
      return <BaseballOuts />
    case 'softball':
      return <BaseballField spec={SOFTBALL_SPEC} />
    case 'teeball':
      return <BaseballField spec={TEEBALL_SPEC} />
    case 'handball':
      return <HandballLines />
    case 'floorball':
      return <FloorballRink />
    case 'relayZone':
      return <RelayZone />
    case 'longJump':
      return <LongJumpPit />
    case 'discgolfHole':
      return <DiscGolfHole />
  }
}
