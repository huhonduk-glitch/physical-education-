import type { AssessItem, Assessment, AssessmentScore, ClassRecord, Gender, Keyword } from '../db/types'
import { NON_PART, areaTotal, levelOf } from './assessScore'
import { roleSentence } from './classRoles'

/**
 * 세특 틀 초안 (6-5 ③). 순수 함수. 인터넷 안 씀.
 * 교사가 남긴 기록(칭찬 항목 · 메모 · 키워드 · 체육부장 활동 · 수행평가 등급 기준)만 정해 둔 틀에 넣는다.
 * 기록에 없는 활동 · 성과는 만들지 않는다. 초안은 출발점이고, 교사가 자기 문장으로 고친다.
 */

/** 받침이 있으면 true (마지막 글자가 한글일 때) */
export function hasBatchim(word: string): boolean {
  const ch = word.trim().slice(-1)
  const code = ch.charCodeAt(0) - 0xac00
  if (code < 0 || code > 11171) return /[13678lmnr]$/i.test(ch) // 숫자·영문 대충
  return code % 28 !== 0
}
export const iGa = (w: string) => `${w}${hasBatchim(w) ? '이' : '가'}`
export const eulReul = (w: string) => `${w}${hasBatchim(w) ? '을' : '를'}`
export const euroRo = (w: string) => {
  const ch = w.trim().slice(-1)
  const code = ch.charCodeAt(0) - 0xac00
  const rieul = code >= 0 && code <= 11171 && code % 28 === 8
  return `${w}${hasBatchim(w) && !rieul ? '으로' : '로'}`
}

/** 문장 끝을 마침표로 */
export function sentence(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (!t) return ''
  return /[.!?。]$/.test(t) ? t : `${t}.`
}

export interface DraftInput {
  records: readonly ClassRecord[]
  keywords: readonly Keyword[]
  /** 이 학생이 받은 평가와 채점값 */
  assessments: readonly { a: Assessment; items: readonly AssessItem[]; scores: Record<string, string | number> | undefined; score?: Pick<AssessmentScore, 'checks' | 'texts' | 'status'> }[]
  captainRoles: readonly string[]
  /** 남녀 기준이 다른 기록표 점수 계산용 */
  gender?: Gender | null
  /** 이 수업반에서 맡았던 수업 역할 (2026-11-25) */
  classRoles?: readonly { name: string; duty?: string }[]
}

export interface DraftPart {
  kind: 'praise' | 'keyword' | 'note' | 'captain' | 'role' | 'assess' | 'inquiry'
  text: string
  /** 근거 id (메모 = 기록 id, 수행평가 = 'assess:평가id:요소id') — 중요 · 빼기 표시에 쓴다 */
  id: string
}

/** 학생이 써 낸 글 종류 (2026 기재요령 길라잡이: 세특에 참고만 할 수 있는 5가지). 세특 초안에 옮기지 않는다 */
export const STUDENT_TEXT_KINDS: readonly string[] = ['동료평가서', '자기평가서', '수업 산출물', '수업 소감문', '독후감(ISBN)']
export const TEXT_KINDS: readonly string[] = ['교사 기록', ...STUDENT_TEXT_KINDS]

