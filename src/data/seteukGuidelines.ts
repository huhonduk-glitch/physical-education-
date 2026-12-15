/**
 * 2026학년도 학교생활기록부 기재요령(고등학교, 교육부훈령 제555호) + 체육 교과 특화 지식 베이스.
 * 공개된 교육부 공식 훈령 · 길라잡이 · 표준 한국어 맞춤법 기준을 앱 안에 구조화해
 * 1단계 오프라인 정밀 점검, 2단계 AI 교열 컨텍스트, 교사용 O/X 참고 사전에서 함께 쓴다.
 */

export type ReviewCategory =
  | 'prohibited' // 기재 금지 (총칙 3 · 4)
  | 'substitute' // 기재 유의어 · 대체 표현
  | 'spelling'   // 맞춤법 · 띄어쓰기 · 오타
  | 'style'      // 서술 방식 · 문체 · 과장
  | 'format'     // 기계적 오류 · 나이스 형식
  | 'length'     // 분량 적정성
  | 'duplicate'  // 중복 표현 · 반 유사도
  | 'content'    // 내용 · 구조 (체육 교과)

export const REVIEW_CATEGORY_META: Record<ReviewCategory, { label: string; short: string; desc: string }> = {
  prohibited: { label: '기재 금지', short: '금지', desc: '대회·수상·자격증·학교명·특정 기관·PAPS 2~5등급 등' },
  substitute: { label: '유의어 대체', short: '유의어', desc: '상품·플랫폼명을 일반 명칭으로 바꾸기' },
  spelling: { label: '맞춤법·띄어쓰기', short: '맞춤법', desc: '생기부 단골 오타·띄어쓰기 오류' },
  style: { label: '서술 방식·문체', short: '문체', desc: '명사형 종결·객관적 서술·과장/낙인 주의' },
  format: { label: '형식·기계적 오류', short: '형식', desc: '괄호 짝·공백 두 칸·기호·줄바꿈·허용 외 영문' },
  length: { label: '분량 적정성', short: '분량', desc: '나이스 1,500바이트 초과 및 수준별 권장 분량' },
  duplicate: { label: '중복·유사도', short: '중복', desc: '문장·어미 반복 및 같은 반 학생 간 복붙 유사도' },
  content: { label: '내용·구조', short: '내용', desc: '활동·과정·변화 균형 및 체육 교과 특화 지침' },
}

export const REVIEW_CATEGORY_ORDER: readonly ReviewCategory[] = [
  'prohibited',
  'substitute',
  'spelling',
  'style',
  'format',
  'length',
  'duplicate',
  'content',
]

/** 생기부에서 자주 틀리는 맞춤법 · 띄어쓰기 규칙 (정확한 치환 제안 제공) */
export interface SpellingRule {
  id: string
  re: RegExp
  fix: string
  reason: string
}

