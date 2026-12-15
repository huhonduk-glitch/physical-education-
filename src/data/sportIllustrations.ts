import type { Figure } from './sports'

/**
 * 절에 붙이는 자유 이용 삽화 (2026-11-03 교사 요청: "자유 이용 삽화를 최대한 찾아서 넣어").
 * 위키미디어 공용 · rawpixel 퍼블릭 도메인에서 CC0 · CC BY · CC BY-SA만, 그림 내용을 눈으로 확인하고 고름.
 * 저작자 · 라이선스는 sportPhotos.ts. 절에 이미 그림(경기장 · 사진)이 있으면 그것을 그대로 둔다.
 * 교과서 · 출판사 그림은 넣지 않는다(저작권, 공개 저장소).
 */
export const SECTION_ILLUST: Record<string, Record<string, Figure>> = {
  basketball: {
    '한눈에 보기': { kind: 'photo', photo: 'ai-bb-overview', caption: '두 팀이 코트에서 경기해요' },
    '경기 진행': { kind: 'photo', photo: 'ai-bb-jumpball', caption: '가운데 원에서 점프볼로 시작해요' },
    '주요 규칙 — 바이얼레이션': { kind: 'photo', photo: 'ai-bb-violation', caption: '공을 든 채 걸으면 트래블링 — 심판이 두 주먹을 돌려요' },
    '반칙(파울)과 벌칙': { kind: 'photo', photo: 'ai-bb-holding', caption: '상대 팔을 잡으면 파울 — 심판이 주먹을 들어요' },
    '심판 신호': { kind: 'photo', photo: 'ai-bb-signals', caption: '농구 심판 신호 7가지' },
    '안전 · 준비운동': { kind: 'photo', photo: 'ai-bb-warmup', caption: '발목 · 손가락 · 다리를 먼저 풀어요' },
    '생각해 봅시다': { kind: 'photo', photo: 'ai-bb-talk', caption: '수업을 마치며 둘러앉아 이야기해요' },
    기술: { kind: 'photo', photo: 'ai-bb-skills', caption: '드리블 · 체스트 패스 · 바운드 패스 · 레이업 · 세트 슛' },
    포지션: { kind: 'photo', photo: 'ai-bb-positions', caption: '공격 때 다섯 자리' },
    전술: { kind: 'photo', photo: 'ai-bb-tactics', caption: '속공 · 대인 방어 · 지역 방어 2-3 · 스크린' },
    '순위 정하기': { kind: 'photo', photo: 'ai-bb-standings', caption: '리그전 승점과 같을 때 정하는 순서 (FIBA 부록 D)' },
  },
  football: {
    '한눈에 보기': { kind: 'photo', photo: 'ai-fb-overview', caption: '두 팀이 손을 쓰지 않고 경기해요' },
    '주요 규칙 — 오프사이드': { kind: 'photo', photo: 'il-fb-offside', caption: '오프사이드 위치: 왼쪽 파랑 공격수가 공과 뒤에서 두 번째 수비수(점선)보다 상대 골라인에 가까워요' },
    '경기 진행': { kind: 'photo', photo: 'ai-fb-restart', caption: '다시 시작하는 4가지' },
    '반칙과 벌칙': { kind: 'photo', photo: 'ai-fb-foul', caption: '손 반칙과 골키퍼 8초' },
    '심판 신호': { kind: 'photo', photo: 'ai-fb-signals', caption: '축구 심판 신호와 카드' },
    '포지션': { kind: 'photo', photo: 'ai-fb-positions', caption: '4-4-2 배치 예' },
    '기술': { kind: 'photo', photo: 'ai-fb-skills', caption: '인사이드 킥 · 인스텝 킥 · 트래핑 · 드리블' },
    '전술': { kind: 'photo', photo: 'ai-fb-tactics', caption: '패스 앤 무브 · 넓게 벌리기 · 압박 · 수비 라인' },
    '안전 · 준비운동': { kind: 'photo', photo: 'ai-fb-warmup', caption: '발목 · 다리를 먼저 풀고 정강이 보호대를 차요' },
    '생각해 봅시다': { kind: 'photo', photo: 'ai-fb-talk', caption: '수업을 마치며 둘러앉아 이야기해요' },
  },
  futsal: { 포지션: { kind: 'photo', photo: 'il-fs-22', caption: '2-2 배치 — GK 골레이로 · A 뒤 수비(픽소) · F 양쪽(알라) · P 맨 앞(피보)' } },
  volleyball: {
    역사: { kind: 'photo', photo: 'vb-morgan', caption: '윌리엄 G. 모건 — 1895년 홀리오크 YMCA에서 배구(처음 이름 민토네트)를 만들었어요' },
    '경기장 · 인원': { kind: 'photo', photo: 'il-vb-court', caption: '배구 코트 18 m × 9 m — 가운데 점선이 네트, 양쪽 가로선이 공격선(어택 라인)' },
    '포지션': { kind: 'photo', photo: 'ai-vb-positions', caption: '세터 · 레프트 · 라이트 · 미들 · 리베로' },
    '기술': { kind: 'photo', photo: 'ai-vb-skills', caption: '언더핸드 · 오버핸드 · 서브 · 스파이크' },
    '점수 · 세트': { kind: 'photo', photo: 'ai-vb-overview', caption: '랠리를 이긴 팀이 1점' },
    '경기 방법 · 반칙': { kind: 'photo', photo: 'ai-vb-play', caption: '서브 · 작전시간 · 교체' },
    '심판 신호 (도표 11)': { kind: 'photo', photo: 'ai-vb-signals', caption: '배구 심판 신호' },
    '전술': { kind: 'photo', photo: 'ai-vb-tactics', caption: '3번 연결 · 빈 곳 · 블로킹 커버' },
    '안전 · 준비운동': { kind: 'photo', photo: 'ai-vb-warmup', caption: '어깨 · 손가락 · 발목을 풀어요' },
    '생각해 봅시다': { kind: 'photo', photo: 'ai-vb-talk', caption: '수업을 마치며 둘러앉아 이야기해요' },
  },
  badminton: {
    경기장: { kind: 'photo', photo: 'il-bd-court', caption: '배드민턴 코트 — 안쪽 세로선은 단식, 바깥 세로선은 복식 옆줄. 네트 가까운 가로선이 짧은 서비스 라인' },
    서브: { kind: 'photo', photo: 'il-bd-serve', caption: '서브가 떨어져야 하는 곳(초록) — 서버 점수가 짝수면 오른쪽, 홀수면 왼쪽 서비스 코트에서 대각선으로. 단식은 길고 좁게, 복식은 짧고 넓게. 맨 아래는 서브 뒤 랠리 때 코트' },
    '기술': { kind: 'photo', photo: 'ai-bd-skills', caption: '클리어 · 드롭 · 스매시 · 헤어핀' },
    '점수 · 게임': { kind: 'photo', photo: 'ai-bd-overview', caption: '랠리를 이긴 쪽이 1점' },
    '폴트 · 렛': { kind: 'photo', photo: 'ai-bd-net', caption: '네트에 닿으면 폴트' },
    '전술': { kind: 'photo', photo: 'ai-bd-tactics', caption: '네 모서리 · 속도 · 가운데 · 복식' },
    '안전 · 준비운동': { kind: 'photo', photo: 'ai-bd-warmup', caption: '종아리 · 어깨 · 손목을 풀어요' },
    '생각해 봅시다': { kind: 'photo', photo: 'ai-bd-talk', caption: '수업을 마치며 둘러앉아 이야기해요' },
  },
  tabletennis: {
    '한눈에 보기': { kind: 'photo', photo: 'il-tt-players', caption: '탁구 경기' },
    기술: { kind: 'photo', photo: 'il-tt-picto', caption: '라켓으로 공을 치는 모습(탁구 픽토그램)' },
  },
  tennis: {
    '한눈에 보기': { kind: 'photo', photo: 'il-tn-player', caption: '포핸드를 준비하는 선수' },
    경기장: { kind: 'photo', photo: 'il-tn-court', caption: '테니스 코트 — 안쪽 세로선 사이가 단식(8.23 m), 바깥 세로선 사이가 복식(10.97 m)이에요' },
  },
  baseball: {
    '한눈에 보기': { kind: 'photo', photo: 'il-bs-scene', caption: '타자 · 포수 · 주심' },
    경기장: { kind: 'photo', photo: 'il-bs-diamond', caption: '내야 — 홈 플레이트 · 1루 · 2루 · 3루가 정사각형을 이루고, 가운데에 투수 마운드, 양쪽으로 파울 라인이 뻗어요' },
    포지션: { kind: 'photo', photo: 'il-bs-positions', caption: '수비 아홉 자리 — 그림 속 번호는 기록할 때 쓰는 수비 번호예요(1 투수 · 2 포수 · 3 1루수 · 4 2루수 · 5 3루수 · 6 유격수 · 7 좌익수 · 8 중견수 · 9 우익수)' },
  },
  softball: {
    '한눈에 보기': { kind: 'photo', photo: 'il-sb-picto', caption: '공을 던지는 모습(소프트볼 픽토그램)' },
    기술: { kind: 'photo', photo: 'il-bs-batter', caption: '타격 준비 자세 (야구 그림)' },
  },
  handball: { 기술: { kind: 'photo', photo: 'il-hb-picto', caption: '뛰어올라 공을 던지는 모습(핸드볼 픽토그램)' } },
  netball: {
    '한눈에 보기': { kind: 'photo', photo: 'ai-nb-overview', caption: '드리블 없이 패스로만 공을 옮겨요' },
    '경기 진행': { kind: 'photo', photo: 'ai-nb-play', caption: '센터 패스로 시작해요' },
    '주요 규칙': { kind: 'photo', photo: 'ai-nb-footwork', caption: '발 쓰는 법과 반칙 벌칙' },
    '기술': { kind: 'photo', photo: 'ai-nb-skills', caption: '패스 3가지 · 슛 · 피벗' },
    '전술': { kind: 'photo', photo: 'ai-nb-tactics', caption: '도지 · 센터 패스 약속 · 2대 1 · 수비' },
    '안전 · 준비운동': { kind: 'photo', photo: 'ai-nb-warmup', caption: '손목 · 어깨를 풀고 착지는 부드럽게' },
    '생각해 봅시다': { kind: 'photo', photo: 'ai-nb-talk', caption: '수업을 마치며 둘러앉아 이야기해요' },
  },
  athletics: { '한눈에 보기': { kind: 'photo', photo: 'il-at-picto', caption: '달리는 모습(육상 픽토그램)' } },
  gymnastics: { '한눈에 보기': { kind: 'photo', photo: 'il-gy-picto', caption: '거꾸로 선 동작(기계체조 픽토그램)' } },
  teeball: { 기술: { kind: 'photo', photo: 'il-bs-batter', caption: '타격 준비 자세 (야구 그림)' } },
  jumprope: { '한눈에 보기': { kind: 'photo', photo: 'il-jr-longrope', caption: '긴 줄넘기 — 두 사람이 줄을 돌리고 가운데서 뛰어요' } },
  floorball: {
    '한눈에 보기': { kind: 'photo', photo: 'fl-stick', caption: '플로어볼 스틱 날과 구멍 뚫린 플라스틱 공' },
    경기장: { kind: 'photo', photo: 'il-fl-rink', caption: '링크 40 m × 20 m — 양쪽 끝 네모(4 m × 5 m)가 골 구역, 그 안 작은 네모가 골키퍼 구역이에요. 십자는 페이스오프 점(옆 판에서 1.5 m)' },
    기술: { kind: 'photo', photo: 'il-fl-picto', caption: '무릎을 굽히고 스틱 날을 바닥 가까이 두는 모습(플로어볼 픽토그램)' },
  },
  discgolf: {
    '한눈에 보기': { kind: 'photo', photo: 'dg-basket', caption: '바스켓 — 원반이 가운데 체인에 맞고 아래 바구니에 들어가면 그 홀이 끝나요' },
    기술: { kind: 'photo', photo: 'dg-forehand', caption: '포핸드(사이드암) — 두 손가락으로 원반 안쪽을 받쳐 옆으로 튕겨요' },
  },
  pickleball: { 용구: { kind: 'photo', photo: 'pb-paddle', caption: '패들과 공 — 파랑은 구멍이 큰 실내용, 노랑은 구멍이 작은 실외용이에요' } },
  kinball: { 기술: { kind: 'photo', photo: 'kb-lift', caption: '여럿이 손을 뻗어 큰 공을 받쳐 들어요(공원 킨볼 체험)' } },
  tchoukball: { 기술: { kind: 'photo', photo: 'il-tb-picto', caption: '프레임을 향해 뛰어올라 공을 던지는 모습(츄크볼 픽토그램)' } },
  ultimate: { 기술: { kind: 'photo', photo: 'il-ut-picto', caption: '원반을 향해 몸을 날리는 모습(얼티미트 픽토그램)' } },
}
