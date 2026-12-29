import type { StudentBasis } from '../../db/seteukLevelRepo'
import type { SeteukDraft } from '../../db/types'
import { maskNames } from '../../lib/aiPolish'
import type { LevelFrame } from '../../lib/seteukLevel'
import { basisKeyOf } from '../../lib/seteukDraft'

/** 근거 모양: 쓰는 근거 id (뺀 것 제외) */
export function basisKeyFor(b: StudentBasis, excluded: readonly string[], extra: SeteukDraft['extra'] = []): string {
  // ':done'(평가 참여 문장)은 2026-12-29에 생겼다 — 넣으면 예전 초안이 모두 '근거 바뀜'이 되어 뺀다
  return basisKeyOf([...b.evidence.map((e) => e.id), ...b.parts.map((p) => p.id).filter((id) => !id.endsWith(':done')), ...extra.map((x) => x.id)].filter((id) => !excluded.includes(id)))
}

/**
 * AI로 보낼 근거 줄: 틀 초안 문장(칭찬 · 키워드 · 부장 · 수행평가 기준) + 근거 기록, 뺀 것 제외, 중요는 '(중요)'.
 * 이름은 이 반 학생 이름 모두 '학생'으로 가린다 (2026-10-30 교사 결정).
 */
export function aiEvidence(b: StudentBasis, o: { important: readonly string[]; excluded: readonly string[]; names: readonly string[]; extra?: SeteukDraft['extra'] }): string[] {
  const lines = [
    ...b.parts.filter((p) => p.kind !== 'note').map((p) => ({ id: p.id, text: p.text })),
    ...b.evidence.map((e) => ({ id: e.id, text: e.text })),
    ...(o.extra ?? []).map((x) => ({ id: x.id, text: `교사가 확인한 내용(${x.kind}) — ${x.text}` })),
  ]
  return lines.filter((l) => !o.excluded.includes(l.id)).map((l) => `${o.important.includes(l.id) ? '(중요) ' : ''}${maskNames(l.text, o.names)}`)
}

/** AI에 맥락으로 보낼 성취기준 (뺀 것 제외) */
export const aiStandards = (b: StudentBasis, excluded: readonly string[]) => b.standards.filter((s) => !excluded.includes(s.id)).map((s) => s.text)

/** 이 학생의 목표 분량: 학생마다 정한 것 → 수준 틀 */
export const frameWith = (f: LevelFrame, d?: Pick<SeteukDraft, 'bytes'>): LevelFrame => (d?.bytes ? { ...f, minBytes: d.bytes.min, maxBytes: d.bytes.max } : f)

/** 명단 한 줄의 배지 하나: 가장 급한 것부터 */
export function rosterBadge(d: SeteukDraft | undefined, f: { errors: number; warns: number; stale: boolean; sim?: number; thin: boolean }): { label: string; tone: string } {
  const red = 'bg-danger-light text-danger'
  const amber = 'bg-caution-light text-caution'
  if (!d?.text.trim()) return f.thin ? { label: '근거 부족', tone: amber } : { label: '빈칸', tone: 'bg-fill text-ink-3' }
  if (d.status === 'confirmed') return f.errors ? { label: `확정 · 오류 ${f.errors}`, tone: red } : { label: '확정', tone: 'bg-ok-light text-ok' }
  if (f.errors) return { label: `오류 ${f.errors}`, tone: red }
  if (f.stale) return { label: '근거 바뀜', tone: amber }
  if (d.aiUsed) return { label: 'AI · 고쳐 쓰기', tone: amber }
  if (f.sim) return { label: `유사 ${Math.round(f.sim * 100)}%`, tone: amber }
  if (f.warns) return { label: `확인 ${f.warns}`, tone: amber }
  return { label: '초안', tone: 'bg-brand-light text-brand' }
}

/** 수준 글자색: 위쪽 파랑, 가운데 회색, 아래쪽은 차분하게(빨강 쓰지 않음 — 낮은 수준도 문제 학생이 아님) */
export function LEVEL_TONE(level: number, count: number): string {
  if (level >= count) return 'text-brand'
  if (level >= Math.ceil((count + 1) / 2)) return 'text-ink'
  return 'text-ink-2'
}
