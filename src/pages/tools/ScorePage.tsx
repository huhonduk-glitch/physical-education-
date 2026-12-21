import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon'
import { useWakeLock } from '../../lib/wakeLock'

/**
 * 점수판 (2026-12-22, schoolpe '스코어 보드' 참고): 수업 경기 · 체육대회에서 두 팀 점수를 크게.
 * 반쪽을 누르면 +1, 농구처럼 +2 · +3도. 점수는 이 탭에만(sessionStorage) — 다른 화면에 갔다 와도 그대로.
 */
interface Score { names: [string, string]; pts: [number, number]; steps: number[] }
const KEY = 'pelog.score'
const COLORS = ['#1c5cab', '#c2410c'] as const
const fresh = (): Score => ({ names: ['A팀', 'B팀'], pts: [0, 0], steps: [1] })

function load(): Score {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? '')
    return Array.isArray(s?.pts) && Array.isArray(s?.names) && Array.isArray(s?.steps) ? s : fresh()
  } catch {
    return fresh()
  }
}

export default function ScorePage() {
  const navigate = useNavigate()
  const [hist, setHist] = useState<Score[]>(() => [load()])
  const [edit, setEdit] = useState(false)
  const s = hist[hist.length - 1]
  useWakeLock(true)
  useEffect(() => sessionStorage.setItem(KEY, JSON.stringify(s)), [s])

  const push = (n: Score) => setHist((h) => [...h.slice(-200), n])
  const add = (i: 0 | 1, d: number) => {
    const pts = [...s.pts] as [number, number]
    pts[i] = Math.max(0, pts[i] + d)
    push({ ...s, pts })
  }
  const swap = () => push({ ...s, names: [s.names[1], s.names[0]], pts: [s.pts[1], s.pts[0]] })

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-ink text-white" aria-label="점수판">
      <div className="flex flex-wrap items-center gap-1.5 px-2 pt-[max(env(safe-area-inset-top),8px)] pb-2">
        <button type="button" className="btn min-h-[44px] bg-white/15 px-3 text-white" onClick={() => navigate(-1)}>
          <Icon name="chevronLeft" /> 나가기
        </button>
        <span className="flex-1" />
        <button type="button" className="btn min-h-[44px] bg-white/15 px-3 text-white" onClick={() => setHist((h) => (h.length > 1 ? h.slice(0, -1) : h))} disabled={hist.length <= 1}>
          <Icon name="reset" /> 되돌리기
        </button>
        <button type="button" className="btn min-h-[44px] bg-white/15 px-3 text-white" onClick={swap} aria-label="코트 바꾸기 (좌우 바꾸기)">
          <Icon name="shuffle" /> 바꾸기
        </button>
        <button type="button" className="btn min-h-[44px] bg-white/15 px-3 text-white" onClick={() => setEdit((v) => !v)} aria-expanded={edit}>
          <Icon name="settings" /> 설정
        </button>
        <button type="button" className="btn min-h-[44px] bg-white/15 px-3 text-white" onClick={() => void document.documentElement.requestFullscreen?.().catch(() => {})} aria-label="전체 화면">
          <Icon name="expand" />
        </button>
      </div>

      {edit && (
        <div className="mx-2 mb-2 space-y-2 rounded-2xl bg-white/10 p-3">
          <div className="grid grid-cols-2 gap-2">
            {([0, 1] as const).map((i) => (
              <input
                key={i}
                className="field bg-white text-ink"
                value={s.names[i]}
                aria-label={`${i + 1}번째 팀 이름`}
                onChange={(e) => {
                  const names = [...s.names] as [string, string]
                  names[i] = e.target.value
                  setHist((h) => [...h.slice(0, -1), { ...s, names }])
                }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="누를 때 오르는 점수">
            {[
              { label: '+1만', steps: [1] },
              { label: '+1 · +2 · +3 (농구)', steps: [1, 2, 3] },
            ].map((o) => (
              <button key={o.label} type="button" className={`btn min-h-[44px] px-3 ${s.steps.join() === o.steps.join() ? 'bg-white text-ink' : 'bg-white/15 text-white'}`} onClick={() => push({ ...s, steps: o.steps })} aria-pressed={s.steps.join() === o.steps.join()}>
                {o.label}
              </button>
            ))}
            <span className="flex-1" />
            <button type="button" className="btn min-h-[44px] bg-white/15 px-3 text-white" onClick={() => push({ ...s, pts: [0, 0] })}>
              0 : 0으로
            </button>
          </div>
        </div>
      )}

      <div className="grid flex-1 grid-cols-2 gap-1 px-1 pb-[max(env(safe-area-inset-bottom),8px)]">
        {([0, 1] as const).map((i) => (
          <div key={i} className="flex flex-col rounded-3xl" style={{ background: COLORS[i] }}>
            <button type="button" className="flex flex-1 flex-col items-center justify-center gap-2 p-2 active:brightness-110" onClick={() => add(i, 1)} aria-label={`${s.names[i]} 1점 더하기, 지금 ${s.pts[i]}점`}>
              <span className="max-w-full truncate text-[clamp(1.2rem,4vw,3rem)] font-extrabold">{s.names[i]}</span>
              <span className="text-[min(30vw,40vh)] leading-none font-black tabular-nums">{s.pts[i]}</span>
            </button>
            <div className="flex gap-1 p-1">
              {s.steps.slice(1).map((d) => (
                <button key={d} type="button" className="btn min-h-[52px] flex-1 bg-white/20 text-lg font-extrabold text-white" onClick={() => add(i, d)}>
                  +{d}
                </button>
              ))}
              <button type="button" className="btn min-h-[52px] flex-1 bg-black/20 text-lg font-extrabold text-white" onClick={() => add(i, -1)} disabled={s.pts[i] === 0} aria-label={`${s.names[i]} 1점 빼기`}>
                −1
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