export function draftParts(inp: DraftInput, opts: { maxNotes?: number } = {}): DraftPart[] {
  const parts: DraftPart[] = []
  const kw = new Map(inp.keywords.map((k) => [k.id, k.label]))
  // 1) 칭찬(솔선수범) 항목: 두 번 넘게 받은 것
  const praise = new Map<string, number>()
  for (const r of inp.records) if (r.type === 'exemplary' && r.category !== '기타') praise.set(r.category, (praise.get(r.category) ?? 0) + 1)
  const topPraise = [...praise.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c)
  if (topPraise.length) parts.push({ kind: 'praise', id: 'praise', text: sentence(`수업 중 ${topPraise.join(', ')} 면에서 꾸준히 모범을 보임`) })
  // 2) 키워드 (칭찬 · 관찰 · 부장 활동에 붙인 것, 많이 붙은 순 3개)
  const kc = new Map<string, number>()
  for (const r of inp.records) if (r.type !== 'unprepared') for (const id of r.keywordIds) if (kw.has(id)) kc.set(kw.get(id)!, (kc.get(kw.get(id)!) ?? 0) + 1)
  const topKw = [...kc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([l]) => l)
  if (topKw.length) parts.push({ kind: 'keyword', id: 'keyword', text: sentence(`${iGa(topKw.join(', '))} 돋보임`) })
  // 3) 체육부장 활동
  const capCats = [...new Set(inp.records.filter((r) => r.type === 'captain' && r.category !== '기타').map((r) => r.category))].slice(0, 3)
  if (inp.captainRoles.length) parts.push({ kind: 'captain', id: 'captain', text: sentence(capCats.length ? `${euroRo(inp.captainRoles[0])}서 ${eulReul(capCats.join(', '))} 맡아 수행함` : `${euroRo(inp.captainRoles[0])} 활동함`) })
  // 3-1) 수업 역할 (2026-11-25): 맡았던 역할과 하는 일 — 교사가 적은 '하는 일' 그대로, 두 개까지
  for (const r of (inp.classRoles ?? []).slice(0, 2)) parts.push({ kind: 'role', id: `role:${r.name}`, text: sentence(roleSentence(r)) })
  // 4) 교사가 적은 메모 (관찰 · 칭찬 · 부장 활동, 최근 순) — 교사 문장 그대로
  const notes = inp.records
    .filter((r) => r.type !== 'unprepared' && r.note?.trim())
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .slice(0, opts.maxNotes ?? 4)
    .reverse()
  for (const r of notes) parts.push({ kind: 'note', id: r.id, text: sentence(r.note!) })
  // 5) 수행평가: 등급표 요소에서 받은 등급의 판단 기준(루브릭 · 계획서 문장)
  for (const { a, items, scores } of inp.assessments) {
    for (const it of items) {
      if (it.method !== 'level') continue
      const got = scores?.[it.id]
      const lv = it.levels?.find((l) => l.label === String(got))
      if (lv?.desc) parts.push({ kind: 'assess', id: `assess:${a.id}:${it.id}`, text: sentence(`${a.title}에서 ${lv.desc.replace(/[.]\s*$/, '')}`) })
    }
  }
  // 6) 평가 기록표 (2026-11-02)
  //    학생이 써 낸 글(동료평가서 · 자기평가서 · 수업 산출물 · 수업 소감문 · ISBN 독후감)은 2026 기재요령 길라잡이대로 '참고'만 —
  //    초안에 그대로 옮기지 않는다(교사가 관찰 · 평가한 내용으로 다시 쓴다): 글 칸(탐구주제 등) · 만족한 체크리스트 평가 요소. 백지 제출 · 미응시 같은 제출 구분이면 넣지 않는다. 점수 · 수준은 넣지 않는다
  for (const { a, items, score } of inp.assessments) {
    if (!score || score.status) continue
    for (const name of a.texts ?? []) {
      const v = score.texts?.[name]?.trim()
      if (!v || STUDENT_TEXT_KINDS.includes(a.textKinds?.[name] ?? '')) continue
      const josa = eulReul(v).slice(v.length)
      const text = /주제/.test(name) ? `${a.title}에서 ‘${v}’${josa} 주제로 탐구함` : `${a.title} ${name}: ${v}`
      parts.push({ kind: 'inquiry', id: `assess:${a.id}:text:${name}`, text: sentence(text) })
    }
    for (const it of items) {
      const on = score.checks?.[it.id]
      if (!it.checks?.length || !on?.length) continue
      const said = on.slice(0, 3).map((k) => checkStatement(it.checks![k] ?? '')).filter(Boolean)
      if (said.length) parts.push({ kind: 'assess', id: `assess:${a.id}:checks:${it.id}`, text: sentence(`${a.title}에서 ${said.join(', ')}`) })
    }
  }
  // 7) 기록표 · 점수 입력 평가 (2026-12-29): 점수는 넣지 않고, 받은 점수 · 수준에 맞는 수행 특성(계획서 문장)이 있으면 그것을, 없으면 무엇을 했는지만
  for (const { a, items, scores, score } of inp.assessments) {
    if (score?.status || parts.some((p) => p.id.startsWith(`assess:${a.id}:`))) continue
    const text = performance(a, items, scores, inp.gender)
    if (text) parts.push({ kind: 'assess', id: `assess:${a.id}:done`, text: sentence(text) })
  }
  return parts
}

