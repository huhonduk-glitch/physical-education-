/**
 * 세특 8개 영역 정밀 점검 엔진 (1단계 오프라인 즉시 분석 + 2단계 AI 구조화 JSON 파싱 + 반 전체 집계).
 * 순수 함수. 원문을 자동으로 바꾸지 않으며, 교사가 카드별 [바꾸기] 또는 [확인함]으로 직접 판단한다.
 */
import {
  REVIEW_CATEGORY_ORDER,
  SPELLING_RULES,
  STYLE_CAUTION_RULES,
  SUBSTITUTE_QUICK_FIXES,
  TYPO_PAIRS,
  type ReviewCategory,
} from '../data/seteukGuidelines'
import { checkSeteuk, countText, maskBooks, sentenceAt, SETEUK_MAX_BYTES, SUBSTITUTES, type CheckHit } from './seteukCheck'
import type { SimilarMatch } from './seteukSimilarity'

export type ReviewSeverity = 'error' | 'warn' | 'info'

export interface ReviewIssue {
  id: string
  source: 'local' | 'ai'
  category: ReviewCategory
  severity: ReviewSeverity
  title: string
  /** 원문에서 문제된 문구 (있으면 원클릭 교체 기준이 됨) */
  quote?: string
  /** 이유 및 고칠 방향 */
  reason: string
  /** 교사가 클릭해 원문의 quote를 바꿀 수 있는 제안 문구 */
  suggestion?: string
  /** 공식 기재요령 근거 조항 · 쪽수 */
  basis: string
}

export interface LocalReviewOptions {
  schoolName?: string
  subject?: string
  minBytes?: number
  maxBytes?: number
  similarMatches?: readonly SimilarMatch[]
  /** 현재 작성 중인 학생 이름 (본인 이름 노출 점검용) */
  studentName?: string
  /** 이 반 전체 학생 이름 목록 (다른 학생 이름 포함·내용 뒤바뀜 점검용) */
  classNames?: readonly string[]
}

const HIT_CATEGORY: Record<string, ReviewCategory> = {
  length: 'length',
  'lang-test': 'prohibited',
  contest: 'prohibited',
  rank: 'prohibited',
  'outside-award': 'prohibited',
  cert: 'prohibited',
  mock: 'prohibited',
  'mock-use': 'prohibited',
  thesis: 'prohibited',
  paper: 'prohibited',
  mooc: 'prohibited',
  book: 'prohibited',
  ip: 'prohibited',
  abroad: 'prohibited',
  parents: 'prohibited',
  'parents-job': 'prohibited',
  scholar: 'prohibited',
  afterschool: 'prohibited',
  univ: 'prohibited',
  paps: 'prohibited',
  school: 'prohibited',
  org: 'prohibited',
  'org-maybe': 'prohibited',
  substitute: 'substitute',
  english: 'format',
  ending: 'style',
  symbol: 'format',
  space: 'format',
  typo: 'format',
  repeat: 'duplicate',
}

function mapCheckHit(h: CheckHit): ReviewIssue {
  const category = HIT_CATEGORY[h.id] ?? 'prohibited'
  return {
    id: `local:${h.id}`,
    source: 'local',
    category,
    severity: h.level,
    title: h.title,
    quote: h.words.length === 1 && !h.words[0].includes('→') ? h.words[0] : undefined,
    reason: h.words.length > 0 ? `발견된 표현: ${h.words.map((w) => `'${w}'`).join(', ')}` : h.title,
    basis: h.basis,
  }
}

/** 한자 및 영문 외 외국 문자 검사 (2026 점검도우미 v1.6) */
function checkForeignChars(text: string): ReviewIssue[] {
  const out: ReviewIssue[] = []
  const hanja = [...new Set(text.match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/g) ?? [])]
  if (hanja.length > 0) {
    out.push({
      id: 'local:hanja',
      source: 'local',
      category: 'format',
      severity: 'error',
      title: '한자는 입력할 수 없어요 (한글로 표기)',
      quote: hanja[0],
      reason: `발견된 한자: ${hanja.slice(0, 5).map((w) => `'${w}'`).join(', ')} — 한글로 바꾸어 입력해 주세요.`,
      basis: '2026 기재요령 28쪽 · 2026 점검도우미 v1.6 (한자 입력 불가)',
    })
  }
  // 일본어(히라가나·가타카나), 키릴, 아랍, 그리스 등 영문 외 외국 문자
  const otherForeign = [...new Set(text.match(/[\u3040-\u30ff\u0400-\u04ff\u0600-\u06ff\u0370-\u03ff]+/g) ?? [])]
  if (otherForeign.length > 0) {
    out.push({
      id: 'local:foreign-script',
      source: 'local',
      category: 'format',
      severity: 'error',
      title: '영문 외 외국 문자는 입력할 수 없어요',
      quote: otherForeign[0],
      reason: `발견된 문자: ${otherForeign.slice(0, 5).map((w) => `'${w}'`).join(', ')} — 한글로 옮겨 써 주세요.`,
      basis: '2026 기재요령 28쪽 · 2026 점검도우미 v1.6',
    })
  }
  return out
}

