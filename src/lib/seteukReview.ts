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
import { checkSeteuk, countText, maskBooks, SETEUK_MAX_BYTES, SUBSTITUTES, type CheckHit } from './seteukCheck'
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

/** 공식 3종 문서 추가 특화 규칙 (특수교육/질병 보호 · 방과후 스포츠클럽/교육청 대회 · 외부기관/단체수상 · 타 영역 혼입) */
const EXTRA_OFFICIAL_RULES: readonly {
  id: string
  category: ReviewCategory
  severity: ReviewSeverity
  re: RegExp
  title: string
  reason: string
  basis: string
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
    const words = [...new Set([...plain.matchAll(rule.re)].map((m) => m[0].trim()))]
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
