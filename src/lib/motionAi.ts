/**
 * 자세 분석 AI 평가 (2026-12-16 교사 'ai api를 연동해서 앱안에서 분석결과 제시해주는건 어때. 잘했다 못했다').
 * 보내는 것: 앱이 잰 숫자(관절 각도 · 시간 · 속도) · 선생님이 적은 종목 이름 · 메모(학생 이름은 maskNames로 '학생').
 * 보내지 않는 것: 영상 · 사진 · 몸 점 · 학생 이름 · 키. 실제 호출은 aiPolish.runAi(세특 · 땅콩이와 같은 연결), 버튼을 누를 때만.
 * AI 의견은 '참고'로 보여 주고 앱 판정으로 저장하지 않는다.
 */
export type Verdict = 'good' | 'ok' | 'fix'
export interface MotionAiAnswer {
  verdict: Verdict
  summary: string
  good: string[]
  fix: { what: string; drill: string }[]
  /** 숫자만으로 판단하기 어려운 점 */
  caution: string
}

export const VERDICT_LABEL: Record<Verdict, string> = { good: '잘했어요', ok: '괜찮아요 · 다듬을 곳 있음', fix: '고칠 점이 커요' }

/** question = repPrompt · autoPrompt가 만든 숫자 질문 글 */
export function motionAiPrompt(question: string): { system: string; user: string } {
  const system = `당신은 학교 체육 수업을 돕는 운동 동작 코치입니다. 체육 선생님이 옆에서 찍은 학생 영상을 자세 분석 앱으로 잰 숫자만 받습니다(영상은 보지 못합니다).
지킬 것:
- 받은 숫자와 그 동작에 대해 널리 알려진 지도 원리만 근거로 씁니다. 숫자에 없는 모습(표정 · 공의 궤적 · 발 위치 등)을 지어내지 않습니다.
- 영상 2차원 어림값이라 몇 도 · 몇 cm 차이는 오차일 수 있습니다. 단정하지 말고 '~로 보여요'처럼 씁니다.
- verdict: 전체적으로 잘했으면 good, 괜찮지만 다듬을 곳이 있으면 ok, 바로 고칠 큰 문제가 있으면 fix.
- good(잘한 점)과 fix(고칠 점)는 각각 최대 3개, 숫자를 하나씩 들어 짧게. fix마다 수업에서 바로 할 연습(drill)을 한 문장으로.
- 학생에게 그대로 읽어 줄 수 있는 쉬운 해요체 한국어. 학생 이름 · 점수(몇 점)는 쓰지 않습니다.
- 통증 · 부상 위험이 보이면 caution에 무리하지 말라고 적습니다. 숫자만으로 판단하기 어려운 점도 caution에 적습니다.
- JSON 하나만 내보냅니다: {"verdict":"good|ok|fix","summary":"한두 문장","good":["..."],"fix":[{"what":"...","drill":"..."}],"caution":"..."}`
  return { system, user: question.slice(0, 6000) }
}

const strs = (x: unknown, n: number) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string' && !!v.trim()).map((v) => v.trim()).slice(0, n) : [])

export function parseMotionAi(raw: string): MotionAiAnswer | null {
  const m = raw.match(/\{[\s\S]*\}/)
  if (!m) return null
  let j: Record<string, unknown>
  try {
    j = JSON.parse(m[0])
  } catch {
    return null
  }
  const verdict: Verdict = j.verdict === 'good' || j.verdict === 'fix' ? j.verdict : 'ok'
  const summary = typeof j.summary === 'string' ? j.summary.trim() : ''
  const fix = Array.isArray(j.fix)
    ? j.fix.flatMap((f) => {
        const o = f as { what?: unknown; drill?: unknown }
        return typeof o?.what === 'string' && o.what.trim() ? [{ what: o.what.trim(), drill: typeof o.drill === 'string' ? o.drill.trim() : '' }] : []
      }).slice(0, 3)
    : []
  const good = strs(j.good, 3)
  if (!summary && !good.length && !fix.length) return null
  return { verdict, summary, good, fix, caution: typeof j.caution === 'string' ? j.caution.trim() : '' }
}
