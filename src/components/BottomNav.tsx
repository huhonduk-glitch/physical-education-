import { useEffect, useState, type ReactNode } from 'react'
import { BrandLine } from './Brand'
import { Link, useLocation } from 'react-router-dom'
import { NAV, activeItem, linkTarget, sectionOf, visibleGroups, visibleSections, type NavGroup } from '../lib/nav'
import { useGroups } from '../state/useGroups'
import { useFolded, useSideOpen } from '../state/sidebar'
import { useApp } from '../state/AppContext'
import { NEW_LABEL, useNewMarks } from '../state/useNewMarks'
import Icon from './Icon'
import MenuSearch, { MENU_SEARCH_EVENT } from './MenuSearch'

/**
 * 큰 메뉴 (CLAUDE.md 6-12, 메뉴 표 src/lib/nav.ts): 홈 · 수업 · PAPS · 평가 · 업무 · 설정.
 * - 폰 · 태블릿: 화면 맨 아래 탭 6개 → 누르면 그 큰 메뉴 화면(하위 기능 칸)
 * - PC(1024px 이상, 2026-11-05 교사 선택): 맨 위 가로 메뉴에 큰 메뉴, 왼쪽에는 지금 큰 메뉴의 하위 메뉴만(홈은 없음),
 *   제목 위에 '수업 › 종목 수업자료' 위치 표시(PageHeader). 교사가 만드는 다른 앱 · 파이스와 같은 방식
 * 끈 기능은 숨긴다(자료는 그대로).
 */
