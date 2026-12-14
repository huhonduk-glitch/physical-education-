/**
 * 종목 자료 사진 (2026-10-27). 위키미디어 공용(Wikimedia Commons)의 자유 이용 사진만 — 저작권 만료(Public domain) · CC0 · CC BY · CC BY-SA.
 * 사진마다 저작자 · 라이선스 · 원본 주소를 화면과 PPT에 함께 적는다(CC 조건). 파일은 public/sports/ (800px로 줄여 앱에 넣음, 오프라인)
 */
export interface SportPhoto {
  src: string
  credit: string
  license: string
  url: string
  /** 삽화 · 도식(사진 아님): 슬라이드에서 자르지 않고 흰 카드 안에 온전히 */
  illust?: boolean
  /** 출처 사이트 (없으면 위키미디어 공용) */
  site?: string
  /** AI 생성 그림 (2026-12-14, Google Gemini) — 규칙과 맞는지 눈으로 확인한 것만 */
  ai?: boolean
}

/** '사진: 저작자 · 라이선스 · 사이트' 한 줄 */
export const photoCredit = (p: SportPhoto) => p.ai ? '그림: AI 생성(Google Gemini) · 규칙과 맞는지 확인한 참고 그림' : `${p.illust ? '그림' : '사진'}: ${p.credit} · ${p.license} · ${p.site ?? '위키미디어 공용'}`

