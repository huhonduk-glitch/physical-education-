/**
 * 세특 8개 영역 정밀 점검 엔진 (1단계 오프라인 즉시 분석 + 2단계 AI 구조화 JSON 파싱 + 반 전체 집계).
 * 순수 함수. 원문을 자동으로 바꾸지 않으며, 교사가 카드별 [바꾸기] 또는 [확인함]으로 직접 판단한다.
 */
import {
  REVIEW_CATEGORY_ORDER,
  SPELLING_RULES,
  STYLE_CAUTION_RULES,
  SUBSTITUTE_QUICK_FIXES,
  type ReviewCategory,
} from '../data/seteukGuidelines'
import { checkSeteuk, countText, SETEUK_MAX_BYTES, type CheckHit } from './seteukCheck'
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
}

const HIT_CATEGORY: Record<string, ReviewCategory> = {
  length: 'length',
  'lang-test': 'prohibited',
  contest: 'prohibited',
  rank: 'prohibited',
  'outside-award': 'prohibited',
  cert: 'prohibited',
  mock: 'prohibited',
  thesis: 'prohibited',
  paper: 'prohibited',
  mooc: 'prohibited',
  book: 'prohibited',
  ip: 'prohibited',
  abroad: 'prohibited',
  parents: 'prohibited',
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

  // 1) 기존 2026 기재요령 공식 규칙(checkSeteuk) — 유의어는 아래 원클릭 치환으로 더 정밀하게 대체
  const baseHits = checkSeteuk(text, { schoolName: opts.schoolName, subject: opts.subject })
  for (const h of baseHits) {
    if (h.id === 'substitute') continue
    issues.push(mapCheckHit(h))
  }

  // 2) 기재 유의어 원클릭 치환 카드
  const seenSub = new Set<string>()
  for (const rule of SUBSTITUTE_QUICK_FIXES) {
    for (const m of text.matchAll(rule.re)) {
      const matched = m[0].trim()
      const key = matched.toLowerCase()
      if (!matched || seenSub.has(key)) continue
      seenSub.add(key)
      issues.push({
        id: `local:sub:${key}`,
        source: 'local',
        category: 'substitute',
        severity: 'warn',
        title: `기재 유의어 '${matched}' → '${rule.to}'`,
        quote: matched,
        suggestion: rule.to,
        reason: `${rule.note}으로 바꾸는 것을 권장해요.`,
        basis: '2026 기재 유의어 대체 표현 예시 (참고용)',
      })
    }
  }

  // 3) 생기부 단골 맞춤법 · 띄어쓰기 (원클릭 수정 제안)
  for (const rule of SPELLING_RULES) {
    const matches = [...new Set([...text.matchAll(rule.re)].map((m) => m[0]))]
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

  // 4) 문체 · 과장 · 단정 · 1인칭 · 부정적 낙인 주의
  for (const rule of STYLE_CAUTION_RULES) {
    const words = [...new Set([...text.matchAll(rule.re)].map((m) => m[0].trim()))]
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

  // 5) 괄호 · 따옴표 짝 불일치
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

/** 원문에서 첫 번째 quote를 suggestion으로 교체 (없으면 null 반환) */
export function applyIssueFix(text: string, issue: Pick<ReviewIssue, 'quote' | 'suggestion'>): string | null {
  if (!issue.quote || issue.suggestion === undefined) return null
  const idx = text.indexOf(issue.quote)
  if (idx === -1) return null
  return text.slice(0, idx) + issue.suggestion + text.slice(idx + issue.quote.length)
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
