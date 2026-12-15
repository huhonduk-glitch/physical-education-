import { Link } from 'react-router-dom'
import ClassPicker, { classKeyStr } from '../components/ClassPicker'
import Icon, { type IconName } from '../components/Icon'
import NeisGuide from '../components/NeisGuide'
import PageHeader from '../components/PageHeader'
import { MEASURE_LABEL } from '../lib/neisHeaderParser'
import { cellId } from '../lib/papsLayout'
import { eventName, type EventId } from '../lib/paps'
import { useApp } from '../state/AppContext'
import { usePapsClass } from '../state/usePapsClass'
import { ReadinessBadge, measureGroups, useReadiness, usePapsClassKey } from './paps/common'
import RoundBar from './paps/RoundBar'

/** PAPS 탭 첫 화면: 반 고르기 · 업로드 준비 상태 · 진행률 · 종목별 입력 (CLAUDE.md 4-5) */
export default function PapsPage() {
  const { standards, readOnly } = useApp()
  const { classes, mine, cls, setCls } = usePapsClassKey()
  const pc = usePapsClass(cls)
  const ready = useReadiness(pc)
  const q = cls ? `?c=${classKeyStr(cls)}` : ''
  const groups = measureGroups(pc.cells)
  const noConfig = !pc.usingTemplate && Object.keys(pc.selected).length === 0

  const done = pc.students.filter((s) => !pc.excluded.has(s.id) && !ready.issues.some((i) => i.studentId === s.id && i.kind === 'missing')).length
  const excluded = pc.excluded.size
  const notYet = pc.students.length - done - excluded

  return (
    <>
      <PageHeader
        wide="xl"
        title="PAPS"
        sub="체력 측정 · 등급 산출 · 나이스 일괄업로드"
        right={
          <div className="flex items-center gap-2">
            <Link to="/paps/flow" className="btn btn-soft hidden text-sm sm:inline-flex">
              업무 흐름
            </Link>
            <Link to={`/paps/setup${q}`} className="btn btn-soft" aria-label="측정 설정">
              <Icon name="settings" size={18} /> 설정
            </Link>
          </div>
        }
      />
      <div className="page lg:max-w-[72rem] space-y-4 pb-8">
        {classes.length === 0 ? (
          <div className="card text-center">
            <p className="card-title">먼저 학생 명렬을 올려 주세요</p>
          </div>
        ) : (
          <>
            <ClassPicker classes={classes} mine={mine} value={cls} onChange={setCls} />
            {cls && <RoundBar rounds={pc.rounds} readOnly={readOnly} />}

            <div className="space-y-4 lg:grid lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-5 lg:space-y-0">
              <div className="space-y-4">
                <section className="card space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="card-title">나이스 업로드 준비</p>
                    <ReadinessBadge missing={ready.missing} bad={ready.bad} />
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line bg-bg text-center">
                    {[
                      { l: '측정 완료', n: done, c: 'text-ok' },
                      { l: '미측정', n: notYet, c: 'text-caution' },
                      { l: '측정 제외', n: excluded, c: 'text-ink-3' },
                    ].map((x) => (
                      <div key={x.l} className="py-2.5">
                        <p className={`text-xl font-black tabular-nums ${x.c}`}>{x.n}</p>
                        <p className="text-xs font-bold text-ink-3">{x.l}</p>
                      </div>
                    ))}
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-fill-2">
                    <div className="h-full rounded-full bg-ok transition-[width]" style={{ width: `${pc.students.length ? (done / (pc.students.length - excluded || 1)) * 100 : 0}%` }} />
                  </div>
                  <p className="hint">{pc.usingTemplate ? '등록한 나이스 양식 기준이에요.' : '나이스 양식을 아직 등록하지 않았어요. [설정]에서 등록하면 칸이 양식과 똑같아져요.'}</p>
                </section>

                {noConfig ? (
                  <Link to={`/paps/setup${q}`} className="card flex items-center gap-3 border-brand/30 bg-brand-light">
                    <Icon name="settings" className="text-brand" />
                    <span className="flex-1 font-bold text-brand">이 반의 측정 종목을 먼저 정해 주세요</span>
                    <Icon name="chevronRight" className="text-brand" />
                  </Link>
                ) : (
                  <section className="card overflow-hidden p-0">
                    <p className="card-title border-b border-line px-4 py-3">종목별 입력</p>
                    {groups.map((g) => {
                      const filled = pc.students.filter((s) => !pc.excluded.has(s.id) && g.cells.every((c) => pc.values.get(s.id)?.has(cellId(c)))).length
                      const total = pc.students.length - excluded
                      const label = g.key === 'bmi' ? '체질량지수 (신장·체중)' : g.key === 'pushUp' ? eventName(standards, 'pushUp') : MEASURE_LABEL[g.key]
                      return (
                        <Link key={g.key} to={`/paps/input/${g.key}${q}`} className="list-row hover:bg-fill">
                          <span className="flex-1">
                            <span className="block font-bold text-ink">{label}</span>
                            <span className="hint">
                              {g.cells.length}칸 · {standards.events[g.key as EventId]?.factor ?? (g.key === 'bmi' ? '비만' : '')}
                            </span>
                          </span>
                          <span className={`badge ${filled === total && total > 0 ? 'bg-ok-light text-ok' : 'bg-fill text-ink-2'}`}>
                            {filled}/{total}
                          </span>
                          <Icon name="chevronRight" size={16} className="text-ink-3" />
                        </Link>
                      )
                    })}
                  </section>
                )}
              </div>

              <div className="space-y-4">
                {/* 반 결과를 자동으로 그래프·통계로 (B-4) */}
                <Link to={`/paps/stats${q}`} className="flex min-h-[76px] items-center gap-3.5 rounded-2xl bg-brand p-4 text-white shadow-[var(--shadow-float)] transition-colors hover:bg-brand-dark active:scale-[0.99]">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15">
                    <Icon name="paps" size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-[1.05rem]">PAPS 통계 · 그래프</b>
                    <span className="text-xs font-medium text-white/85">등급 분포 · 요인별 평균 · 회차별 변화</span>
                  </span>
                  <Icon name="chevronRight" size={18} />
                </Link>

                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      ['/paps/paste', 'clipboard', '붙여넣기 입력', '엑셀에서 복사한 기록'],
                      ['/timer?tab=paps&aid=shuttle', 'flag', '왕복오래달리기', '신호마다 한 번 누르기'],
                      ['/timer?tab=paps', 'volume', 'PAPS 신호음', '윗몸말아올리기 · 스텝'],
                      ['/paps/results', 'paps', '결과 · 등급', '종합점수와 등급'],
                      ['/paps/export', 'download', '나이스 내보내기', '업로드 파일 만들기'],
                      ['/paps/setup', 'settings', '측정 설정', '종목 · 나이스 양식'],
                      ['/paps/codes', 'grid', '튼튼몬 연동 코드', '학생별 코드 · QR 쪽지'],
                      ['/paps/king', 'medal', '체력왕 선발', '종목별 최고 기록 순위'],
                    ] as [string, IconName, string, string][]
                  ).map(([to, icon, t, d]) => (
                    <Link key={to} to={to.includes('?') ? to : `${to}${q}`} className="group card flex flex-col gap-2 p-3.5 transition-colors hover:border-brand/40 hover:bg-brand-light/20 active:scale-[0.99]">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-fill text-ink-2 transition-colors group-hover:bg-brand-light group-hover:text-brand">
                        <Icon name={icon} size={18} />
                      </span>
                      <span className="text-[0.94rem] font-bold text-ink">{t}</span>
                      <span className="hint -mt-1 truncate text-[0.78rem]">{d}</span>
                    </Link>
                  ))}
                </div>
                <NeisGuide kind="paps" />
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}
