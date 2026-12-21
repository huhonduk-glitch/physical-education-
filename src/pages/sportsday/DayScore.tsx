import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import { useWakeLock } from '../../lib/wakeLock'
import { dayStandings, EMPTY_BOARD, readPoints, readTeams, setTeams, togglePlace, type DayBoard, type DayEvent } from '../../lib/sportsDayScore'
import { useApp } from '../../state/AppContext'

/**
 * 체육대회 반 대항 점수 (2026-12-22): 반 · 종목(등수별 점수)을 정하고, 종목이 끝날 때마다 반을 등수대로 누르면 종합 순위가 바로 나온다.
 * [크게 보기] = 빔 · TV용 어두운 순위판. 반 이름만 다뤄 학생 정보 없음.
 */
export default function DayScore() {
  const { settings, updateSettings, readOnly } = useApp()
  const year = String(settings.schoolYear)
  const board = settings.sportsDay?.[year] ?? EMPTY_BOARD
  const save = (b: DayBoard) => updateSettings({ sportsDay: { ...settings.sportsDay, [year]: b } })
  const [teamText, setTeamText] = useState(board.teams.join(', '))
  const [newName, setNewName] = useState('')
  const [newPts, setNewPts] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [big, setBig] = useState(false)
  const rows = dayStandings(board)
  const top = Math.max(1, ...rows.map((r) => r.total))
  const done = board.events.filter((e) => e.places.length > 0).length

  const putEvent = (e: DayEvent) => save({ ...board, events: board.events.map((x) => (x.id === e.id ? e : x)) })
  const addEvent = () => {
    const points = readPoints(newPts)
    if (!newName.trim() || !points.length) return
    const id = `e${Date.now()}`
    save({ ...board, events: [...board.events, { id, name: newName.trim(), points, places: [] }] })
    setNewName('')
    setOpen(id)
  }

  return (
    <div className="space-y-3">
      <section className="card space-y-2">
        <p className="card-title">반 · 팀</p>
        <textarea
          className="field min-h-[72px]"
          value={teamText}
          onChange={(e) => setTeamText(e.target.value)}
          placeholder="예: 1학년 1~8반, 교사팀 (쉼표나 줄로 나눠요)"
          aria-label="반 · 팀 이름"
          disabled={readOnly}
        />
        <button type="button" className="btn btn-soft w-full" onClick={() => save(setTeams(board, readTeams(teamText)))} disabled={readOnly}>
          반 정하기 ({readTeams(teamText).length}개)
        </button>
        <p className="hint">반 이름만 넣어요. 학생 이름은 넣지 않아요.</p>
      </section>

      <section className="card space-y-2">
        <p className="card-title">종목 · 등수별 점수</p>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input className="field" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="종목 (예: 줄다리기)" aria-label="종목 이름" disabled={readOnly} />
          <input className="field" value={newPts} onChange={(e) => setNewPts(e.target.value)} placeholder="1위부터 점수 (예: 100, 70, 40, 20)" aria-label="등수별 점수" inputMode="numeric" disabled={readOnly} />
          <button type="button" className="btn btn-primary" onClick={addEvent} disabled={readOnly || !newName.trim() || !readPoints(newPts).length}>
            <Icon name="plus" /> 종목 더하기
          </button>
        </div>
        <p className="hint">등수별 점수는 학교 체육대회 계획대로 넣어요(정해진 기준은 없어요). 종목마다 달라도 돼요.</p>
        {board.events.length === 0 && <p className="hint">아직 종목이 없어요.</p>}
        <ul className="space-y-2">
          {board.events.map((e) => (
            <li key={e.id} className="rounded-2xl border border-line p-3">
              <button type="button" className="flex w-full items-center gap-2 text-left" onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id}>
                <span className="min-w-0 flex-1">
                  <span className="font-extrabold">{e.name}</span>
                  <span className="ml-2 text-sm text-ink-3">{e.points.join(' · ')}점</span>
                </span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${e.places.length ? 'bg-ok-light text-ok' : 'bg-fill text-ink-3'}`}>
                  {e.places.length ? `${e.places.length}위까지` : '결과 전'}
                </span>
                <Icon name={open === e.id ? 'up' : 'down'} size={18} />
              </button>
              {open === e.id && (
                <div className="mt-2 space-y-2">
                  <p className="hint">1위부터 차례로 누르세요. 다시 누르면 빠져요.</p>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${e.name} 등수`}>
                    {board.teams.map((t) => {
                      const k = e.places.indexOf(t)
                      return (
                        <button key={t} type="button" className={`btn min-h-[44px] px-3 ${k >= 0 ? 'btn-primary' : 'btn-soft'}`} onClick={() => putEvent(togglePlace(e, t))} disabled={readOnly} aria-pressed={k >= 0}>
                          {k >= 0 && <b className="mr-1 tabular-nums">{k + 1}위</b>}
                          {t}
                        </button>
                      )
                    })}
                  </div>
                  {board.teams.length === 0 && <p className="hint">먼저 위에서 반을 정해 주세요.</p>}
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-soft flex-1" onClick={() => putEvent({ ...e, places: [] })} disabled={readOnly || !e.places.length}>
                      등수 비우기
                    </button>
                    <button type="button" className="btn btn-soft flex-1 text-danger" onClick={() => save({ ...board, events: board.events.filter((x) => x.id !== e.id) })} disabled={readOnly}>
                      <Icon name="trash" /> 종목 지우기
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-2">
        <div className="flex items-center gap-2">
          <p className="card-title flex-1">종합 순위 <span className="text-sm font-semibold text-ink-3">종목 {done}/{board.events.length} 끝</span></p>
          <button type="button" className="btn btn-primary" onClick={() => setBig(true)} disabled={!rows.length}>
            <Icon name="expand" /> 크게 보기
          </button>
        </div>
        <RankList rows={rows} top={top} />
        <p className="hint">합계가 같으면 1위가 많은 반, 그다음 2위가 많은 반이 앞이에요. 다 같으면 같은 순위예요.</p>
      </section>
      {/* 여러 기기에서 같이 띄울 때만 교사가 따로 만든 앱 (2026-12-22 교사 판단 요청 → 하루 행사는 이 화면, 여러 기기는 그 앱) */}
      <p className="hint px-1">
        이 점수는 이 기기에만 있어요. 본부석 폰에서 넣고 강당 TV는 다른 기기로 띄우려면{' '}
        <a className="font-bold text-brand underline" href="https://huhonduk-glitch.github.io/sports-day-scoreboard/" target="_blank" rel="noopener noreferrer">
          체육대회 점수판 앱
        </a>
        (여러 기기에 바로 반영 · 교사 PIN)을 써요.
      </p>
      {big && <BigBoard rows={rows} top={top} done={done} all={board.events.length} onClose={() => setBig(false)} />}
    </div>
  )
}

function RankList({ rows, top, dark = false }: { rows: ReturnType<typeof dayStandings>; top: number; dark?: boolean }) {
  // 결과가 하나도 없으면 모두 '1위 0점'이 되어 헷갈리므로 순위를 비워 둔다
  const started = rows.some((r) => r.medals.some((m) => m > 0))
  return (
    <ol className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.team} className="flex items-center gap-2">
          <span className={`w-10 shrink-0 text-right font-black tabular-nums ${r.rank <= 3 ? (dark ? 'text-amber-300' : 'text-brand') : ''}`}>{started ? `${r.rank}위` : '—'}</span>
          <span className={`relative min-w-0 flex-1 overflow-hidden rounded-xl ${dark ? 'bg-white/10' : 'bg-fill'}`}>
            <span className={`absolute inset-y-0 left-0 ${dark ? 'bg-white/25' : 'bg-brand/20'}`} style={{ width: `${(r.total / top) * 100}%` }} aria-hidden />
            <span className="relative flex items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1 truncate font-bold">{r.team}</span>
              <span className="font-black tabular-nums">{r.total}점</span>
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** 빔 · TV용: 어두운 화면, 큰 글씨, 화면이 꺼지지 않게 */
function BigBoard({ rows, top, done, all, onClose }: { rows: ReturnType<typeof dayStandings>; top: number; done: number; all: number; onClose: () => void }) {
  useWakeLock(true)
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => void (document.body.style.overflow = prev)
  }, [])
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-ink text-white" role="dialog" aria-modal="true" aria-label="종합 순위 크게 보기">
      <div className="flex items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),10px)] pb-2">
        <p className="flex-1 text-2xl font-black">종합 순위 <span className="text-base font-bold text-white/60">종목 {done}/{all} 끝</span></p>
        <button type="button" className="btn min-h-[44px] bg-white/15 px-3 text-white" onClick={() => void document.documentElement.requestFullscreen?.().catch(() => {})}>
          <Icon name="expand" /> 전체 화면
        </button>
        <button type="button" className="btn min-h-[44px] bg-white/15 px-3 text-white" onClick={onClose}>
          <Icon name="close" /> 닫기
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-6 text-[clamp(1.1rem,2.6vw,2.2rem)]">
        <RankList rows={rows} top={top} dark />
      </div>
    </div>
  )
}
