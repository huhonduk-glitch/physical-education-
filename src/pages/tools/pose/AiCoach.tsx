import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../../components/Icon'
import { db } from '../../../db/db'
import { AiError, manualPromptText, maskNames, runAi } from '../../../lib/aiPolish'
import { copyText } from '../../../lib/download'
import { motionAiPrompt, parseMotionAi, VERDICT_LABEL, type MotionAiAnswer } from '../../../lib/motionAi'
import { useApp } from '../../../state/AppContext'
import { aiSettingsOf } from '../../seteuk/AiSetupCard'
import { STANDALONE } from '../../../lib/standalone'

const TONE = { good: 'bg-[#b6f23d] text-[#111]', ok: 'bg-[#ffb020] text-[#111]', fix: 'bg-[#ff4f9a] text-white' } as const

/**
 * AI 평가 (선택): AI 연결이 있으면 [AI에게 평가받기] → 잘한 점 · 고칠 점 · 연습. 없으면 요청문 복사.
 * 보내는 것은 숫자 질문 글뿐(영상 · 이름 · 키 없음), 메모 속 학생 이름은 '학생'으로 가린다.
 */
export default function AiCoach({ build, disabled }: { build: (memo: string) => string; disabled?: boolean }) {
  const { settings } = useApp()
  const ai = aiSettingsOf(settings)
  const ready = ai.provider === 'claude' ? !!ai.claudeApiKey : ai.provider === 'openrouter' ? !!(ai.openrouterApiKey && ai.openrouterModel) : false
  const [memo, setMemo] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [ans, setAns] = useState<(MotionAiAnswer & { model: string }) | null>(null)
  const [copied, setCopied] = useState(false)

  const prompt = async () => {
    // 따로 연 페이지(/motion/)는 학생 명렬이 없다 — 메모에 이름을 쓰지 말라는 안내만
    const names = STANDALONE ? [] : (await db.students.where('schoolYear').equals(settings.schoolYear).toArray()).map((s) => s.name)
    return motionAiPrompt(build(maskNames(memo, names)))
  }
  const ask = async () => {
    setBusy(true)
    setErr('')
    try {
      const r = await runAi(ai, await prompt())
      const a = parseMotionAi(r.text)
      if (!a) throw new AiError('AI 답을 읽지 못했어요. 다시 눌러 보세요.')
      setAns({ ...a, model: r.model })
    } catch (e) {
      setErr(e instanceof AiError ? e.message : `AI에 묻지 못했어요. (${e instanceof Error ? e.message : String(e)})`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card space-y-2">
      <p className="card-title">AI 평가 (선택)</p>
      <p className="hint">앱이 잰 <b>숫자만</b> AI로 보내 잘한 점 · 고칠 점을 받아요. 영상 · 학생 이름 · 키는 보내지 않아요. AI는 영상을 보지 못하고 숫자로만 판단하니 참고로만 써 주세요.</p>
      <input className="field w-full" placeholder="종목 · 상황 메모 (선택, 이름은 쓰지 마세요) 예: 3 kg 공 앞으로 던지기" value={memo} onChange={(e) => setMemo(e.target.value)} aria-label="상황 메모" />
      {ready ? (
        <button type="button" className="btn btn-primary w-full" disabled={disabled || busy} onClick={() => void ask()}>
          <Icon name="bolt" /> {busy ? 'AI가 보는 중…' : ans ? '다시 평가받기' : 'AI에게 평가받기'}
        </button>
      ) : (
        <>
          <button type="button" className="btn btn-ghost w-full" disabled={disabled} onClick={() => void prompt().then((p) => copyText(manualPromptText(p))).then((ok) => setCopied(ok))}>
            <Icon name="clipboard" /> {copied ? '복사했어요 — AI 챗봇에 붙여 넣으세요' : '평가 요청문 복사'}
          </button>
          {!STANDALONE && <p className="hint">
            AI를 연결하면 앱 안에서 바로 평가가 나와요: <Link className="underline" to="/seteuk/ai-guide">AI 연결 안내</Link> (세특 · 땅콩이와 같은 연결)
          </p>}
        </>
      )}
      {err && <p className="rounded-xl bg-danger-light px-3 py-2 text-sm font-bold text-danger" role="alert">{err}</p>}
      {ans && (
        <div className="space-y-2 rounded-2xl bg-[#1c1e2a] p-3 text-white">
          <p className={`inline-block rounded-lg px-2.5 py-1 font-extrabold ${TONE[ans.verdict]}`}>{VERDICT_LABEL[ans.verdict]}</p>
          {ans.summary && <p className="text-[0.95rem] leading-snug">{ans.summary}</p>}
          {ans.good.length > 0 && (
            <div>
              <p className="text-[0.85rem] font-bold text-[#b6f23d]">잘한 점</p>
              <ul className="list-disc space-y-0.5 pl-5 text-[0.92rem]">{ans.good.map((g) => <li key={g}>{g}</li>)}</ul>
            </div>
          )}
          {ans.fix.length > 0 && (
            <div>
              <p className="text-[0.85rem] font-bold text-[#ff4f9a]">고칠 점 · 연습</p>
              <ul className="list-disc space-y-1 pl-5 text-[0.92rem]">
                {ans.fix.map((f) => (
                  <li key={f.what}>{f.what}{f.drill && <span className="block text-white/70">연습: {f.drill}</span>}</li>
                ))}
              </ul>
            </div>
          )}
          {ans.caution && <p className="text-[0.85rem] text-white/80">⚠ {ans.caution}</p>}
          <p className="text-[0.75rem] text-white/50">AI 의견 · 틀릴 수 있어요 · {ans.model}</p>
        </div>
      )}
    </section>
  )
}
