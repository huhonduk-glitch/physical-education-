// K-TacticBoard 기본 전술(v1.5.0, static/tactics.js DEFAULT_TEMPLATES) — 종목 가이드 「전술」에서 #preset=<id>로 연다.
// 전술보드 쪽 이름 · id가 바뀌면 이 목록도 같이 고친다. 피구는 PE LOG에 종목이 없어 뺐다.
export interface TacticPreset {
  id: string
  name: string
}

const p = (id: string, name: string): TacticPreset => ({ id, name })

/** PE LOG 종목 id → 전술보드 기본 전술 */
export const TACTIC_PRESETS: Record<string, TacticPreset[]> = {
  basketball: [p('tpl-basketball-fastbreak', '속공 3대2'), p('tpl-basketball-man', '대인 방어'), p('tpl-basketball-23', '2-3 지역방어'), p('tpl-basketball-pnr', '스크린 · 픽앤롤')],
  football: [p('tpl-soccer-442', '4-4-2 · 수비 라인 맞추기'), p('tpl-soccer-passmove', '패스 앤 무브(2대1)'), p('tpl-soccer-wide', '넓게 벌리기'), p('tpl-soccer-press', '압박(공 잃었을 때)')],
  futsal: [p('tpl-futsal-dia', '다이아몬드(1-2-1) 대형'), p('tpl-futsal-rotation', '로테이션'), p('tpl-futsal-press', '전방 압박'), p('tpl-futsal-counter', '역습')],
  volleyball: [p('tpl-volleyball-w', 'W 리시브 대형'), p('tpl-volleyball-3touch', '리시브 → 토스 → 공격'), p('tpl-volleyball-serve', '빈 곳 노리기(서브)'), p('tpl-volleyball-cover', '블로킹 뒤 커버')],
  handball: [p('tpl-handball-fastbreak', '속공'), p('tpl-handball-60', '6-0 수비'), p('tpl-handball-cross', '크로스')],
  badminton: [p('tpl-badminton-attack', '복식 공격(앞뒤 서기)'), p('tpl-badminton-defense', '복식 수비(나란히 서기)'), p('tpl-badminton-corners', '네 모서리 · 가운데로 돌아오기')],
  tabletennis: [p('tpl-tabletennis-3rd', '서브 뒤 3구 공격'), p('tpl-tabletennis-wide', '좌우 흔들기'), p('tpl-tabletennis-doubles', '복식 번갈아 치기')],
  floorball: [p('tpl-floorball-wide', '넓게 서기'), p('tpl-floorball-boards', '판 쓰기'), p('tpl-floorball-defense', '수비(패스 길 막기)')],
  teeball: [p('tpl-teeball-position', '수비 위치 · 앞뒤 조절'), p('tpl-teeball-relay', '중계 플레이'), p('tpl-teeball-gap', '빈 곳으로 치기')],
  netball: [p('tpl-netball-centre', '센터 패스 약속'), p('tpl-netball-dodge', '도지 · 리드'), p('tpl-netball-circle', '골 서클 2대1'), p('tpl-netball-defense', '수비(패스 길 막기)')],
  tchoukball: [p('tpl-tchoukball-triangle', '삼각 패스 → 슛'), p('tpl-tchoukball-switch', '양쪽 프레임 쓰기'), p('tpl-tchoukball-net', '수비 그물')],
  kinball: [p('tpl-kinball-spread', '흩어져 서기(수비)'), p('tpl-kinball-call', '공격(콜 → 치기)'), p('tpl-kinball-empty', '빈 곳으로 치기')],
  athletics: [p('tpl-relay-exchange', '계주 배턴 넘기기(교환구역)'), p('tpl-relay-second', '계주 곡선 뒤 두 번째 교환'), p('tpl-relay-curve', '계주 곡선 달리기')],
}

/** 버튼을 붙일 절 — 육상은 「전술」 절이 없어 계주 전술을 「이어달리기」에 붙인다 */
export const tacticSectionOf = (sport: string): string => (sport === 'athletics' ? '이어달리기' : '전술')