export const SPELLING_RULES: readonly SpellingRule[] = [
  { id: 'sp-yeokhal', re: /역활/g, fix: '역할', reason: "'역활'은 잘못된 표기예요. '역할'로 고쳐 주세요." },
  { id: 'sp-myeochil', re: /몇일/g, fix: '며칠', reason: "'몇일'은 잘못된 표기예요. '며칠'로 써야 해요." },
  { id: 'sp-geumse', re: /금새/g, fix: '금세', reason: "'금시에'의 준말은 '금세'예요." },
  { id: 'sp-baraem', re: /바램(?=[을를이가은는의에으로\s.,]|$)/g, fix: '바람', reason: "'바라다'의 명사형은 '바람'이에요." },
  { id: 'sp-seollem', re: /설레임/g, fix: '설렘', reason: "'설레다'의 명사형은 '설렘'이에요." },
  { id: 'sp-dwaeseo', re: /되서(?=[.\s,]|$)/g, fix: '돼서', reason: "'되어서'의 준말은 '돼서'예요." },
  { id: 'sp-andwae', re: /안되(?=[.\s,]|$)/g, fix: '안 돼', reason: "'안 되어'의 준말은 '안 돼'예요." },
  { id: 'sp-halge', re: /할께/g, fix: '할게', reason: "종결어미는 '-ㄹ게'로 적어요." },
  { id: 'sp-munan', re: /문안하/g, fix: '무난하', reason: "'어려움이 없다'는 뜻은 '무난하다'예요." },
  { id: 'sp-oeso', re: /어의없/g, fix: '어이없', reason: "'어이없다'가 표준어예요." },
  { id: 'sp-hal-su', re: /할수(?=\s*(있|없))/g, fix: '할 수', reason: "의존명사 '수'는 앞말과 띄어 써요('할 수')." },
  { id: 'sp-su-iss', re: /수있/g, fix: '수 있', reason: "의존명사 '수'와 '있다'는 띄어 써요('수 있')." },
  { id: 'sp-su-eops', re: /수없/g, fix: '수 없', reason: "의존명사 '수'와 '없다'는 띄어 써요('수 없')." },
  { id: 'sp-ppunman', re: /뿐만아니라/g, fix: '뿐만 아니라', reason: "'뿐만 아니라'는 띄어 써요." },
  { id: 'sp-geot-gat', re: /것같/g, fix: '것 같', reason: "의존명사 '것'과 '같다'는 띄어 써요." },
  { id: 'sp-e-ttara', re: /에따라/g, fix: '에 따라', reason: "조사 '에'와 '따라'는 띄어 써요." },
  { id: 'sp-e-daehae', re: /에대해|에대한/g, fix: '에 대해', reason: "조사 '에' 뒤의 '대해/대한'은 띄어 써요." },
  { id: 'sp-eul-tonghae', re: /을통해|를통해/g, fix: '을 통해', reason: "조사 뒤의 '통해'는 띄어 써요." },
  { id: 'sp-eul-batang', re: /을바탕으로|를바탕으로/g, fix: '을 바탕으로', reason: "조사 뒤의 '바탕으로'는 띄어 써요." },
  { id: 'sp-jeokgeuk', re: /적극적으루/g, fix: '적극적으로', reason: "구어체 표기예요. '적극적으로'로 써 주세요." },
  { id: 'sp-isseum', re: /있으므로써/g, fix: '있음으로써', reason: "수단·방법을 나타낼 때는 '-(으)ㅁ으로써'를 써요." },
  { id: 'sp-hameuro', re: /하므로써/g, fix: '함으로써', reason: "수단·방법을 나타낼 때는 '함으로써'를 써요." },
  { id: 'sp-han-geot', re: /한것(?=[을를이가은는의에으로\s.,]|$)/g, fix: '한 것', reason: "관형어와 의존명사 '것'은 띄어 써요." },
  { id: 'sp-neun-geot', re: /는것(?=[을를이가은는의에으로\s.,]|$)/g, fix: '는 것', reason: "관형어와 의존명사 '것'은 띄어 써요." },
  { id: 'sp-jung-e', re: /하는중/g, fix: '하는 중', reason: "의존명사 '중'은 앞말과 띄어 써요." },
  { id: 'sp-dugok', re: /두각을\s*나타/g, fix: '두각을 드러', reason: "호응상 '두각을 나타내다'보다 '두각을 드러내다' 또는 구체적 활동 서술이 자연스러워요." },
  { id: 'sp-jeongjeong', re: /안정됀|완료됀|개선됀/g, fix: '된', reason: "'된'이 맞는 표기예요('됀'은 잘못된 표기)." },
  { id: 'sp-hal-ttae', re: /할때(?=[.\s,은는이가도]|$)/g, fix: '할 때', reason: "의존명사 '때'는 앞말과 띄어 써요." },
  { id: 'sp-haneun-de', re: /하는데있어/g, fix: '하는 데 있어', reason: "의존명사 '데'는 앞뒤로 띄어 써요." },
  { id: 'sp-jeongdo', re: /일정한수준/g, fix: '일정한 수준', reason: "'일정한 수준'은 띄어 써요." },
]

