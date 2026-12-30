import { useState } from 'react'
import Icon from '../../../components/Icon'
import { copyText } from '../../../lib/download'
import type { PoseFrame } from '../../../lib/poseSeries'
import { sideSlant, sideSteps, SIDE_SLANT_WARN, type SideLines, type SideSteps } from '../../../lib/sideStep'
import FrameView, { strokeFloorLine } from './FrameView'

export interface SideTry {
  id: number
  url: string
  frames: PoseFrame[]
  aspect: number
  fps: number
  gapM: number
  limit: number
  startBy: 'line' | 'beep'
  side: SideLines
  sideAuto: SideSteps | null
  /** 교사가 장면을 보고 앱과 반대로 정한 것 (step의 시각) */
  flips: number[]
  /** 교사가 더한 것 (장면 시각) */
  adds: number[]
  /** 발을 놓친 영상을 교사가 끝까지 확인함 */
  checked: boolean
  /** 사람이 센 횟수 */
  watch: string
}

export const SIDE_LINES = [
  { key: 'left', label: '왼쪽 선', color: '#2fd3f0' },
  { key: 'center', label: '가운데 선', color: '#ffd23f' },
  { key: 'right', label: '오른쪽 선', color: '#ff4f9a' },
] as const
const NAME = { left: '왼쪽', center: '중앙', right: '오른쪽' }

export const LowPhoneNote = () => (
  <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">폰이 낮아서 옆 선이 많이 누워 보여요. 잘못 셀 수 있으니 폰을 1m 넘는 높이로 올려 주세요.</p>
)

const autoCount = (a: SideTry) => a.sideAuto?.steps.filter((s) => s.counted).length ?? 0
const eyeCount = (a: SideTry) => (a.sideAuto?.steps.filter((s) => s.counted !== a.flips.includes(s.t)).length ?? 0) + a.adds.length
const edited = (a: SideTry) => a.flips.length + a.adds.length > 0

