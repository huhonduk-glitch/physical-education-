/**
 * 반 전체 세특 유사도 · 중복 표현 오프라인 검사. 순수 함수. 인터넷 안 씀.
 * 같은 반 학생들 사이에 복붙 의심 문장(유사도 높음)이나 여러 명에게 반복된 상투 문장을 기기 안에서 찾는다.
 * 판단은 교사가 하며, 글 내용을 자동으로 바꾸지 않는다.
 */

export interface SimilarityEntry {
  id: string
  /** 화면 표시용 (예: '1번 학생A') */
  label: string
  text: string
}

export interface SimilarMatch {
  otherId: string
  otherLabel: string
  /** 0~1 (문자 3-gram Jaccard 유사도) */
  score: number
  /** 두 글에 공통으로 들어간 문장 (최대 3개) */
  shared: string[]
}

export interface SimilarPair {
  aId: string
  aLabel: string
  bId: string
  bLabel: string
  score: number
  shared: string[]
}

export interface RepeatedPhrase {
  /** 여러 학생에게 반복된 문장 원문 */
  phrase: string
  count: number
  studentIds: string[]
}

export interface SimilarityReport {
  pairs: SimilarPair[]
  byStudent: Map<string, SimilarMatch[]>
  repeated: RepeatedPhrase[]
}

export const DEFAULT_SIMILARITY_THRESHOLD = 0.45
const MIN_TEXT_LEN = 25
const MIN_SENTENCE_LEN = 12
const MIN_REPEATED_SENTENCE_LEN = 15

/** 비교용 정규화: 한글 · 영문 · 숫자만 남기고 소문자화 */
export function normalizeForCompare(text: string): string {
  return text.toLowerCase().replace(/[^가-힣a-z0-9]/g, '')
}

/** 문자 n-gram 집합 (한국어 조사 · 띄어쓰기 차이에 강함) */
export function charNgrams(text: string, n = 3): Set<string> {
  const norm = normalizeForCompare(text)
  const out = new Set<string>()
  if (norm.length < n) {
    if (norm.length > 0) out.add(norm)
    return out
  }
  for (let i = 0; i <= norm.length - n; i++) out.add(norm.slice(i, i + n))
  return out
}

export function jaccard(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  const [small, big] = a.size <= b.size ? [a, b] : [b, a]
  let inter = 0
  for (const x of small) if (big.has(x)) inter++
  const union = a.size + b.size - inter
  return union === 0 ? 0 : inter / union
}

/** 마침표 · 줄바꿈 기준으로 의미 있는 문장(12자 이상)을 나눈다 */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => normalizeForCompare(s).length >= MIN_SENTENCE_LEN)
}

/** 두 글 사이에서 같거나 거의 같은(유사도 0.7 이상) 문장 찾기 */
export function findSharedSentences(a: string, b: string): string[] {
  const sa = splitSentences(a)
  const sb = splitSentences(b)
  if (!sa.length || !sb.length) return []
  const nb = sb.map((s) => ({ raw: s, norm: normalizeForCompare(s), grams: charNgrams(s) }))
  const out: string[] = []
  const seen = new Set<string>()
  for (const s of sa) {
    const norm = normalizeForCompare(s)
    if (seen.has(norm)) continue
    const grams = charNgrams(s)
    const hit = nb.some((x) => x.norm === norm || jaccard(grams, x.grams) >= 0.7)
    if (hit) {
      seen.add(norm)
      out.push(s)
      if (out.length >= 3) break
    }
  }
  return out
}

/**
 * 반 전체 세특 유사도 · 반복 문장 분석
 * - threshold: 유사 쌍 경고 기준 (기본 0.45 = 45%)
 * - minRepeat: 반 전체 반복 문장 기준 학생 수 (기본 3명)
 */
export function analyzeClassSimilarity(
  entries: readonly SimilarityEntry[],
  opts: { threshold?: number; minRepeat?: number } = {},
): SimilarityReport {
  const threshold = opts.threshold ?? DEFAULT_SIMILARITY_THRESHOLD
  const minRepeat = opts.minRepeat ?? 3

  const valid = entries
    .map((e) => ({ ...e, norm: normalizeForCompare(e.text) }))
    .filter((e) => e.norm.length >= MIN_TEXT_LEN)
    .map((e) => ({ ...e, grams: charNgrams(e.text) }))

  const pairs: SimilarPair[] = []
  const byStudent = new Map<string, SimilarMatch[]>()

  for (let i = 0; i < valid.length; i++) {
    for (let j = i + 1; j < valid.length; j++) {
      const a = valid[i]
      const b = valid[j]
      const score = jaccard(a.grams, b.grams)
      if (score < threshold) continue
      const shared = findSharedSentences(a.text, b.text)
      pairs.push({ aId: a.id, aLabel: a.label, bId: b.id, bLabel: b.label, score, shared })
      const la = byStudent.get(a.id) ?? []
      la.push({ otherId: b.id, otherLabel: b.label, score, shared })
      byStudent.set(a.id, la)
      const lb = byStudent.get(b.id) ?? []
      lb.push({ otherId: a.id, otherLabel: a.label, score, shared })
      byStudent.set(b.id, lb)
    }
  }

  pairs.sort((x, y) => y.score - x.score)
  for (const list of byStudent.values()) list.sort((x, y) => y.score - x.score)

  // 반 전체에서 minRepeat명 이상에게 똑같이 들어간 문장 찾기
  const sentMap = new Map<string, { phrase: string; ids: Set<string> }>()
  for (const e of entries) {
    const seenInStudent = new Set<string>()
    for (const s of splitSentences(e.text)) {
      const norm = normalizeForCompare(s)
      if (norm.length < MIN_REPEATED_SENTENCE_LEN || seenInStudent.has(norm)) continue
      seenInStudent.add(norm)
      const cur = sentMap.get(norm)
      if (cur) cur.ids.add(e.id)
      else sentMap.set(norm, { phrase: s, ids: new Set([e.id]) })
    }
  }

  const repeated: RepeatedPhrase[] = [...sentMap.values()]
    .filter((v) => v.ids.size >= minRepeat)
    .map((v) => ({ phrase: v.phrase, count: v.ids.size, studentIds: [...v.ids] }))
    .sort((x, y) => y.count - x.count || y.phrase.length - x.phrase.length)
    .slice(0, 10)

  return { pairs, byStudent, repeated }
}