/** 유의어 → 대표 대체어 1순위 (원클릭 치환용) */
export const SUBSTITUTE_QUICK_FIXES: readonly { re: RegExp; to: string; note: string }[] = [
  { re: /구글\s*클래스룸|Google\s*Classroom|EBS\s*온라인\s*클래스/gi, to: '학습 플랫폼', note: '원격 학습 플랫폼 등 일반 명칭' },
  { re: /구글\s*티비|Google\s*TV|유튜브|YouTube|티빙|TVING|왓챠|넷플릭스|웨이브|디즈니\s*(플러스|\+)/gi, to: '동영상 플랫폼', note: '동영상 공유 서비스 등 일반 명칭' },
  { re: /구글\s*문서|Google\s*Docs/gi, to: '온라인 문서 편집기', note: '일반 명칭으로 순화' },
  { re: /구글|Google|네이버(?!\s*웨일온)|NAVER|다음\s*포털|Daum/gi, to: '포털사이트', note: '일반 명칭으로 순화' },
  { re: /틱톡|TikTok/gi, to: '동영상 플랫폼', note: '엔터테인먼트 플랫폼 등 일반 명칭' },
  { re: /미리\s*캔버스|miricanvas|망고\s*보드|캔바|Canva/gi, to: '디자인 제작 플랫폼', note: '일반 명칭으로 순화' },
  { re: /프리미어\s*프로|Premiere\s*Pro|파워\s*디렉터|키네\s*마스터|파이널\s*컷|Vllo/gi, to: '영상 편집 프로그램', note: '일반 명칭으로 순화' },
  { re: /포토샵|페인트샵|김프/gi, to: '사진 편집 프로그램', note: '일반 명칭으로 순화' },
  { re: /카카오톡|카톡|KakaoTalk/gi, to: '메신저 서비스', note: '일반 명칭으로 순화' },
  { re: /인스타그램|Instagram|트위터|Twitter|페이스북|Facebook/gi, to: '소셜네트워크서비스', note: '일반 명칭으로 순화' },
  { re: /패들렛|Padlet|띵커벨|ThinkerBell/gi, to: '온라인 협업 도구', note: '일반 명칭으로 순화' },
  { re: /줌(?=\s*(으로|을|회의|수업))|Zoom|웨일\s*온/gi, to: '화상 회의', note: '일반 명칭으로 순화' },
  { re: /MBTI/gi, to: '성격유형 검사', note: '일반 명칭으로 순화' },
  { re: /\bVR\b|브이알/g, to: '가상현실', note: '한글 일반 명칭' },
  { re: /\bAR\b|에이알/g, to: '증강현실', note: '한글 일반 명칭' },
  { re: /아이패드|iPad|갤럭시\s*탭|Galaxy\s*Tab/gi, to: '태블릿피시', note: '일반 명칭으로 순화' },
  { re: /크롬\s*북|chrome\s*book/gi, to: '휴대용 컴퓨터', note: '일반 명칭으로 순화' },
  { re: /\bhwp\b|한글\s*프로그램|MS\s*워드|워드\s*프로그램/gi, to: '문서작성 프로그램', note: '일반 명칭으로 순화' },
  { re: /엑셀|한셀/g, to: '스프레드시트', note: '일반 명칭으로 순화' },
  { re: /챗\s*GPT|ChatGPT|뤼튼|빙챗|하이퍼클로바\s*X|클로드|Claude|제미나이|Gemini/gi, to: '생성형 인공지능', note: '대화형 인공지능 등 일반 명칭' },
  { re: /파이썬|Python/gi, to: '프로그래밍 언어', note: '일반 명칭으로 순화' },
  { re: /\bTED\b|테드\s*강연/g, to: '온라인 강연회', note: '일반 명칭으로 순화' },
]

/** 문체 · 과장 · 단정 · 부정적 낙인 주의 규칙 */
export const STYLE_CAUTION_RULES: readonly { id: string; re: RegExp; title: string; reason: string; basis: string }[] = [
  {
    id: 'style-exaggeration',
    re: /천재적|완벽하(게|여|고)|항상\s*최고|독보적|타의\s*추종을\s*불허|반드시\s*성공|확실히\s*성장할|최고의\s*인재|누구보다\s*뛰어/g,
    title: '과장 · 단정적 미사여구 주의',
    reason: '추상적 칭찬·과장 대신 교사가 실제로 관찰한 구체적 행동과 변화로 서술하는 것이 좋아요.',
    basis: '2026 기재요령 총칙: 객관적 사실에 근거한 구체적 서술 (과장 지양)',
  },
  {
    id: 'style-future-guess',
    re: /할\s*것으로\s*(확신|기대됨|판단됨|사료됨)|장래가\s*촉망|큰\s*인물이\s*될/g,
    title: '미래 추측 · 상투적 마무리 표현',
    reason: '추측성 마무리 대신 수업 중 드러난 실제 역량·태도로 맺어 주세요.',
    basis: '2026 기재요령: 관찰된 사실 중심 서술',
  },
  {
    id: 'style-first-person',
    re: /본\s*교사는|내가\s*보기에|선생님과\s*함께|저는|제가\s*지켜/g,
    title: '1인칭 · 교사 주어 노출',
    reason: '학생을 주어로 하여 3인칭 객관적 관찰 문체로 써 주세요.',
    basis: '기재요령 28~30쪽: 객관적 3인칭 명사형 종결 서술',
  },
  {
    id: 'style-negative-label',
    re: /불성실|게으르|산만하|이기적|고집이\s*세|무기력|포기하(고|며)|소극적이어서\s*어려움/g,
    title: '부정적 낙인 표현 주의',
    reason: '단점이나 어려움은 지도 과정과 개선·노력 중심으로 발전적 서술을 권장해요.',
    basis: '2026 기재요령: 학생의 성장과 변화 과정 중심 기재',
  },
]