/** 생성형 AI 마크다운 흔적 검사 (2026 점검도우미 v1.6) */
function checkAiMarkdown(text: string): ReviewIssue | null {
  const found: string[] = []
  if (/\*\*[^*\n]{1,40}\*\*/.test(text)) found.push('**굵게**')
  if (/^\s*#{1,4}\s+/m.test(text)) found.push('## 제목 기호')
  if (/^\s*[-*•▪▫]\s+/m.test(text)) found.push('불릿 목록(- / •)')
  if (/^\s*---+\s*$/m.test(text)) found.push('--- 구분선')
  if (/`[^`\n]+`/.test(text)) found.push('`코드 기호`')
  if (!found.length) return null
  return {
    id: 'local:ai-markdown',
    source: 'local',
    category: 'format',
    severity: 'error',
    title: '생성형 AI 마크다운 기호 흔적이 있어요',
    reason: `발견: ${found.join(', ')} — 마크다운 기호를 지우고 교사 문장으로 직접 다듬어 주세요.`,
    basis: '2026 기재요령 총칙 5-다 · 2026 점검도우미 v1.6',
  }
}

/** 학생 본인 이름 노출 및 다른 학생 이름 포함(내용 뒤바뀜) 점검 (2026 점검도우미 v1.6 · 자유-Q08) */
function checkStudentNames(text: string, studentName?: string, classNames?: readonly string[]): ReviewIssue[] {
  const out: ReviewIssue[] = []
  const cleanName = (n: string) => n.replace(/[0-9\s]+$/g, '').trim()
  const self = studentName ? cleanName(studentName) : ''
  // 이름 앞뒤에 한글이 붙어 다른 낱말의 일부가 된 것은 뺀다(뒤에 조사 · '학생'은 허용).
  // 두 글자이거나 조사처럼 끝나 보통 낱말과 같을 수 있는 이름(이상 · 안정은 · 정보라)은 '학생 · 에게'가 붙을 때만 확실한 것으로 본다
  const nameLevel = (hay: string, name: string): ReviewSeverity | null => {
    if (name.length < 2) return null
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (new RegExp(`(?<![가-힣])${esc}(?: ?학생| ?[양군](?![가-힣])|이?에게|이[가는를와의](?![가-힣]))`).test(hay)) return 'error'
    if (!new RegExp(`(?<![가-힣])${esc}(?=$|[^가-힣]|[은는이가을를의와과도께])`).test(hay)) return null
    if (name.length === 2) return null
    // '안정은은'처럼 조사가 하나 더 붙으면 이름이 맞다
    if (new RegExp(`(?<![가-힣])${esc}[은는이가을를의와과도께]`).test(hay)) return 'error'
    return /[은는이가을를의도과와로라]$/.test(name) ? 'warn' : 'error'
  }

  const selfLevel = self ? nameLevel(text, self) : null
  if (selfLevel) {
    out.push({
      id: 'local:self-name',
      source: 'local',
      category: 'prohibited',
      severity: selfLevel,
      title: `학생 본인 이름('${self}')이 글에 들어 있어요`,
      quote: self,
      reason: '세특에는 학생 이름을 적지 않고 3인칭 관찰 문체로 서술해 주세요.',
      basis: '2026 기재요령 참고판 자유-Q08 (학생 이름 미기재)',
    })
  }

  if (classNames && classNames.length > 0) {
    const others = [...new Set(classNames.map(cleanName).filter((n) => n.length >= 2 && n !== self && nameLevel(text, n)))]
    if (others.length > 0) {
      out.push({
        id: 'local:other-student-name',
        source: 'local',
        category: 'prohibited',
        severity: others.some((n) => nameLevel(text, n) === 'error') ? 'error' : 'warn',
        title: `다른 학생 이름(${others.map((w) => `'${w}'`).join(', ')})이 들어 있어요 — 내용 뒤바뀜 확인`,
        quote: others[0],
        reason: '복사·붙여넣기 과정에서 다른 학생 기록이 섞이지 않았는지 반드시 확인해 주세요.',
        basis: '2026 점검도우미 v1.6 (학생 내용 뒤바뀜 방지) · 통합업무길라잡이',
      })
    }
  }
  return out
}

/** 강사 이름: 흔한 성으로 시작하는 세 글자. '원어민 · 전문가 · 공학과'처럼 이름이 아닌 말은 뺀다 */
const LECTURER = '(?!원어민|전문가|외국인|선배님|현직|전공|유명|지도|명예|전임|여성|신경)[김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길][가-힣](?![학과부계의적])[가-힣]'
const LECTURER_JOB = '(?:교수|강사|박사|작가|연구원|변호사|기자|감독|대표|멘토)'

/** 공식 3종 문서 추가 특화 규칙 (특수교육/질병 보호 · 방과후 스포츠클럽/교육청 대회 · 외부기관/단체수상 · 타 영역 혼입) */
const EXTRA_OFFICIAL_RULES: readonly {
  id: string
  category: ReviewCategory
  severity: ReviewSeverity
  re: RegExp
  title: string
  reason: string
  basis: string
  /** 같은 문장에 이 말이 있으면 배운 내용으로 보고 넘어간다 */
  skip?: RegExp
}[] = [
  {
    id: 'official-privacy-health',
    category: 'prohibited',
    severity: 'warn',
    re: /특수교육\s*대상|장애\s*학생|특수학급|도움반|우울증|공황\s*장애|ADHD|조현병|자폐|지적\s*장애|뇌전증|소아암|당뇨병|정신과/gi,
    title: '특수교육대상 · 민감 질병명 노출 주의',
    reason: '학생의 장애 여부나 민감한 질병·진단명은 개인정보 보호를 위해 직접 기재하지 않는 것을 권장해요.',
    basis: '2026 기재요령 참고판 교과-Q02 · 통합업무길라잡이 (질병명·개인정보 보호)',
  },
  {
    id: 'official-sports-club-extra',
    category: 'prohibited',
    severity: 'error',
    re: /방과\s*후\s*스포츠\s*클럽|교육청\s*주최[^.]{0,15}스포츠\s*클럽|전국\s*학교\s*스포츠\s*클럽\s*대회|학교\s*스포츠\s*클럽\s*대회/g,
    title: '방과후 스포츠클럽 · 교육청 스포츠클럽대회 기재 불가',
    reason: '정규교육과정 외 학교스포츠클럽은 동아리란에 클럽명만 입력하며, 교과 세특이나 행특에 대회·방과후 활동 내용을 입력할 수 없어요.',
    basis: '2026 기재요령 참고판 행특-Q07 · 고 p.78~86',
  },
  {
    id: 'official-external-group-award',
    category: 'prohibited',
    severity: 'warn',
    re: /시민\s*단체|외부\s*기관\s*(주최|주관)|대학\s*(주관|체험\s*활동|캠프)|응원상|당선증|임명장|인증서|수료증/g,
    title: '외부기관 주관 활동 · 단체수상 · 인증서 주의',
    reason: '외부기관·시민단체·대학 주관 체험활동이나 학급 단체수상(응원상)·당선증·임명장·인증서는 기재할 수 없어요.',
    basis: '2026 기재요령 참고판 창체 유의사항(고 p.80) · N-29(고 p.64)',
  },
  {
    id: 'official-cross-area',
    category: 'content',
    severity: 'warn',
    re: /자율\s*동아리|학생\s*자치회|학생회\s*(회장|부회장|임원)|(?:학급|전교|학년)\s*(?:자치회\s*)?(부회장|회장|반장|부반장|임원)|봉사\s*활동\s*시간|봉사\s*시간을?\s*받/g,
    title: '타 영역(창체 · 봉사) 내용의 교과 세특 혼입 확인',
    reason: '학생자치회·학급 임원·자율동아리·봉사시간 인정 도우미 활동은 해당 창체 영역에만 입력하며, 교과 세특에 중복·대체 입력하지 않아요.',
    basis: '2026 기재요령 참고판 창체-진로-Q01(p.28) · 교과-Q07',
  },
  // 다른 점검 도구와 견주어 찾은 빈틈 (2026-12-28). 쪽수는 2026 고등학교 기재요령 인쇄 쪽수, 규칙은 직접 씀. 확실한 두 가지만 error(확정을 막음)
  {
    id: 'official-personal-info',
    category: 'prohibited',
    severity: 'error',
    re: /(?<![\d-])(?:01[016789][- .]?\d{3,4}[- .]?\d{4}|0(?:2|[3-6]\d)-\d{3,4}-\d{4}|\d{6}-[1-8]\d{6})(?![\d-])|[\w.+-]+@[\w-]+\.[A-Za-z.]{2,}/g,
    title: '전화번호 · 주민등록번호 · 전자우편 주소',
    reason: '개인정보는 지워 주세요.',
    basis: '개인정보 보호 (점검 기준)',
  },
  {
    id: 'official-field-trip',
    category: 'prohibited',
    severity: 'error',
    re: /교외\s?체험\s?학습/g,
    title: '교외체험학습 기재 불가',
    reason: '교외체험학습 내용은 어느 항목에도 입력하지 않아요.',
    basis: '기재요령 50쪽',
  },
  {
    id: 'official-politics',
    category: 'prohibited',
    severity: 'warn',
    re: /정당(?:에|의)?\s?(?:가입|활동)|당원(?=으로|이 )|(?:선거|정치)\s?운동(?=에\s?(?:참여|나섬|함께))|정치\s?(?:활동|집회)/g,
    skip: /조사|탐구|분석|비교|역사|발표|학생회|자치회|학급|전교|모의/,
    title: '정치 활동은 출결 특기사항에만',
    reason: '학생의 정치 활동 참여는 세특에 쓸 수 없어요.',
    basis: '기재요령 54쪽',
  },
  {
    id: 'official-youth-group',
    category: 'prohibited',
    severity: 'warn',
    re: /청소년\s?단체\s?활동|(?:한국)?(?:보이|걸)?스카우트(?:연맹)?(?!\s?(?:제의|제안|담당|팀))|청소년\s?적십자|한국청소년연맹|한국해양소년단|한국과학우주청소년단|한국119청소년단|흥사단|파라미타|YMCA|YWCA/g,
    skip: /조사|탐구|분석|역사|독립운동|일제|유래|처음|만든|만들|고안|창안/,
    title: '청소년단체 이름 · 활동 기재 불가 (고등학교)',
    reason: '고등학교는 청소년단체 이름과 활동을 모두 입력하지 않아요.',
    basis: '기재요령 78쪽 · 186~188쪽 청소년단체 현황',
  },
  {
    id: 'official-gifted',
    category: 'prohibited',
    severity: 'warn',
    re: /영재교육원|영재학급|발명교육\s?(?:센터|원)/g,
    skip: /제도|정책|역사/,
    title: "영재 · 발명교육은 '영재·발명교육 기록사항'에만",
    reason: '일반 세특 문장에는 쓰지 않아요.',
    basis: '기재요령 118쪽',
  },
  {
    id: 'official-online-makeup',
    category: 'prohibited',
    severity: 'warn',
    re: /온라인\s?보충\s?(?:과정|학습|수업)/g,
    title: '온라인 보충과정 확인',
    reason: '전입 · 귀국 등으로 인정된 경우가 아니면 쓸 수 없어요.',
    basis: '기재요령 148쪽',
  },
  {
    id: 'official-donation',
    category: 'prohibited',
    severity: 'warn',
    re: /(?:성금|기부금|물품|현금|용돈|헌\s?옷|생필품)[을를]?\s?(?:모아\s?)?(?:기부|기탁|후원)(?!\s?(?:문화|제도|단체))/g,
    title: '단순 기부는 기재 불가',
    reason: '물품이나 돈을 단순히 기부한 것은 어느 항목에도 쓰지 않아요.',
    basis: '기재요령 87쪽',
  },
  {
    id: 'official-violence-record',
    category: 'prohibited',
    severity: 'warn',
    re: /(?:학교폭력|학폭)(?:의|으로)?\s?(?:가해|피해|조치|처분|신고|심의|사안)/g,
    skip: /조사|탐구|연구|분석|주제|발표|토론|토의|비교|사례|역사|제도|역할|소설|영화|작품|뉴스|정책|예방|방법|캠페인/,
    title: '학교폭력에 관한 개인 기록 주의',
    reason: '학생 개인의 사건이나 조치 내용이면 지워 주세요. 예방 교육은 괜찮아요.',
    basis: '민감한 개인 기록 (점검 기준)',
  },
  {
    id: 'official-lecturer',
    category: 'prohibited',
    severity: 'warn',
    re: new RegExp(`(?<![가-힣])${LECTURER} ?${LECTURER_JOB}(?=[^.]{0,14}(?:강연|특강|강의|강좌|초청|멘토링))|(?<![가-힣])${LECTURER_JOB} ${LECTURER}(?=(?:님)?(?:의|이|가|을|를|와|과)?[^.가-힣][^.]{0,12}(?:강연|특강|강의|강좌|초청|멘토링))`, 'g'),
    title: '강의한 사람의 이름',
    reason: '학생이 들은 강의의 강사 이름은 쓸 수 없어요.',
    basis: '기재요령 19쪽 3-타 · 각주 2)',
  },
  {
    id: 'official-company',
    category: 'prohibited',
    severity: 'warn',
    re: /(?<![가-힣A-Za-z])(?:삼성(?:그룹|생명|화재|물산|중공업|디스플레이|바이오로직스)|현대차|기아차|현대중공업|SK하이닉스|하이닉스|LG화학|포스코|셀트리온|유한양행|이마트|홈플러스|코스트코|다이소|올리브영|무신사|이케아|유니클로|맥도날드|버거킹|롯데리아|롯데월드|에버랜드|카카오(?:뱅크|페이|맵)|토스뱅크|에어비앤비|퀄컴|인텔|소니|닌텐도|플레이스테이션|로블록스|마인크래프트|넥슨|화이자|모더나|아스트라제네카|샤오미|화웨이|스페이스X|펩시|네슬레|오뚜기|데카트론|리복|프로스펙스|험멜|(?:조선|중앙|동아|한국|매일|문화|세계|국민|경향|서울)(?:일보|신문)|한겨레|오마이뉴스|연합뉴스|JTBC|YTN|뉴욕 ?타임[스즈])(?=(?:사|그룹|의|은|는|이|가|을|를|와|과|에|에서|로|으로|도|만)?(?![가-힣]))/g,
    skip: /일제|식민|독립운동|창간/,
    title: '회사 · 언론사 이름으로 보여요',
    reason: "'가구 회사', '신문 기사'처럼 일반 명칭으로 바꿔 주세요.",
    basis: '기재요령 19쪽 3-타',
  },
  {
    id: 'style-mbti',
    category: 'style',
    severity: 'warn',
    re: /(?<![A-Za-z])[EI][NS][TF][JP](?:-[AT])?(?![A-Za-z])/g,
    title: '성격유형 검사 결과로 단정',
    reason: '유형 이름 대신 수업에서 직접 본 행동으로 써 주세요.',
    basis: '관찰한 사실 중심 서술 (점검 기준)',
  },
  {
    id: 'format-double-mark',
    category: 'format',
    severity: 'warn',
    re: /[!?]{2,}/g,
    title: '문장부호가 두 번 찍혔어요',
    reason: '하나만 남겨 주세요.',
    basis: '나이스 입력 형식 (자주 틀리는 오류)',
  },
  {
    id: 'format-long-sentence',
    category: 'style',
    severity: 'info',
    re: /[^.]{201,}\./g,
    title: '한 문장이 200자를 넘어요',
    reason: '두 문장으로 나누면 읽기 쉬워요.',
    basis: '문체 다듬기',
  },
]

/** 괄호 · 따옴표 짝 불일치 검사 */
function checkBrackets(text: string): string[] {
  const pairs: [string, string, string][] = [
    ['(', ')', '소괄호 ( )'],
    ['[', ']', '대괄호 [ ]'],
    ['「', '」', '낫표 「 」'],
    ['“', '”', '큰따옴표 “ ”'],
    ['‘', '’', '작은따옴표 ‘ ’'],
  ]
  const bad: string[] = []
  for (const [open, close, label] of pairs) {
    const o = text.split(open).length - 1
    const c = text.split(close).length - 1
    if (o !== c) bad.push(`${label} 짝 안 맞음`)
  }
  const straightSingle = (text.match(/'/g) ?? []).length
  if (straightSingle % 2 === 1) bad.push("작은따옴표 ' 짝 안 맞음")
  const straightDouble = (text.match(/"/g) ?? []).length
  if (straightDouble % 2 === 1) bad.push('큰따옴표 " 짝 안 맞음')
  return bad
}

const bat = (c = '') => {
  const k = c.charCodeAt(0) - 0xac00
  return k >= 0 && k <= 11171 ? k % 28 : -1
}

/** 바꾼 말의 받침에 맞게 뒤 조사를 고친다: 유튜브를 → 동영상 플랫폼을 (생기부 입력 전 점검 앱의 fixJosa) */
export function fixJosa(word: string, after: string): string {
  const b = bat(word.at(-1))
  if (b < 0) return after
  for (const [withB, noB] of [['이라는', '라는'], ['이라', '라'], ['이나', '나'], ['으로', '로'], ['을', '를'], ['은', '는'], ['과', '와'], ['이', '가']]) {
    for (const j of [withB, noB]) {
      if (!new RegExp(`^${j}(?=$|[^가-힣]|(?:부터|써|서|는|도|만|의|고)(?![가-힣]))`).test(after)) continue
      const useB = withB === '으로' ? b > 0 && b !== 8 : b > 0
      return (useB ? withB : noB) + after.slice(j.length)
    }
  }
  return after
}

/** '-하다'가 붙어 한 낱말이 되는 말: '분석 하며'처럼 띄어 쓴 것을 찾는다 */
const HADA = /(?<![가-힣])((?:참여|분석|발표|수행|설명|이해|활용|연습|기록|비교|실천|탐구|조사|정리|제안|협력|배려|노력|관찰|측정|계획|적용|개선|유지|향상|도전|경쟁|소통|공유|구성|표현|파악|평가|점검|수정|보완|응원|격려|지도|준비|시도|집중|조절|운영|기여|발휘|인식|선택|판단|수비|공격|패스|준수|존중|완주|완성)) ((?:하(?:며|고|여|는|면서|게|지|도록|기|였[가-힣]{1,2})|함))(?![가-힣])/g

/** 받침 없는 말 + '을'처럼 보이지만 바른 말: 가을 · 마을 · 노을 · 이을 · 지을 … */
const OK_EUL = /(?:가을|마을|노을|고을|이을|지을|나을|부을|그을|저을|개을|새을)$/

/**
 * 오탈자 표 + 낱말 표 없이도 틀림없이 가릴 수 있는 조사 오류.
 * shortcut: '효과과 · 친구이'처럼 바른 낱말과 겉모양이 같은 것은 보지 않는다, 체육 낱말 빈도표가 생기면 넓힌다
 */
function checkTyposAndJosa(text: string): ReviewIssue[] {
  const out = new Map<string, ReviewIssue>()
  const add = (kind: string, quote: string, suggestion: string, title: string, reason: string, category: ReviewCategory = 'spelling') => {
    if (!out.has(quote)) out.set(quote, { id: `local:${kind}:${quote}`, source: 'local', category, severity: 'warn', title: `${title} '${quote}' → '${suggestion}'`, quote, suggestion, reason, basis: '한글 맞춤법 · 생기부 자주 틀리는 표기' })
  }
  for (const [bad, good] of TYPO_PAIRS) if (text.includes(bad)) add('typo', bad, good, '오탈자', '자주 나오는 오탈자예요.')
  for (const [w] of text.matchAll(/[가-힣]{3,}/g)) {
    const stem = w.slice(0, -1)
    const k = bat(stem.at(-1))
    if (/(?:을를|를을|를를|은는|는은|는는|은를|와과|됨됨)$/.test(w)) add('josa', w, stem, '겹친 조사', '조사가 겹쳤어요.')
    else if (w.endsWith('를') && k > 0) add('josa', w, `${stem}을`, '조사', '앞말에 받침이 있어요.')
    else if (w.endsWith('와') && k > 0) add('josa', w, `${stem}과`, '조사', '앞말에 받침이 있어요.')
    else if (w.endsWith('을') && k === 0 && !OK_EUL.test(w)) add('josa', w, `${stem}를`, '조사', '앞말에 받침이 없어요.')
    else if (w.length > 3 && w.endsWith('으로') && [0, 8].includes(bat(w.at(-3))) && !w.endsWith('스으로')) add('josa', w, `${w.slice(0, -2)}로`, '조사', "받침이 없거나 'ㄹ'이면 '로'를 써요.")
  }
  // 율·률: 모음이나 ㄴ 받침 뒤는 '율', 그 밖은 '률' (한글 맞춤법 제11항). 두 글자는 이름일 수 있어 흔한 말만
  for (const [, stem, tail] of text.matchAll(/(?<![가-힣])([가-힣]+)([율률])(?=(?:은|는|이|가|을|를|과|와|로|의|에|도|적|만|까지|보다|이며|임)?(?![가-힣]))/g)) {
    const k = bat(stem.at(-1))
    const right = k <= 0 || k === 4 ? '율' : '률'
    if (tail !== right && (right === '율' || stem.length > 1 || /[확능법곡격]/.test(stem))) add('ratio', stem + tail, stem + right, '맞춤법', "모음이나 'ㄴ' 받침 뒤는 '율', 그 밖은 '률'로 써요.")
  }
  for (const [q, , end] of text.matchAll(/((?:모습|역량|능력|리더십|책임감|강점|장점|관심|태도|생각|의견|재능|열정|특징|개성|마음)[을를] ?(?:잘 )?)들어([내냄낸냈])/g)) add('typo', q, q.replace('들어' + end, '드러' + end), '맞춤법', "'보이게 하다'라는 뜻은 '드러내다'예요.")
  for (const [q] of text.matchAll(/(?<![가-힣])격(?:는|었|으며|으면|어)[가-힣]*/g)) add('typo', q, q.replace('격', '겪'), '맞춤법', "'겪다'가 맞는 말이에요.")
  for (const [q] of text.matchAll(/(?<![가-힣])구지(?= [가-힣])/g)) add('typo', q, '굳이', '맞춤법', "'애써'라는 뜻이면 '굳이'가 맞아요.")
  // 의존 명사 띄어쓰기 · 띄어 쓴 '하다'
  for (const re of [/([가-힣]*(?:할|될|볼|풀|갈|올|쓸|만들|이룰|알))(때|수(?= ?[있없]))(?!문|로)/g, /([가-힣]*(?:[한된]|하는|되는|있는|없는|않는))(것(?:을|이|은|과|에|으로|도|임)?)(?![가-힣])/g, /((?:[가-힣]+[하되]|알)게)([된됨])(?![가-힣])/g])
    for (const [q, x, y] of text.matchAll(re)) add('space', q, x + ' ' + y, '띄어쓰기', '띄어 써야 해요.')
  for (const [q, noun, tail] of text.matchAll(HADA)) add('space', q, noun + tail, '띄어쓰기', '한 낱말이라 붙여 써요.')
  for (const [q] of text.matchAll(/[가-힣]{2,} (?:을|를|는|에서|에게|으로|에|의)(?= )/g)) add('josa-gap', q, q.replace(' ', ''), '떨어진 조사', '조사는 앞말에 붙여 써요.')
  for (const [q] of text.matchAll(/[가-힣]?[함임됨음감옴춤줌봄]\.[가-힣]/g)) add('glued', q, q.replace('.', '. '), '마침표 뒤 띄어쓰기', '마침표 뒤를 한 칸 띄워 주세요.', 'format')
  return [...out.values()]
}

/** 한 글 안에서 같은 종결어미 또는 상투 부사 과다 반복 검사 */
function checkOverusedEndings(text: string): ReviewIssue[] {
  const out: ReviewIssue[] = []
  const sentences = text
    .split(/(?<=[.])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6)

  if (sentences.length >= 4) {
    const tailCount = new Map<string, number>()
    for (const s of sentences) {
      const m = /([가-힣]{2,3})\.$/.exec(s)
      if (m) tailCount.set(m[1], (tailCount.get(m[1]) ?? 0) + 1)
    }
    const repeatedTails = [...tailCount.entries()].filter(([, n]) => n >= 3)
    if (repeatedTails.length > 0) {
      out.push({
        id: 'local:ending-repeat',
        source: 'local',
        category: 'duplicate',
        severity: 'info',
        title: '같은 종결어미가 반복돼요',
        reason: repeatedTails.map(([w, n]) => `'~${w}.' ${n}회`).join(', ') + ' — 문장 끝을 다양하게 바꿔 보세요.',
        basis: '문체 다듬기 (단조로운 어미 반복 지양)',
      })
    }
  }

  const adverbs = ['적극적으로', '성실하게', '꾸준히', '매우', '특히', '뛰어난', '우수한']
  const overAdverbs = adverbs
    .map((w) => ({ w, n: text.split(w).length - 1 }))
    .filter((x) => x.n >= 3)
  if (overAdverbs.length > 0) {
    out.push({
      id: 'local:adverb-repeat',
      source: 'local',
      category: 'duplicate',
      severity: 'info',
      title: '같은 수식어가 여러 번 쓰였어요',
      reason: overAdverbs.map((x) => `'${x.w}' ${x.n}회`).join(', ') + ' — 중복 표현을 줄이면 글이 더 간결해져요.',
      basis: '문체 다듬기 (중복 수식어 줄이기)',
    })
  }
  return out
}

/**
 * 1단계 오프라인 정밀 점검 (8개 영역)
 * - 기존 checkSeteuk 규칙 전부 포함 + 맞춤법/띄어쓰기 + 유의어 원클릭 치환 + 괄호 짝 + 과장/문체 + 어미 반복 + 분량 + 반 유사도
 */
export function runLocalReview(text: string, opts: LocalReviewOptions = {}): ReviewIssue[] {
  const trimmed = text.trim()
  if (!trimmed) return []

  const issues: ReviewIssue[] = []
  const plain = maskBooks(text) // 책 제목 안의 말은 보지 않는다

  // 1) 기존 2026 기재요령 공식 규칙(checkSeteuk) — 유의어는 아래 원클릭 치환으로 더 정밀하게 대체
  const baseHits = checkSeteuk(text, { schoolName: opts.schoolName, subject: opts.subject })
  for (const h of baseHits) {
    if (h.id === 'substitute') continue
    issues.push(mapCheckHit(h))
  }

  // 2) 기재 유의어 원클릭 치환 카드
  const seenSub = new Set<string>()
  const spans: [number, number][] = []
  for (const rule of [...SUBSTITUTE_QUICK_FIXES, ...SUBSTITUTES]) {
    const to = rule.to.split(',')[0]
    const ref = 'ref' in rule && rule.ref
    for (const m of plain.matchAll(rule.re)) {
      const matched = m[0].trim()
      const key = matched.toLowerCase()
      // 긴 이름(구글 클래스룸)으로 잡은 자리는 짧은 이름(구글)으로 다시 잡지 않는다
      if (!matched || spans.some(([x, y]) => m.index < y && m.index + m[0].length > x)) continue
      spans.push([m.index, m.index + m[0].length])
      if (seenSub.has(key)) continue
      seenSub.add(key)
      issues.push({
        id: `local:sub:${key}`,
        source: 'local',
        category: 'substitute',
        severity: ref ? 'info' : 'warn',
        title: `기재 유의어 '${matched}' → '${to}'`,
        quote: matched,
        suggestion: to,
        reason: ref ? '그대로 써도 되는 말이에요. 바꾸고 싶을 때만 바꾸세요.' : `${'note' in rule ? rule.note : '일반 명칭'}으로 바꾸는 것을 권장해요.`,
        basis: ref ? '생기부 점검에서 정한 허용 기준 (참고)' : '2026 기재 유의어 대체 표현 예시 (참고용)',
      })
    }
  }

  // 3) 생기부 단골 맞춤법 · 띄어쓰기 (원클릭 수정 제안)
  for (const rule of SPELLING_RULES) {
    const matches = [...new Set([...plain.matchAll(rule.re)].map((m) => m[0]))]
    for (const matched of matches) {
      let suggestion = rule.fix
      // '를통해'처럼 조사가 '를'이면 '를 통해'로 맞춤
      if (matched.startsWith('를') && suggestion.startsWith('을')) suggestion = '를' + suggestion.slice(1)
      if (matched === '에대한') suggestion = '에 대한'
      if (matched.endsWith('됀')) suggestion = matched.slice(0, -1) + '된'
      issues.push({
        id: `local:${rule.id}:${matched}`,
        source: 'local',
        category: 'spelling',
        severity: 'warn',
        title: `맞춤법·띄어쓰기 '${matched}' → '${suggestion}'`,
        quote: matched,
        suggestion,
        reason: rule.reason,
        basis: '한글 맞춤법 · 생기부 자주 틀리는 표기',
      })
    }
  }

  // 3-2) 오탈자 표 · 조사 · 마침표 뒤 띄어쓰기
  issues.push(...checkTyposAndJosa(plain))

  // 4) 문체 · 과장 · 단정 · 1인칭 · 부정적 낙인 주의
  for (const rule of STYLE_CAUTION_RULES) {
    const words = [...new Set([...plain.matchAll(rule.re)].map((m) => m[0].trim()))]
    if (!words.length) continue
    issues.push({
      id: `local:${rule.id}`,
      source: 'local',
      category: 'style',
      severity: 'warn',
      title: rule.title,
      quote: words[0],
      reason: `발견: ${words.map((w) => `'${w}'`).join(', ')} — ${rule.reason}`,
      basis: rule.basis,
    })
  }

  // 5) 괄호 · 따옴표 짝 불일치 + 한자/외국문자 + AI 마크다운 흔적
  issues.push(...checkForeignChars(plain))
  const mdIssue = checkAiMarkdown(text)
  if (mdIssue) issues.push(mdIssue)
  const brackets = checkBrackets(text)
  if (brackets.length > 0) {
    issues.push({
      id: 'local:brackets',
      source: 'local',
      category: 'format',
      severity: 'warn',
      title: '괄호 · 따옴표 짝이 맞지 않아요',
      reason: brackets.join(', '),
      basis: '나이스 입력 형식 (기계적 오류 점검)',
    })
  }

  // 5-2) 학생 본인 이름 노출 및 다른 학생 이름 뒤바뀜 점검 + 공식 3종 문서 추가 특화 규칙
  issues.push(...checkStudentNames(plain, opts.studentName, opts.classNames))
  for (const rule of EXTRA_OFFICIAL_RULES) {
    const words = [...new Set([...plain.matchAll(rule.re)].filter((m) => !rule.skip?.test(sentenceAt(plain, m.index))).map((m) => m[0].trim()))]
    if (!words.length) continue
    issues.push({
      id: `local:${rule.id}`,
      source: 'local',
      category: rule.category,
      severity: rule.severity,
      title: rule.title,
      quote: words[0],
      reason: `발견: ${words.map((w) => `'${w}'`).join(', ')} — ${rule.reason}`,
      basis: rule.basis,
    })
  }

  // 6) 분량 적정성 (1,500B 초과는 checkSeteuk에서 error로 이미 잡힘)
  const { bytes } = countText(text)
  if (bytes > 0 && bytes <= SETEUK_MAX_BYTES) {
    if (opts.minBytes && bytes < opts.minBytes) {
      issues.push({
        id: 'local:length-short',
        source: 'local',
        category: 'length',
        severity: 'info',
        title: `수준 권장 분량보다 짧아요 (${bytes} / 권장 ${opts.minBytes}~${opts.maxBytes ?? SETEUK_MAX_BYTES}바이트)`,
        reason: '활동 과정이나 변화·성장 장면을 한 문장 더 보태면 충실해져요.',
        basis: '수준별 권장 분량 기준',
      })
    } else if (opts.maxBytes && opts.maxBytes < SETEUK_MAX_BYTES && bytes > opts.maxBytes) {
      issues.push({
        id: 'local:length-long',
        source: 'local',
        category: 'length',
        severity: 'info',
        title: `수준 권장 분량보다 길어요 (${bytes} / 권장 ${opts.minBytes ?? 0}~${opts.maxBytes}바이트)`,
        reason: '나이스 제한(1,500바이트) 안이지만 설정한 수준 목표보다 길어요.',
        basis: '수준별 권장 분량 기준',
      })
    }
  }

  // 7) 한 글 내 어미 · 수식어 과다 반복
  issues.push(...checkOverusedEndings(text))

  // 8) 같은 반 학생 간 복붙 유사도
  if (opts.similarMatches && opts.similarMatches.length > 0) {
    const top = opts.similarMatches[0]
    issues.push({
      id: `local:similar:${top.otherId}`,
      source: 'local',
      category: 'duplicate',
      severity: 'warn',
      title: `${top.otherLabel} 학생 글과 ${Math.round(top.score * 100)}% 비슷해요`,
      quote: top.shared[0],
      reason: opts.similarMatches.length > 1
        ? `외 ${opts.similarMatches.length - 1}명과도 유사해요. 학생별 개별 활동 장면을 살려 차별화해 주세요.`
        : '학생별 개별 관찰 사실이 드러나도록 표현을 차별화해 주세요.',
      basis: '반 전체 유사도 검사 (기기 내 오프라인)',
    })
  }

  // 심각도(error → warn → info) → 영역 순 정렬
  const sevRank: Record<ReviewSeverity, number> = { error: 0, warn: 1, info: 2 }
  return issues.sort((a, b) => sevRank[a.severity] - sevRank[b.severity] || REVIEW_CATEGORY_ORDER.indexOf(a.category) - REVIEW_CATEGORY_ORDER.indexOf(b.category))
}

/** 원문에서 첫 번째 quote를 suggestion으로 교체 (없으면 null 반환). 책 제목 안은 건너뛰고, 유의어는 뒤 조사도 맞춘다 */
export function applyIssueFix(text: string, issue: Pick<ReviewIssue, 'quote' | 'suggestion'> & { category?: ReviewCategory }): string | null {
  if (!issue.quote || issue.suggestion === undefined) return null
  const outside = maskBooks(text).indexOf(issue.quote)
  const idx = outside >= 0 ? outside : text.indexOf(issue.quote)
  if (idx === -1) return null
  const after = text.slice(idx + issue.quote.length)
  return text.slice(0, idx) + issue.suggestion + (issue.category === 'substitute' ? fixJosa(issue.suggestion, after) : after)
}

const VALID_CATS = new Set<string>(REVIEW_CATEGORY_ORDER)
const VALID_SEVS = new Set<string>(['error', 'warn', 'info'])

/**
 * 2단계 AI 정밀 점검 JSON 응답 파서.
 * - 코드 블록(```json ... ```)을 벗겨 JSON 배열을 읽는다.
 * - 형식이 약간 흔들려도 안전하게 폴백한다.
 */
export function parseAiReview(raw: string): { issues: ReviewIssue[]; rawFallback?: string } {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  if (!cleaned || /^특이\s*사항\s*없음/.test(cleaned) || cleaned === '[]') {
    return { issues: [] }
  }

  // 응답 안의 첫 '[' ~ 마지막 ']' 추출
  const start = cleaned.indexOf('[')
  const end = cleaned.lastIndexOf(']')
  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(cleaned.slice(start, end + 1)) as unknown
      if (Array.isArray(parsed)) {
        const issues: ReviewIssue[] = []
        for (const [idx, item] of parsed.entries()) {
          if (!item || typeof item !== 'object') continue
          const o = item as Record<string, unknown>
          const title = String(o.title ?? o.reason ?? '').trim()
          const reason = String(o.reason ?? o.title ?? '').trim()
          if (!title && !reason) continue
          const cat = VALID_CATS.has(String(o.category)) ? (String(o.category) as ReviewCategory) : 'style'
          const sev = VALID_SEVS.has(String(o.severity)) ? (String(o.severity) as ReviewSeverity) : 'warn'
          const quote = typeof o.quote === 'string' && o.quote.trim() ? o.quote.trim() : undefined
          const suggestion = typeof o.suggestion === 'string' && o.suggestion.trim() ? o.suggestion.trim() : undefined
          const basis = typeof o.basis === 'string' && o.basis.trim() ? o.basis.trim() : '2단계 AI 정밀 점검 (교사 확인 필요)'
          issues.push({
            id: `ai:${idx}:${cat}:${quote ?? title.slice(0, 12)}`,
            source: 'ai',
            category: cat,
            severity: sev,
            title: title || reason,
            quote,
            reason: reason || title,
            suggestion,
            basis,
          })
        }
        return { issues }
      }
    } catch {
      /* 아래 폴백으로 */
    }
  }

  return { issues: [], rawFallback: cleaned }
}

/** 반 전체 정밀 점검 요약 통계 */
export interface ClassReviewSummary {
  checkedStudents: number
  errorStudents: number
  warnStudents: number
  cleanStudents: number
  totalErrors: number
  totalWarns: number
  byCategory: Record<ReviewCategory, number>
}

export function summarizeClassReview(issuesByStudent: ReadonlyMap<string, readonly ReviewIssue[]>, writtenIds: readonly string[]): ClassReviewSummary {
  const byCategory: Record<ReviewCategory, number> = {
    prohibited: 0,
    substitute: 0,
    spelling: 0,
    style: 0,
    format: 0,
    length: 0,
    duplicate: 0,
    content: 0,
  }
  let errorStudents = 0
  let warnStudents = 0
  let cleanStudents = 0
  let totalErrors = 0
  let totalWarns = 0

  for (const id of writtenIds) {
    const list = issuesByStudent.get(id) ?? []
    const errs = list.filter((i) => i.severity === 'error').length
    const warns = list.filter((i) => i.severity === 'warn').length
    totalErrors += errs
    totalWarns += warns
    for (const i of list) byCategory[i.category]++
    if (errs > 0) errorStudents++
    else if (warns > 0) warnStudents++
    else cleanStudents++
  }

  return {
    checkedStudents: writtenIds.length,
    errorStudents,
    warnStudents,
    cleanStudents,
    totalErrors,
    totalWarns,
    byCategory,
  }
}