export default function SideResult({ a, auto, n, onPatch }: { a: SideTry; auto: SideSteps; n: number; onPatch: (p: Partial<SideTry>) => void }) {
  const nearest = (t: number) => a.frames.reduce((b, f, i) => (Math.abs(f.t - t) < Math.abs(a.frames[b].t - t) ? i : b), 0)
  const items = [...auto.steps.map((s) => ({ ...s, on: s.counted !== a.flips.includes(s.t), added: false })), ...a.adds.map((t) => ({ t, line: null, on: true, close: false, added: true }))].sort((p, q) => p.t - q.t)
  const firstCheck = items.findIndex((s) => s.close)
  const [sel, setSel] = useState<number | null>(items[Math.max(0, firstCheck)]?.t ?? null)
  const [fi, setFi] = useState(() => nearest(sel ?? auto.start ?? 0))
  const cur = items.find((s) => s.t === sel)
  const show = auto.problem === null || a.checked
  const pick = (t: number) => (setSel(t), setFi(nearest(t)))
  const toggle = () => {
    if (!cur) return
    if (cur.added) (setSel(null), onPatch({ adds: a.adds.filter((t) => t !== cur.t) }))
    else onPatch({ flips: a.flips.includes(cur.t) ? a.flips.filter((t) => t !== cur.t) : [...a.flips, cur.t] })
  }
  const here = a.frames[fi].t
  const canAdd = auto.start !== null && here > auto.start && here <= auto.start + a.limit && !items.some((s) => s.t === here)
  let num = 0

  return (
    <section className="card space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="card-title">{n}번째 · 간격 {Math.round(a.gapM * 100)}cm · {a.limit}초</p>
          <p className="hint">{a.startBy === 'beep' ? '신호음부터' : '움직이기 시작한 때부터'} · 발이 선을 넘은 횟수</p>
        </div>
        <p className="shrink-0 text-right whitespace-nowrap">
          <span className="text-4xl font-extrabold tabular-nums">{show ? eyeCount(a) : '—'}</span> 회
          {show && edited(a) && <span className="hint block">직접 고친 값{auto.problem === null && ` · 자동 ${autoCount(a)}`}</span>}
        </p>
      </div>
      {auto.problem && (
        <div className="space-y-2 rounded-xl bg-danger-light px-3 py-2 text-sm font-bold text-danger" role="alert">
          <p>{auto.problem}</p>
          {auto.start !== null && items.length > 0 && !a.checked && (
            <button type="button" className="btn btn-ghost w-full" onClick={() => onPatch({ checked: true })}>영상을 끝까지 보고 확인했어요 · 횟수 보기</button>
          )}
        </div>
      )}
      {auto.problem === null && sideSlant(a.side, a.aspect) > SIDE_SLANT_WARN && <LowPhoneNote />}
      {a.fps < 40 && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">1초에 {Math.round(a.fps)}장면만 읽었어요. 60fps로 찍으면 더 정확히 봐요.</p>}
      {firstCheck >= 0 && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">⚠ 표시 {items.filter((s) => s.close).length}개는 밟았는지 넘었는지, 또는 끝나기 전이었는지 애매해요. 눌러서 장면을 확인하세요.</p>}

      {items.length > 0 && (
        <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto" role="group" aria-label="센 순간">
          {items.map((s) => (
            <button key={s.t} type="button" className={`chip tabular-nums ${s.on ? '' : 'line-through opacity-60'}`} aria-pressed={sel === s.t} aria-label={`${s.on ? `${num + 1}회` : '세지 않음'} ${s.line ? NAME[s.line] : '더함'} ${(s.t - (auto.start ?? 0)).toFixed(1)}초${s.close ? ' 확인 필요' : ''}`} onClick={() => pick(s.t)}>
              {s.close && '⚠ '}{s.on ? ++num : '×'} {s.line ? NAME[s.line] : '더함'}
            </button>
          ))}
        </div>
      )}
      <FrameView
        a={a}
        fi={fi}
        onFrame={(i) => (setFi(i), setSel(items.find((s) => s.t === a.frames[i].t)?.t ?? null))}
        draw={(ctx) => SIDE_LINES.forEach((l) => strokeFloorLine(ctx, a.side[l.key], l.color))}
        button={
          cur ? (
            <button type="button" className="btn btn-primary flex-1" onClick={toggle}>{cur.on ? '이건 빼기' : '이건 1회로 세기'}</button>
          ) : (
            <button type="button" className="btn btn-primary flex-1" disabled={!canAdd} onClick={() => (setSel(here), onPatch({ adds: [...a.adds, here] }))}>이 장면을 1회로 더하기</button>
          )
        }
      />
      <p className="hint">
        {auto.start === null ? `장면 ${here.toFixed(2)}초` : `시작하고 ${(here - auto.start).toFixed(2)}초`}. 발 전체가 선을 넘어야 1회예요. 밟기만 한 것은 세지 않아요. 파울은 앱이 판정하지 않아요.
      </p>
      <button type="button" className="btn btn-ghost w-full" onClick={() => onPatch({ sideAuto: sideSteps(a.frames, a.aspect, a.side, { gapM: a.gapM, limit: a.limit, startAt: here }), flips: [], adds: [], checked: false })}>이 장면부터 {a.limit}초 다시 세기</button>
      <p className="hint">발을 놓친 장면 {(auto.lost * 100).toFixed(1)}%{a.frames[fi].pts ? '' : ' · 지금 장면도 놓친 장면이에요'}</p>
      <a className="btn btn-ghost w-full" href={a.url} download={`사이드스텝_${n}번째`}>
        <Icon name="download" /> 영상을 이 기기에 저장 (확인용)
      </a>
    </section>
  )
}

/** 정확도 확인용: 앱이 센 것 · 장면을 보고 고친 것 · 사람이 센 것을 나란히 */
export function SideTries({ tries, cur, onPick, onWatch }: { tries: (SideTry & { k: number })[]; cur: number; onPick: (k: number) => void; onWatch: (k: number, v: string) => void }) {
  const [copied, setCopied] = useState(false)
  const rows = tries.map((a) => {
    const ok = a.sideAuto?.problem === null
    return { a, app: ok ? String(autoCount(a)) : '—', eye: edited(a) || a.checked ? String(eyeCount(a)) : '' }
  })
  const copy = async () => {
    const head = ['번째', '간격(cm)', '시간(초)', '시작 기준', '앱', '장면 보고 고침', '사람이 셈', '놓친 장면(%)', 'fps']
    const body = rows.map(({ a, app, eye }) => [a.k + 1, Math.round(a.gapM * 100), a.limit, a.startBy === 'beep' ? '신호음' : '움직임', app, eye, a.watch, a.sideAuto ? (a.sideAuto.lost * 100).toFixed(1) : '', Math.round(a.fps)])
    setCopied(await copyText([head, ...body].map((r) => r.join('\t')).join('\n')))
  }
  return (
    <section className="card space-y-2">
      <p className="card-title">잰 횟수 비교</p>
      <div className="overflow-x-auto">
        <table className="w-full text-[0.95rem] tabular-nums">
          <thead>
            <tr className="text-left text-ink-2"><th className="py-1">번째</th><th>앱</th><th>장면 보고 고침</th><th>사람이 셈</th></tr>
          </thead>
          <tbody>
            {rows.map(({ a, app, eye }) => (
              <tr key={a.id} className={`border-t border-line ${a.k === cur ? 'bg-fill' : ''}`}>
                <td className="py-1.5"><button type="button" className="font-bold underline" onClick={() => onPick(a.k)}>{a.k + 1}번째</button></td>
                <td>{app}</td>
                <td>{eye || '—'}</td>
                <td><input className="field w-20" inputMode="numeric" aria-label={`${a.k + 1}번째 사람이 센 횟수`} value={a.watch} onChange={(e) => onWatch(a.k, e.target.value)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">옆에서 직접 센 횟수를 적으면 앱이 얼마나 맞는지 볼 수 있어요. 이 표도 화면을 나가면 지워져요.</p>
      <button type="button" className="btn btn-ghost w-full" onClick={() => void copy()}><Icon name="copy" /> {copied ? '복사했어요' : '표 복사 (구글 시트에 붙여넣기)'}</button>
    </section>
  )
}