/** 2026 기재요령 핵심 O/X 참고 사례 (편집기 내 빠른 참고 사전) */
export interface GuidelineExample {
  id: string
  category: ReviewCategory
  topic: string
  bad: string
  good: string
  basis: string
}

export const GUIDELINE_OX_EXAMPLES: readonly GuidelineExample[] = [
  {
    id: 'ox-contest',
    category: 'prohibited',
    topic: '대회 · 수상 · 순위',
    bad: '교내 배드민턴 대회에서 우승하여 우수상을 수상함.',
    good: '수업 중 모둠별 배드민턴 리그전에서 파트너와 수비 구역을 분담하고 전략을 조율하며 경기를 운영함.',
    basis: '기재요령 23쪽 3-나 (대회·수상 용어는 수상경력 외 입력 금지)',
  },
  {
    id: 'ox-paps',
    category: 'prohibited',
    topic: '체육 PAPS 등급 기재',
    bad: 'PAPS 측정에서 왕복오래달리기 2등급, 종합 2등급을 받음.',
    good: '체력 측정 중 왕복오래달리기에서 1등급에 도달하며 페이스 조절 능력을 보였고, 유연성 향상을 위해 스트레칭 계획을 실천함.',
    basis: '2026 기재요령 체육 교과 (PAPS는 1등급에 한해 종목별로만 기재 가능)',
  },
  {
    id: 'ox-substitute',
    category: 'substitute',
    topic: '플랫폼 · 서비스 · 도구명',
    bad: '유튜브로 배구 스파이크 영상을 찾고 챗GPT와 엑셀로 운동 일지를 정리함.',
    good: '동영상 플랫폼에서 배구 스파이크 동작을 탐색하고 생성형 인공지능과 스프레드시트를 활용해 운동 일지를 정리함.',
    basis: '2026 기재 유의어 대체 표현 예시 (상호·상품명 지양)',
  },
  {
    id: 'ox-school',
    category: 'prohibited',
    topic: '고교블라인드 (학교명 · 교내 고유 행사)',
    bad: '○○여고 체육관에서 열린 ○○제 경기 심판을 맡음.',
    good: '교내 체육 활동에서 경기 규칙을 숙지하고 공정하게 심판 역할을 수행함.',
    basis: '기재요령 23쪽 4 (학교를 알 수 있는 명칭·별칭·축제명 금지)',
  },
  {
    id: 'ox-cert',
    category: 'prohibited',
    topic: '자격증 · 단증 · 사교육 · 강사명',
    bad: '태권도 3단 승단과 생활스포츠지도사 자격을 준비하며 학원 코치에게 배운 기술을 적용함.',
    good: '수업 중 익힌 기본 동작을 바탕으로 자기 주도적으로 자세를 점검하며 기술 정확도를 높임.',
    basis: '기재요령 23~24쪽 3-라·타 (자격·단증·사교육·강사명 금지)',
  },
  {
    id: 'ox-afterschool',
    category: 'prohibited',
    topic: '방과후 · 교외 활동 혼입',
    bad: '방과후 학교 스포츠 반에서 연습한 실력으로 수업에 참여함.',
    good: '정규 체육 수업 중 배운 전술을 모둠 연습에 반복 적용하며 경기 이해도를 높임.',
    basis: '기재요령 다른 항목 입력 금지 (교과 세특은 정규 수업 활동만)',
  },
  {
    id: 'ox-ending',
    category: 'style',
    topic: '명사형 종결어미 · 문체',
    bad: '배구 언더핸드 패스를 열심히 연습했다. 친구들을 잘 도와주었다.',
    good: '배구 언더핸드 패스의 타점을 교정하기 위해 반복 연습하고, 동료의 자세를 피드백하며 협력적으로 참여함.',
    basis: '기재요령 28~30쪽 (한글 입력, 명사형 종결 ~함./~임. + 마침표)',
  },
  {
    id: 'ox-ai',
    category: 'content',
    topic: 'AI 활용 · 마크다운 흔적 · 자기평가 참고',
    bad: '**배드민턴** 수업에서 - 적극 참여함. (AI 생성 글·마크다운 기호나 학생 자기평가를 그대로 복사)',
    good: '교사가 직접 관찰한 기록을 바탕으로 작성하고, AI 윤문을 참고한 경우 마크다운 기호를 지우고 교사 문장으로 수정·검증 후 확정함.',
    basis: '2026 기재요령 총칙 5-다 · 2026 점검도우미 v1.6',
  },
  {
    id: 'ox-hanja',
    category: 'format',
    topic: '한자 · 영문 외 외국 문자 · 학생 이름',
    bad: '김○○ 학생은 體育 수업에서 體力 향상을 위해 노력함.',
    good: '체육 수업에서 기초 체력 향상을 목표로 보강 운동 계획을 세워 꾸준히 실천함.',
    basis: '2026 점검도우미 v1.6 · 기재요령 28쪽 (한자·외국문자·학생 이름 입력 불가)',
  },
  {
    id: 'ox-privacy',
    category: 'prohibited',
    topic: '특수교육대상 · 민감 질병명 개인정보',
    bad: '특수교육대상학생(또는 천식·우울증 등 진단명)으로 체육 활동에 제한이 있음.',
    good: '학생의 신체 여건에 맞춘 단계별 과제를 스스로 조절하며 끝까지 참여하는 태도를 보임.',
    basis: '2026 기재요령 참고판 교과-Q02 · 통합업무길라잡이 (민감 질병·장애명 보호)',
  },
  {
    id: 'ox-club',
    category: 'prohibited',
    topic: '방과후 스포츠클럽 · 교육청 대회 · 외부기관',
    bad: '방과후 학교스포츠클럽과 교육청 주최 스포츠클럽대회에 출전하고 외부 시민단체 행사에 참여함.',
    good: '정규 체육 수업의 모둠 경기에서 수비 대형을 조율하며 동료와 협력해 경기를 운영함.',
    basis: '2026 기재요령 참고판 행특-Q07 · 창체 유의사항 (정규 외 스포츠클럽은 클럽명만, 외부기관 불가)',
  },
  {
    id: 'ox-cross-area',
    category: 'content',
    topic: '타 영역(창체·봉사) 내용 교과 세특 혼입 금지',
    bad: '학급 반장 및 학생자치회 임원으로서 봉사활동 시간을 채우며 교과 도우미를 수행함.',
    good: '수업 중 모둠 학습 진행과 교구 안전 점검을 자발적으로 맡아 원활한 실기 수업을 도움.',
    basis: '2026 기재요령 참고판 창체-진로-Q01 · 교과-Q07 (영역별 내용 중복·혼입 금지)',
  },
]