function performance(a: Assessment, items: readonly AssessItem[], scores: Record<string, string | number> | undefined, gender?: Gender | null): string {
  const got = items.filter((it) => {
    const v = scores?.[it.id]
    return v !== undefined && v !== '' && v !== NON_PART && !(it.method === 'direct' && Number(v) === it.nonPartPoints)
  })
  const t = areaTotal(a, { scores: scores ?? {} }, gender ?? undefined)
  if (!got.length || t.total <= 0) return ''
  const descs = a.plan?.levelDescs ?? []
  const only = items.length === 1 && items[0].method === 'direct' ? `${Number(scores?.[items[0].id])}점` : ''
  const lv = t.done === items.length ? levelOf(a.levelCuts, t.total, t.max) : ''
  const hit = descs.find((d) => (only && d.label === only) || (lv && (d.label === lv || d.label.endsWith(` ${lv}`))))
  if (hit?.desc) return `${a.title}에서 ${hit.desc.replace(/[.]\s*$/, '')}`
  return `${a.title} 활동에 참여함`
}

/**
 * 체크리스트 평가 요소(질문)를 서술로: '…선정하였는가?' → '…선정함', '…있는가?' → '…있음'.
 * 교사가 적은 요소 문장을 그대로 쓰고 끝만 바꾼다(없는 내용을 만들지 않음).
 */
export function checkStatement(q: string): string {
  const t = q.trim().replace(/\s+/g, ' ')
  if (!t) return ''
  const rules: [RegExp, string][] = [
    [/(하였|했)는가\??$/, '함'],
    [/되었는가\??$/, '됨'],
    [/있는가\??$/, '있음'],
    [/없는가\??$/, '없음'],
    [/인가\??$/, '임'],
    [/는가\??$/, '음'],
  ]
  for (const [re, end] of rules) if (re.test(t)) return t.replace(re, end)
  return t.replace(/[?？]$/, '')
}

export function draftText(parts: readonly DraftPart[]): string {
  return parts.map((p) => p.text).join(' ')
}

/**
 * 수준 틀로 고른 초안 문장 (6-7): 뺀 근거는 빼고, 중요 표시한 근거를 먼저, 수준 틀의 문장 수까지.
 * 순서는 원래 짜임(칭찬 → 키워드 → 부장 → 수업 역할 → 메모 → 수행평가)을 지킨다. 기록에 없는 문장은 더하지 않는다.
 */
export function partsForLevel(parts: readonly DraftPart[], o: { maxParts: number; important?: readonly string[]; excluded?: readonly string[] }): DraftPart[] {
  const imp = new Set(o.important ?? [])
  const ex = new Set(o.excluded ?? [])
  const pool = parts.filter((p) => !ex.has(p.id))
  const keep = new Set([...pool.filter((p) => imp.has(p.id)), ...pool.filter((p) => !imp.has(p.id))].slice(0, Math.max(1, o.maxParts)).map((p) => p.id))
  return pool.filter((p) => keep.has(p.id))
}

/** 근거 모양 (id 목록) — 초안을 만든 뒤 근거가 바뀌었는지 비교 */
export const basisKeyOf = (ids: readonly string[]) => [...ids].sort().join('|')