export default function BottomNav() {
  const { settings } = useApp()
  const { pathname, search } = useLocation()
  const sections = visibleSections(settings.features)
  const current = sectionOf(pathname)
  const sec = NAV.find((s) => s.id === current)!
  const groups = useSideGroups(sec.id)
  const item = activeItem(pathname, search, groups.flatMap((g) => g.items))
  const [open, setOpen] = useSideOpen()
  const [folded, toggleFold] = useFolded()
  // 새 기능 점: 업데이트 소식의 화면 주소. 지금 화면은 본 것으로 표시
  const fresh = useNewMarks(pathname)
  // 메뉴 찾기 (2026-11-25): PC 위 메뉴 버튼 · 홈 돋보기 · Ctrl+K
  const [finding, setFinding] = useState(false)
  useEffect(() => {
    const open = () => setFinding(true)
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setFinding(true)
      }
    }
    window.addEventListener(MENU_SEARCH_EVENT, open)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(MENU_SEARCH_EVENT, open)
      window.removeEventListener('keydown', onKey)
    }
  }, [])
  const sectionFresh = (s: (typeof NAV)[number]) => fresh.size > 0 && visibleGroups(s, settings.features).some((g) => g.items.some((i) => fresh.has(i.to)))

  return (
    <>
      {/* 폰: 아래 탭 */}
      <nav aria-label="주요 화면" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md print:hidden lg:hidden">
        <ul className="mx-auto flex max-w-3xl">
          {sections.map((s) => {
            const active = current === s.id
            return (
              <li key={s.id} className="flex-1">
                <Link
                  to={s.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[62px] flex-col items-center justify-center gap-1 text-[0.72rem] font-bold transition-colors ${active ? 'text-ink' : 'text-ink-3'}`}
                >
                  <span className="relative">
                    <Icon name={s.icon} size={25} strokeWidth={active ? 2.5 : 2} className={active ? 'text-brand' : ''} />
                    {sectionFresh(s) && <i className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-danger" aria-label="새 기능" />}
                  </span>
                  {s.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* PC: 맨 위 가로 메뉴 (스쿨보드풍 슬림 탑바 + pill 탭) */}
      <nav aria-label="주요 화면" className="fixed inset-x-0 top-0 z-30 hidden h-14 items-center gap-4 border-b border-line bg-white/95 px-4 backdrop-blur-md print:hidden lg:flex">
        {groups.length > 0 && (
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-fill hover:text-ink"
            aria-label={open ? '왼쪽 메뉴 접기' : '왼쪽 메뉴 펼치기'}
            aria-expanded={open}
            title={open ? '왼쪽 메뉴 접기 (본문 넓게)' : '왼쪽 메뉴 펼치기'}
            onClick={() => setOpen(!open)}
          >
            <Icon name="list" size={20} />
          </button>
        )}
        <Link to="/" className="mr-2 flex shrink-0 items-center gap-2">
          <BrandLine />
        </Link>
        <ul className="flex items-center gap-1">
          {sections.map((s) => {
            const active = current === s.id
            return (
              <li key={s.id}>
                <Link
                  to={s.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-[0.92rem] font-bold transition-colors ${active ? 'bg-brand-light text-brand' : 'text-ink-2 hover:bg-fill hover:text-ink'}`}
                >
                  <Icon name={s.icon} size={16} strokeWidth={active ? 2.4 : 2} className={active ? 'text-brand' : 'text-ink-3'} />
                  <span className="relative">
                    {s.label}
                    {sectionFresh(s) && <i className="absolute -top-0.5 -right-2 h-1.5 w-1.5 rounded-full bg-danger" aria-label="새 기능" />}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
        <button
          type="button"
          className="ml-auto flex h-9 min-w-[11.5rem] items-center gap-2 rounded-lg border border-line bg-bg px-3 text-sm font-semibold text-ink-3 transition-colors hover:border-ink-3/40 hover:text-ink-2"
          onClick={() => setFinding(true)}
          title="메뉴 찾기 (Ctrl + K)"
        >
          <Icon name="search" size={16} />
          <span className="flex-1 text-left">메뉴 찾기</span>
          <kbd className="rounded border border-line bg-white px-1.5 py-0.5 text-[0.7rem] font-bold text-ink-3">Ctrl K</kbd>
        </button>
        {settings.schoolName && <span className="max-w-[10rem] truncate text-xs font-bold text-ink-3">{settings.schoolName}</span>}
      </nav>
      {finding && <MenuSearch onClose={() => setFinding(false)} />}

      {/* PC: 왼쪽 하위 메뉴 — 무지개 색을 빼고 깔끔한 슬레이트 톤 + 활성 항목만 브랜드 틴트 */}
      {groups.length > 0 && open && (
        <aside aria-label={`${sec.label} 메뉴`} className="fixed top-14 bottom-0 left-0 z-20 hidden w-56 overflow-y-auto border-r border-line bg-white px-2.5 py-4 print:hidden lg:block">
          <Link to={sec.to} className="mb-3 flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-extrabold tracking-wide text-ink-3 transition-colors hover:bg-fill hover:text-ink">
            <span>{sec.label} 전체 보기</span>
            <Icon name="chevronRight" size={14} />
          </Link>
          {groups.map((g) => {
            const key = `${sec.id}/${g.title}`
            // 업무별 묶음(compact)은 지금 보는 업무만 펼친다 — 누르면 펼침/접힘. 다른 묶음은 접어 둔 것만 접힘
            const here = g.items.includes(item!)
            const shut = g.compact ? !(here || folded.has(key)) : folded.has(key) && !here
            if (g.solo && g.items.length === 1) {
              const i = g.items[0]
              const on = item === i
              return (
                <Link
                  key={g.title}
                  to={i.to}
                  aria-current={on ? 'page' : undefined}
                  className={`mb-2 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[0.9rem] transition-colors ${on ? 'bg-brand-light font-bold text-brand' : 'font-semibold text-ink-2 hover:bg-fill hover:text-ink'}`}
                >
                  <Icon name={g.icon} size={16} className={on ? 'text-brand' : 'text-ink-3'} />
                  <span className="flex-1 truncate">{g.title}</span>
                  {fresh.has(i.to) && <span className="rounded-full bg-danger px-1.5 py-px text-[0.62rem] font-extrabold text-white">{NEW_LABEL}</span>}
                </Link>
              )
            }
            return (
              <div key={g.title} className="mb-3">
                <button
                  type="button"
                  aria-expanded={!shut}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-[0.78rem] font-extrabold text-ink-3 transition-colors hover:bg-fill hover:text-ink-2"
                  onClick={() => toggleFold(key)}
                >
                  <Icon name={g.icon} size={14} className="shrink-0 text-ink-3" />
                  <span className="flex-1 truncate">{g.title}</span>
                  <Icon name="chevronDown" size={14} className={`text-ink-3 transition-transform ${shut ? '-rotate-90' : ''}`} />
                </button>
                {!shut && (
                  <div className="mt-0.5 space-y-0.5">
                    {g.items.map((i) => {
                      const on = item === i
                      return (
                        <Link
                          key={i.to}
                          to={i.to}
                          {...linkTarget(i.to)}
                          aria-current={on ? 'page' : undefined}
                          className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[0.9rem] transition-colors ${on ? 'bg-brand-light font-bold text-brand' : 'font-medium text-ink-2 hover:bg-fill hover:text-ink'}`}
                        >
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${on ? 'bg-brand' : 'bg-transparent'}`} aria-hidden />
                          <span className="min-w-0 flex-1 truncate">{i.label}</span>
                          {fresh.has(i.to) && <span className="shrink-0 rounded-full bg-danger px-1.5 py-px text-[0.62rem] font-extrabold text-white">{NEW_LABEL}</span>}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </aside>
      )}
    </>
  )
}

/** 내용 칸: 폰은 아래 탭만큼 띄우고, PC는 위 메뉴 · 왼쪽 하위 메뉴만큼 띄운다 */
export function ContentFrame({ children }: { children: ReactNode }) {
  const { settings } = useApp()
  const { pathname } = useLocation()
  const sec = NAV.find((s) => s.id === sectionOf(pathname))!
  const [open] = useSideOpen()
  const side = open && visibleGroups(sec, settings.features).length > 0
  return <div className={`min-h-dvh pb-[calc(72px+env(safe-area-inset-bottom))] print:p-0 lg:pt-14 lg:pb-0 ${side ? 'lg:pl-56' : ''}`}>{children}</div>
}

/** PC 제목 위 위치 표시: '수업 › 종목 수업자료' (폰에서는 숨김) */
export function useCrumb(): string[] {
  const { pathname, search } = useLocation()
  const sec = NAV.find((s) => s.id === sectionOf(pathname))!
  const groups = useSideGroups(sec.id)
  if (pathname === '/') return []
  const item = activeItem(pathname, search, groups.flatMap((g) => g.items))
  if (!item) return [sec.label]
  // 업무별 묶음은 '업무 › 학교운동부 › 나이스 할 일'처럼 업무 이름을 넣는다
  const g = groups.find((x) => x.compact && x.items.includes(item))
  return g ? [sec.label, g.title, item.label] : [sec.label, item.label]
}

/** 왼쪽 하위 메뉴 묶음: '내 수업반'은 실제 반 이름으로 채운다 */
export function useSideGroups(id: (typeof NAV)[number]['id']): NavGroup[] {
  const { settings } = useApp()
  const { groups: classes } = useGroups()
  const sec = NAV.find((s) => s.id === id)!
  return visibleGroups(sec, settings.features).map((g) =>
    g.id === 'classes' && classes && classes.length > 0
      ? { ...g, items: [...classes.map((c) => ({ to: `/groups/${c.id}`, label: c.name, icon: 'class' as const })), { to: '/groups', label: '수업반 관리', icon: 'settings' as const }] }
      : g,
  )
}
