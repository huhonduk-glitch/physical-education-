import { Link } from 'react-router-dom'
import HubStats from '../components/HubStats'
import Icon from '../components/Icon'
import { ChipPanel, GroupPanel, PanelItem } from '../components/MenuTile'
import PageHeader from '../components/PageHeader'
import { GROUP_COLORS, SEMESTER_LABEL } from '../lib/groups'
import { featureOn } from '../lib/features'
import { NAV, visibleGroups, type SectionId } from '../lib/nav'
import { useApp } from '../state/AppContext'
import { useGroups } from '../state/useGroups'
import { useNewMarks } from '../state/useNewMarks'

const SUB: Partial<Record<SectionId, string>> = {
  class: '수업반 누가기록 · 수업 자료 · 현장 도구',
  eval: '수행평가 채점 · 교과 세특 작성 · 근거 모아보기',
  work: '연간 체육 업무 흐름도 · 행정 · 예산 · 공유 공간',
}

/**
 * 큰 메뉴 화면 (스쿨보드풍 정돈된 워크스페이스 허브):
 * 상단 통합 요약 스트립 + 깔끔한 섹션 헤더 + 독립 카드 그리드.
 */
export default function SectionHubPage({ section }: { section: SectionId }) {
  const { settings } = useApp()
  const s = NAV.find((x) => x.id === section)!
  const groups = visibleGroups(s, settings.features)
  const fresh = useNewMarks()
  const showClasses = section === 'class' && featureOn(settings.features, 'records')
  // 수업 화면은 '수업반' 묶음 대신 반 카드를 바로 보여 준다
  const rest = showClasses ? groups.filter((g) => g.id !== 'classes') : groups
  const compactGroups = rest.filter((g) => g.compact)
  const normalGroups = rest.filter((g) => !g.compact)

  return (
    <>
      <PageHeader title={s.label} sub={SUB[section]} wide="xl" />
      <div className="page space-y-6 pb-8 lg:max-w-[72rem]">
        <HubStats section={section} />
        {showClasses && <MyClasses />}
        {compactGroups.length > 0 && (
          <section className="space-y-2.5">
            <header className="flex items-center gap-2 px-0.5">
              <Icon name="layers" size={16} className="shrink-0 text-ink-3" />
              <h2 className="text-[0.95rem] font-extrabold tracking-tight text-ink">주요 체육 업무</h2>
              <span className="rounded-full bg-fill px-2 py-0.5 text-[0.72rem] font-bold text-ink-3 tabular-nums">{compactGroups.length}</span>
            </header>
            <div className="grid gap-3 md:grid-cols-2">
              {compactGroups.map((g) => (
                <ChipPanel key={g.title} title={g.title} icon={g.icon} desc={g.desc} items={g.items} fresh={(to) => fresh.has(to)} />
              ))}
            </div>
          </section>
        )}
        {/* 폰: 큰 카드. PC: 왼쪽 메뉴에 같은 항목이 있어 묶음별 글자 링크 한 판으로만 */}
        {normalGroups.map((g) => (
          <div key={g.title} className="lg:hidden">
            <GroupPanel title={g.title} icon={g.icon} count={g.items.length}>
              {g.items.map((i) => (
                <PanelItem key={i.to} to={i.to} icon={i.icon} title={i.label} desc={i.desc} fresh={fresh.has(i.to)} />
              ))}
            </GroupPanel>
          </div>
        ))}
        {normalGroups.length > 0 && (
          <section className="card hidden gap-x-8 gap-y-5 lg:grid lg:grid-cols-3 xl:grid-cols-4" aria-label="바로가기">
            {normalGroups.map((g) => (
              <div key={g.title} className="min-w-0">
                <p className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold text-ink-3">
                  <Icon name={g.icon} size={15} /> {g.title}
                </p>
                <ul>
                  {g.items.map((i) => (
                    <li key={i.to}>
                      <Link to={i.to} className="flex min-h-[38px] items-center gap-1.5 rounded-lg px-1.5 font-bold text-ink hover:bg-fill hover:text-brand">
                        <span className="truncate">{i.label}</span>
                        {fresh.has(i.to) && <span className="shrink-0 rounded-full bg-danger px-1.5 py-px text-[0.62rem] font-extrabold text-white">NEW</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}
        {rest.length === 0 && !showClasses && <p className="card hint">이 메뉴의 기능을 모두 꺼 두었어요. [설정 → 기능 고르기]에서 켤 수 있어요.</p>}
      </div>
    </>
  )
}

/** 내 수업반: 누르면 바로 누가기록 (왼쪽 얇은 컬러 바 + 단정한 흰 카드) */
function MyClasses() {
  const { groups, membersOf } = useGroups()
  if (!groups) return null
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <Icon name="class" size={16} className="text-ink-3" />
          <h2 className="text-[0.95rem] font-extrabold tracking-tight text-ink">내 수업반</h2>
          <span className="rounded-full bg-fill px-2 py-0.5 text-[0.72rem] font-bold text-ink-3 tabular-nums">{groups.length}</span>
        </div>
        <div className="flex items-center gap-3 text-xs font-bold text-ink-3">
          <Link to="/weekly" className="hover:text-brand">
            이번 주 요약
          </Link>
          <Link to="/attend/neis" className="hover:text-brand">
            나이스 출결
          </Link>
          <Link to="/groups" className="text-brand hover:underline">
            수업반 관리 ›
          </Link>
        </div>
      </div>
      {groups.length === 0 ? (
        <Link to="/groups" className="card flex min-h-[64px] items-center gap-3 transition-colors hover:border-brand/40">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-light text-brand">
            <Icon name="plus" size={18} />
          </span>
          <span className="flex-1">
            <b className="block text-[0.95rem]">수업반 만들기</b>
            <span className="hint">명렬에서 내가 수업하는 반을 골라 추가하세요</span>
          </span>
          <Icon name="chevronRight" size={16} className="text-ink-3" />
        </Link>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-4">
          {groups.map((g) => {
            const c = GROUP_COLORS[g.color] ?? GROUP_COLORS.blue
            return (
              <Link
                key={g.id}
                to={`/groups/${g.id}`}
                className="group relative flex min-h-[82px] flex-col justify-between gap-1.5 overflow-hidden rounded-xl border border-line bg-white py-3 pr-3.5 pl-4 shadow-[var(--shadow-card)] transition-colors hover:border-brand/40 hover:bg-brand-light/20 active:scale-[0.99]"
              >
                <span className="absolute inset-y-0 left-0 w-1" style={{ background: c.fg }} aria-hidden />
                <span className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-[0.74rem] font-bold text-ink-3">
                    {g.kind === 'elective' ? '수강반' : '학적반'} · {SEMESTER_LABEL[g.semester]}
                  </span>
                  <span className="shrink-0 text-[0.74rem] font-bold text-ink-3 tabular-nums">{membersOf(g).length}명</span>
                </span>
                <b className="line-clamp-2 text-[0.98rem] leading-snug font-extrabold text-ink transition-colors group-hover:text-brand">{g.name}</b>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