export const PHOTOS: Record<string, SportPhoto> = {
  // AI 생성 장면 그림 (2026-12-14 교사: '종목다운 PPT') — public/sports/ai/, 한 장씩 눈으로 확인
  "ai-fb-overview": { src: "sports/ai/fb-sec-overview.jpg", credit: "AI 생성 — 학교 축구 경기", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-fb-throwin": { src: "sports/ai/fb-sec-throwin.jpg", credit: "AI 생성 — 스로인", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-fb-warmup": { src: "sports/ai/fb-sec-warmup.jpg", credit: "AI 생성 — 준비운동", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-fb-talk": { src: "sports/ai/fb-sec-talk.jpg", credit: "AI 생성 — 둘러앉아 이야기", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-fb-restart": { src: "sports/ai/fb-restart.jpg", credit: "다시 시작하는 4가지 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-foul": { src: "sports/ai/fb-foul.jpg", credit: "손과 골키퍼 반칙 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-signals": { src: "sports/ai/fb-signals.jpg", credit: "심판 신호 (AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-skills": { src: "sports/ai/fb-skills.jpg", credit: "기술 4가지 (AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-positions": { src: "sports/ai/fb-positions.jpg", credit: "포지션 4-4-2", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-tactics": { src: "sports/ai/fb-tactics.jpg", credit: "전술 작전판", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-k1": { src: "sports/ai/fb-key-1.jpg", credit: "핵심 규칙 — 손은 골키퍼만", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-k2": { src: "sports/ai/fb-key-2.jpg", credit: "핵심 규칙 — 오프사이드", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-k3": { src: "sports/ai/fb-key-3.jpg", credit: "핵심 규칙 — 반칙과 카드", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-fb-k4": { src: "sports/ai/fb-key-4.jpg", credit: "핵심 규칙 — 9.15 m", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-overview": { src: "sports/ai/nb-sec-overview.jpg", credit: "AI 생성 — 학교 넷볼 경기", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-nb-warmup": { src: "sports/ai/nb-sec-warmup.jpg", credit: "AI 생성 — 준비운동", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-nb-talk": { src: "sports/ai/nb-sec-talk.jpg", credit: "AI 생성 — 둘러앉아 이야기", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-nb-play": { src: "sports/ai/nb-play.jpg", credit: "센터 패스와 경기 진행", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-footwork": { src: "sports/ai/nb-footwork.jpg", credit: "풋워크와 반칙 벌칙 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-skills": { src: "sports/ai/nb-skills.jpg", credit: "기술 5가지 (AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-tactics": { src: "sports/ai/nb-tactics.jpg", credit: "전술 작전판", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-k1": { src: "sports/ai/nb-key-1.jpg", credit: "핵심 규칙 — 몸싸움 없음", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-k2": { src: "sports/ai/nb-key-2.jpg", credit: "핵심 규칙 — 0.9 m", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-k3": { src: "sports/ai/nb-key-3.jpg", credit: "핵심 규칙 — 드리블 없음", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-k4": { src: "sports/ai/nb-key-4.jpg", credit: "핵심 규칙 — 포지션 구역", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-nb-k5": { src: "sports/ai/nb-key-5.jpg", credit: "핵심 규칙 — 3초 · 서드", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-overview": { src: "sports/ai/bb-sec-overview.jpg", credit: "AI 생성 — 5명씩 두 팀 경기", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-bb-jumpball": { src: "sports/ai/bb-sec-jumpball.jpg", credit: "AI 생성 — 점프볼", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-bb-violation": { src: "sports/ai/bb-sec-violation.jpg", credit: "AI 생성 — 트래블링 신호", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-bb-holding": { src: "sports/ai/bb-sec-holding.jpg", credit: "AI 생성 — 잡기 파울", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-bb-warmup": { src: "sports/ai/bb-sec-warmup.jpg", credit: "AI 생성 — 준비운동", license: "AI 생성(Google Gemini)", url: "", ai: true },
  "ai-bb-skills": { src: "sports/ai/bb-skills.jpg", credit: "AI 생성 — 기술 5가지 동작", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-positions": { src: "sports/ai/bb-positions.jpg", credit: "AI 생성 — 포지션 다섯 자리", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-tactics": { src: "sports/ai/bb-tactics.jpg", credit: "AI 생성 — 전술 작전판", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-standings": { src: "sports/ai/bb-standings.jpg", credit: "AI 생성 — 리그전 순위", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-vio-1": { src: "sports/ai/bb-vio-1.jpg", credit: "규칙 개념 그림 — 발과 드리블 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-vio-2": { src: "sports/ai/bb-vio-2.jpg", credit: "규칙 개념 그림 — 시간 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-vio-3": { src: "sports/ai/bb-vio-3.jpg", credit: "규칙 개념 그림 — 코트와 슛 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-foul-1": { src: "sports/ai/bb-foul-1.jpg", credit: "규칙 개념 그림 — 개인 파울 · 슛 중 파울 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-foul-2": { src: "sports/ai/bb-foul-2.jpg", credit: "규칙 개념 그림 — 개인 · 팀 파울 수 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-foul-3": { src: "sports/ai/bb-foul-3.jpg", credit: "규칙 개념 그림 — 특별한 파울 (장면은 AI 생성)", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-signals": { src: "sports/ai/bb-signals.jpg", credit: "AI 생성 — 심판 신호 7가지", license: "AI 생성(Google Gemini)", url: "", ai: true, illust: true },
  "ai-bb-talk": { src: "sports/ai/bb-sec-talk.jpg", credit: "AI 생성 — 수업 마무리 이야기", license: "AI 생성(Google Gemini)", url: "", ai: true },
  // 자유 이용 삽화 (2026-11-03 교사 요청 "자유 이용 삽화를 최대한 찾아서") — 위키미디어 공용 · rawpixel 퍼블릭 도메인(CC0)
  "il-bb-jumpshot": { src: "sports/il-bb-jumpshot.jpg", credit: "johnny_automatic (Open Clip Art Library)", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Basketball_player.svg", illust: true, site: "위키미디어 공용" },
  "il-fs-22": { src: "sports/il-fs-22.jpg", credit: "Sribit", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Formasi_futsal_2-2_GK_F_F_A_P.svg", illust: true, site: "위키미디어 공용" },
  "il-fb-offside": { src: "sports/il-fb-offside.jpg", credit: "NielsF", license: "CC BY 2.5", url: "https://commons.wikimedia.org/wiki/File:Offsidelarge.svg", illust: true, site: "위키미디어 공용" },
  "il-jr-longrope": { src: "sports/il-jr-longrope.jpg", credit: "Ealita", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Permainan-Tradisional-Bermain-Lompat-Tali-3.svg", illust: true, site: "위키미디어 공용" },
  "il-vb-rotation": { src: "sports/il-vb-rotation.jpg", credit: "Nesnera", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Volleyball_rotation_pattern_and_zones.svg", illust: true, site: "위키미디어 공용" },
  "il-fb-player": { src: "sports/il-fb-player.jpg", credit: "퍼블릭 도메인 그림", license: "CC0", url: "https://www.rawpixel.com/image/6791797/vector-sticker-public-domain-blue", illust: true, site: "rawpixel" },
  "il-tt-players": { src: "sports/il-tt-players.jpg", credit: "퍼블릭 도메인 옛 그림", license: "CC0", url: "https://www.rawpixel.com/image/6605507/vector-vintage-public-domain-person", illust: true, site: "rawpixel" },
  "il-tn-player": { src: "sports/il-tn-player.jpg", credit: "퍼블릭 도메인 옛 그림", license: "CC0", url: "https://www.rawpixel.com/image/6449126/vector-sticker-public-domain-black", illust: true, site: "rawpixel" },
  "il-bs-batter": { src: "sports/il-bs-batter.jpg", credit: "퍼블릭 도메인 옛 그림", license: "CC0", url: "https://www.rawpixel.com/image/6439552/vector-vintage-public-domain-black", illust: true, site: "rawpixel" },
  // 2026-11-12 더 찾음 (교사 요청: 농구 · 배구 · 배드민턴 그림) — 위키미디어 공용, 눈으로 확인
  "il-bb-positions": { src: "sports/il-bb-positions.jpg", credit: "Henrik · GateKeeperX", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Basketball_positions.svg", illust: true, site: "위키미디어 공용" },
  "il-bb-zone": { src: "sports/il-bb-zone.jpg", credit: "Henrik · GateKeeperX · Makeemlighter", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Basketball_Defense_2-3_Zone.svg", illust: true, site: "위키미디어 공용" },
  "il-vb-court": { src: "sports/il-vb-court.jpg", credit: "Koreller", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Volleyball_Court.svg", illust: true, site: "위키미디어 공용" },
  "il-vb-picto": { src: "sports/il-vb-picto.jpg", credit: "Parutakupiu · Thadius856", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Volleyball_(indoor)_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "il-bd-court": { src: "sports/il-bd-court.jpg", credit: "Koreller", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Badminton_Court.svg", illust: true, site: "위키미디어 공용" },
  "il-bd-serve": { src: "sports/il-bd-serve.jpg", credit: "Cmglee", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Badminton_court_legal_bounds.svg", illust: true, site: "위키미디어 공용" },
  "il-bd-picto": { src: "sports/il-bd-picto.jpg", credit: "Parutakupiu · Thadius856", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Badminton_pictogram.svg", illust: true, site: "위키미디어 공용" },
  // 2026-11-14 더 찾음 (핸드볼 · 탁구 · 테니스 · 야구 · 소프트볼 · 육상 · 체조 · 넷볼) — 위키미디어 공용, 저작자 · 라이선스 API로 확인, 눈으로 확인
  "il-hb-picto": { src: "sports/il-hb-picto.jpg", credit: "Thadius856 · Parutakupiu", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Handball_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "il-tt-picto": { src: "sports/il-tt-picto.jpg", credit: "Thadius856 · Parutakupiu", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Table_tennis_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "il-sb-picto": { src: "sports/il-sb-picto.jpg", credit: "Thadius856 · Parutakupiu", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Softball_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "il-at-picto": { src: "sports/il-at-picto.jpg", credit: "Thadius856 · Parutakupiu", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Athletics_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "il-gy-picto": { src: "sports/il-gy-picto.jpg", credit: "Thadius856 · Parutakupiu", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Gymnastics_(artistic)_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "il-nb-picto": { src: "sports/il-nb-picto.jpg", credit: "Liveste (Thadius856 · Parutakupiu 그림을 고침)", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Netball_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "il-tn-court": { src: "sports/il-tn-court.jpg", credit: "NielsF", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Tennis_court_metric.svg", illust: true, site: "위키미디어 공용" },
  "il-bs-diamond": { src: "sports/il-bs-diamond.jpg", credit: "Cburnett", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Baseball_diamond_simplified.svg", illust: true, site: "위키미디어 공용" },
  "il-bs-positions": { src: "sports/il-bs-positions.jpg", credit: "Michael J", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Baseball_positions.svg", illust: true, site: "위키미디어 공용" },
  "vb-morgan": { src: "sports/vb-morgan.jpg", credit: "Hayes", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:William_G._Morgan.jpg" },
  "il-bs-scene": { src: "sports/il-bs-scene.jpg", credit: "퍼블릭 도메인 옛 그림", license: "CC0", url: "https://www.rawpixel.com/image/6486989/image-vintage-public-domain-people", illust: true, site: "rawpixel" },
  "bb-naismith": { src: "sports/bb-naismith.jpg", credit: "작자 미상", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Dr._James_Naismith.jpg" },
  "bb-ball": { src: "sports/bb-ball.jpg", credit: "User: MrX", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Isolated_basketball.png" },
  "bb-shot": { src: "sports/bb-shot.jpg", credit: "noahsilliman", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Basketball_hitting_a_basketball_goal.jpg" },
  "fb-morley": { src: "sports/fb-morley.jpg", credit: "\"L.N.A.\"", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Ebenezer_Morley_1913.png" },
  "fb-ball": { src: "sports/fb-ball.jpg", credit: "TaurusEmerald", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Li-Ning_Size_5_Soccer_Ball.jpg" },
  "fb-laws1863": { src: "sports/fb-laws1863.jpg", credit: "Adrian Roebuck", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Original_laws_of_the_game_1863.jpg" },
  "fs-game": { src: "sports/fs-game.jpg", credit: "U.S. Navy photo by Petty Officer 1st Class Josh Huebner/Released", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Futsal_DVIDS249733.jpg" },
  "fs-ball": { src: "sports/fs-ball.jpg", credit: "BugWarp", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Adidas_Telstar_18_Futsal_at_the_2018_YOG_Futsal_draw.jpg" },
  "nb-match": { src: "sports/nb-match.jpg", credit: "Samson Ssemakadde", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Netball_match.jpg" },
  "nb-1910": { src: "sports/nb-1910.jpg", credit: "National Library NZ on The Commons", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Netball_game,_ca_1910.jpg" },
  "tb-brandt": { src: "sports/tb-brandt.jpg", credit: "黃昱齊", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Dr-herman-brandt.jpg" },
  "tb-game": { src: "sports/tb-game.jpg", credit: "DavidSandoz from Crissier, Suisse", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:European_Tchoukball_Championships_2014.jpg" },
  "tb-frame": { src: "sports/tb-frame.jpg", credit: "Vimiye", license: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Tchoukball_vimi.jpg" },
  "ut-game": { src: "sports/ut-game.jpg", credit: "Drpoulette from Mexico City, Mexico", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Ultimate_frisbee_10.jpg" },
  "ut-disc": { src: "sports/ut-disc.jpg", credit: "작자 미상", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Discraft_UltraStar_Sportdisc_Ultimate_FrisbeeA.jpg" },
  "tt-match": { src: "sports/tt-match.jpg", credit: "Marcus Cyron", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Table_tennis_at_the_2018_Summer_Youth_Olympics_%E2%80%93_Women%27s_Singles_Bronze_Medal_Match_052.jpg" },
  "pb-court": { src: "sports/pb-court.jpg", credit: "Michael Barera", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Milwaukee_November_2022_34_(Plankinton_Arcade_pickleball_court).jpg" },
  "kb-touch": { src: "sports/kb-touch.jpg", credit: "Pierre-Yves Beaudouin", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:20e_journ%C3%A9e_du_championnat_de_france_2013-2014_de_Kin-Ball_009.jpg" },
  "fl-game": { src: "sports/fl-game.jpg", credit: "PtG", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Floorball_game_Classic_-_SPV.jpg" },
  "fl-stick": { src: "sports/fl-stick.jpg", credit: "Santeri Viinamäki", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Floorball_stick_blade_and_ball.jpg" },
  "il-fl-rink": { src: "sports/il-fl-rink.jpg", credit: "Kokiri (원본) · Eetwartti (벡터)", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Floorball_rink1.svg", illust: true, site: "위키미디어 공용" },
  "il-fl-picto": { src: "sports/il-fl-picto.jpg", credit: "Bearas", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Floorball_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "dg-sunset": { src: "sports/dg-sunset.jpg", credit: "kallerna", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Disc_golf_Yyteri.jpg" },
  "dg-basket": { src: "sports/dg-basket.jpg", credit: "kallerna", license: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Disc_golf_basket_2_in_Yyteri.jpg" },
  "dg-forehand": { src: "sports/dg-forehand.jpg", credit: "Cody090122", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Disc_golf_forehand.jpg" },
  "pb-paddle": { src: "sports/pb-paddle.jpg", credit: "OvertAnalyzer", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:A_pickleball_paddle_with_two_pickleballs.jpg", illust: true, site: "위키미디어 공용" },
  "kb-lift": { src: "sports/kb-lift.jpg", credit: "Shev123", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Match_de_kinball_evry_2013_initiation.JPG" },
  "il-tb-picto": { src: "sports/il-tb-picto.jpg", credit: "Citius Altius Fortius", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Tchoukball_pictogram.svg", illust: true, site: "위키미디어 공용" },
  "il-ut-picto": { src: "sports/il-ut-picto.jpg", credit: "Ferizv20", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Ultimate_pictogram.svg", illust: true, site: "위키미디어 공용" },
}