/** 2026학년도 영역별 최대 글자 수 · 나이스 바이트 기준표 (기재요령 고 p.208 · 2026 점검도우미 v1.6) */
export const BYTE_LIMITS_2026: readonly { area: string; chars: string; bytes: string; note?: string }[] = [
  { area: '과목별 세부능력 및 특기사항', chars: '과목별 500자', bytes: '1,500B', note: '1·2학년 공통과목(공통국·수·영 등)은 1·2 합산 500자' },
  { area: '자율·자치활동(1·2학년) / 자율활동(3학년)', chars: '500자', bytes: '1,500B' },
  { area: '동아리활동 특기사항', chars: '500자', bytes: '1,500B', note: '정규 외 학교스포츠클럽은 클럽명만 입력' },
  { area: '진로활동 특기사항', chars: '500자', bytes: '1,500B', note: '2026 변경 (700자 → 500자)' },
  { area: '행동특성 및 종합의견', chars: '300자', bytes: '900B', note: '2026 변경 (500자 → 300자)' },
  { area: '봉사활동 실적 활동내용', chars: '실적별 50자', bytes: '150B' },
]

/** 학년말 학생부 대조 · 마감 · 정정 핵심 체크리스트 (나이스 통합업무길라잡이 v1.0.1 · 2026 점검도우미 v1.6) */
export const CLOSING_CHECKLIST_2026: readonly { title: string; desc: string }[] = [
  { title: '입력 전 1·2단계 점검', desc: '금지어·한자·AI 마크다운·학생 이름 뒤바뀜·맞춤법·1,500바이트 초과 여부를 먼저 확인합니다.' },
  { title: '학생부Ⅱ 출력물 ↔ 보조부 3회 이상 대조', desc: '나이스 논리 검증과 기재 내용 대조는 별개입니다. 학교 계획에 따라 3회 이상 대조·확인합니다.' },
  { title: '관찰 내용 없는 학생 처리', desc: '실제 관찰 내용이 없으면 임의로 지어내지 말고 학업성적관리위원회 심의로 ‘특이사항 없음.’을 입력합니다(고 p.117).' },
  { title: '이전 학년도 정정 원칙', desc: '마감 후 정정은 객관적 증빙·학관위 심의·4단 결재(대결·전결 불가)가 필요하며 단순 표현 개선은 정정할 수 없습니다.' },
]

