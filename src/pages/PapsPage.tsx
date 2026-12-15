import { Link } from 'react-router-dom'
import Collapse from '../components/Collapse'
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
      <div className="page space-y-4 pb-8">
        {classes.length === 0 ? (
          <div className="card text-center">
            <p className="card-title">먼저 학생 명렬을 올려 주세요</p>
          </div>
        ) : (
          <>
            <ClassPicker classes={classes} mine={mine} value={cls} onChange={setCls} />
            {cls && <RoundBar rounds={pc.rounds} readOnly={readOnly} />}

            {noConfig ? (
              <Link to={`/paps/setup${q}`} className="card flex items-center gap-3 border-brand/30 bg-brand-light">
                <Icon name="settings" className="text-brand" />
                <span className="flex-1 font-bold text-brand">이 반의 측정 종목을 먼저 정해 주세요</span>
                <Icon name="chevronRight" className="text-brand" />
              </Link>
            ) : (
              <section className="card overflow-hidden p-0">
                <div className="space-y-2 border-b border-line px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="card-title flex-1">
                      측정 {done}/{pc.students.length - excluded}명
                      <span className="ml-2 text-sm font-bold text-ink-3">
                        {notYet > 0 && `미측정 ${notYet}`}
                        {notYet > 0 && excluded > 0 && ' · '}
                        {excluded > 0 && `제외 ${excluded}`}
                      </span>
                    </p>
                    <ReadinessBadge missing={ready.missing} bad={ready.bad} />
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-fill-2">
                    <div className="h-full rounded-full bg-ok transition-[width]" style={{ width: `${pc.students.length ? (done / (pc.students.length - excluded || 1)) * 100 : 0}%` }} />
                  </div>
                </div>
                {groups.map((g) => {
                  const filled = pc.students.filter((s) => !pc.excluded.has(s.id) && g.cells.every((c) => pc.values.get(s.id)?.has(cellId(c)))).length
                  const total = pc.students.length - excluded
                  const label = g.key === 'bmi' ? '체질량지수 (신장·체중)' : g.key === 'pushUp' ? eventName(standards, 'pushUp') : MEASURE_LABEL[g.key]
                  return (
                    <Link key={g.key} to={`/paps/input/${g.key}${q}`} className="list-row hover:bg-fill">
                      <span className="flex-1">
                        <span className="font-bold text-ink">{label}</span>
                        <span className="hint ml-2">{standards.events[g.key as EventId]?.factor ?? (g.key === 'bmi' ? '비만' : '')}</span>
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

            {/* 측정이 끝나면 할 일 두 가지만 크게 */}
            <div className="grid grid-cols-2 gap-2.5">
              <Link to={`/paps/stats${q}`} className="btn btn-primary min-h-[56px]">
                <Icon name="paps" /> 결과 · 그래프
              </Link>
              <Link to={`/paps/export${q}`} className="btn btn-soft min-h-[56px]">
                <Icon name="download" /> 나이스 파일 받기
              </Link>
            </div>

            {/* PC는 왼쪽 메뉴에 같은 항목이 있어 폰에서만 보인다 */}
            <section className="card overflow-hidden p-0 lg:hidden">
              {(
                [
                  ['/paps/paste', 'clipboard', '붙여넣기 입력'],
                  ['/timer?tab=paps&aid=shuttle', 'flag', '왕복오래달리기'],
                  ['/timer?tab=paps', 'volume', 'PAPS 신호음'],
                  ['/paps/results', 'paps', '결과 · 등급 표'],
                  ['/paps/king', 'medal', '체력왕 선발'],
                  ['/paps/codes', 'grid', '튼튼몬 연동 코드'],
                ] as [string, IconName, string][]
              ).map(([to, icon, t]) => (
                <Link key={to} to={to.includes('?') ? to : `${to}${q}`} className="list-row hover:bg-fill">
                  <Icon name={icon} size={18} className="text-ink-3" />
                  <span className="flex-1 font-bold text-ink">{t}</span>
                  <Icon name="chevronRight" size={16} className="text-ink-3" />
                </Link>
              ))}
            </section>

            <Collapse title="나이스 PAPS 양식 받는 곳" sub={pc.usingTemplate ? '등록한 나이스 양식 기준으로 보고 있어요' : '양식을 [설정]에서 등록하면 칸이 양식과 똑같아져요'}>
              <NeisGuide kind="paps" />
            </Collapse>
          </>
        )}
      </div>
    </>
  )
}