/** 2단계 AI 정밀 점검 시 시스템 프롬프트에 주입할 공식 지침 요약 */
export const AI_GUIDELINE_CONTEXT = `2026학년도 학교생활기록부 기재요령(고등학교, 교육부훈령 제555호), 2026 점검도우미 v1.6 및 체육 교과 점검 기준:
1. [prohibited] 절대 기재 금지:
   - 공인어학시험·한자시험, 교내외 대회 참여·성적·수상('대회'·'수상' 용어 포함), 교외상·표창, 학년·학급 단체수상(응원상 등)·임명장·인증서
   - 인증시험·자격증·단증·품증, 모의고사·학력평가·수능 성적
   - 논문 투고·학회·소논문(허용 탐구과목 외), K-MOOC·KOCW, 도서 출간, 특허·지식재산권
   - 어학연수·해외 활동, 외부기관(시민단체 포함)·대학 주관 체험활동, 부모·친인척 사회·경제적 지위 암시, 장학금, 방과후 활동
   - 특정 대학명·기관명·단체명·상호명·강사명·사교육(학원·과외), 학교명·축제명(고교블라인드)
   - 학생 본인 이름 또는 다른 학생 이름(내용 뒤바뀜), 특수교육대상자 여부·민감 질병명(개인정보 보호)
   - 체육 특화: PAPS 2~5등급 및 종합등급 정량 서술 금지(1등급만 체육 교과에서 종목별로 가능), 방과후 스포츠클럽·교육청 주최 스포츠클럽대회 기재 금지
2. [substitute] 기재 유의어: 유튜브→동영상 플랫폼, 챗GPT→생성형 인공지능, 엑셀→스프레드시트, 인스타그램→소셜네트워크서비스, 캔바→디자인 제작 플랫폼, 줌→화상 회의, MBTI→성격유형 검사 등 한글 일반 명칭 권장(참고용).
3. [spelling] 맞춤법·띄어쓰기·조사 호응·오타 점검.
4. [style] 3인칭 객관적 관찰 문체, 명사형 종결어미('~함.', '~임.', '~보임.', '~이끎.') + 마침표. 과장·미사여구·추측성 마무리·부정적 낙인·1인칭 표현 지양.
5. [format] 한글 입력 원칙(한자·일본어 등 외국 문자 입력 불가, PAPS·SNS·TV·AI 등 일반화 영문만 허용), 기호 최소화, 괄호·따옴표 짝, 불필요한 줄바꿈·두 칸 띄어쓰기·생성형 AI 마크다운 기호(**, ##, 불릿 등) 금지.
6. [length] 나이스 과목별 세특 500자(1,500바이트) 이내(한글 3B, 영문·숫자·공백 1B; 공통과목은 1·2 합산 500자).
7. [duplicate] 한 글 내 같은 어미·부사·표현 반복 및 학생 간 복사·붙여넣기 유사 기재 지양.
8. [content] 활동 사실→구체적 과정(기능·전략·태도)→변화·성장이 자연스럽게 이어지는지 확인. 타 영역(창체 임원·자율동아리·봉사시간 받는 도우미) 내용의 교과 세특 혼입 지양.`
