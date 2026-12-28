import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { linkTarget } from '../lib/nav'
import Icon, { type IconName } from './Icon'

/**
 * 메뉴 칸 · 묶음 판 (스쿨보드풍 리디자인):
 * - 무지개 색띠 헤더와 빽빽한 격자 대신, 차분한 슬레이트 표면 + 1px 테두리 + 단일 브랜드 액센트로 시인성 극대화.
 * - GROUP_TONES는 기존 import 호환을 위해 유지한다.
 */
export const GROUP_TONES = [
  { fg: '#2563eb', bg: '#eff6ff' },
  { fg: '#0f766e', bg: '#f0fdfa' },
  { fg: '#4f46e5', bg: '#eef2ff' },
  { fg: '#b45309', bg: '#fffbeb' },
  { fg: '#334155', bg: '#f1f5f9' },
] as const
export type Tone = (typeof GROUP_TONES)[number]
export const toneOf = (i: number): Tone => GROUP_TONES[i % GROUP_TONES.length]

export function MenuTile({ to, icon, title, desc, badge }: { to: string; icon: IconName; title: string; desc?: string; badge?: string; tone?: Tone }) {
  return (
    <Link to={to} className="group card flex min-h-[88px] flex-col justify-between gap-2.5 p-4 transition-colors hover:border-brand/40 hover:bg-brand-light/25 active:scale-[0.99]">
      <span className="flex items-start justify-between gap-2">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-fill text-ink-2 transition-colors group-hover:bg-brand-light group-hover:text-brand">
          <Icon name={icon} size={18} />
        </span>
        {badge && <span className="rounded-full bg-fill px-2 py-0.5 text-xs font-bold text-ink-2">{badge}</span>}
      </span>
      <span className="min-w-0">
        <b className="line-clamp-2 block text-[0.96rem] leading-snug break-keep text-ink">{title}</b>
        {desc && <span className="mt-0.5 block truncate text-[0.82rem] text-ink-3">{desc}</span>}
      </span>
    </Link>
  )
}

/** 묶음 판: 색띠 헤더 없이 깔끔한 섹션 제목 + 독립된 카드 그리드 */
export function GroupPanel({ title, icon, count, children }: { title: string; icon: IconName; tone?: Tone; count?: number; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <header className="flex items-center gap-2 px-0.5">
        <Icon name={icon} size={16} className="shrink-0 text-ink-3" />
        <h2 className="text-[0.95rem] font-extrabold tracking-tight text-ink">{title}</h2>
        {count !== undefined && <span className="rounded-full bg-fill px-2 py-0.5 text-[0.72rem] font-bold text-ink-3 tabular-nums">{count}</span>}
      </header>
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  )
}

/** 묶음 판 안의 기능 카드 한 칸 */
export function PanelItem({ to, icon, title, desc, fresh }: { to: string; icon: IconName; title: string; desc?: string; tone?: Tone; fresh?: boolean }) {
  return (
    <Link
      to={to}
      {...linkTarget(to)}
      className="group flex min-h-[64px] items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-[var(--shadow-card)] transition-colors hover:border-brand/40 hover:bg-brand-light/25 active:bg-fill"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-fill text-ink-2 transition-colors group-hover:bg-brand-light group-hover:text-brand">
        <Icon name={icon} size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <b className="flex items-center gap-1.5 text-[0.95rem] font-bold text-ink">
          <span className="truncate">{title}</span>
          {fresh && <span className="shrink-0 rounded-full bg-danger px-1.5 py-px text-[0.62rem] font-extrabold text-white">NEW</span>}
        </b>
        {desc && <span className="mt-0.5 block truncate text-[0.82rem] text-ink-3">{desc}</span>}
      </span>
      <Icon name="chevronRight" size={16} className="shrink-0 text-ink-3/70 transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
    </Link>
  )
}

/**
 * 업무 하나 카드: 깔끔한 흰 카드 + 단정한 중립 칩 (첫 항목 '흐름도'만 은은한 브랜드 틴트)
 */
export function ChipPanel({
  title,
  icon,
  desc,
  items,
  fresh,
}: {
  title: string
  icon: IconName
  tone?: Tone
  desc?: string
  items: { to: string; label: string }[]
  fresh?: (to: string) => boolean
}) {
  return (
    <section className="flex flex-col justify-between rounded-2xl border border-line bg-white p-4 shadow-[var(--shadow-card)]">
      <Link to={items[0]?.to ?? '#'} className="group flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-light text-brand">
          <Icon name={icon} size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-[0.98rem] font-extrabold text-ink transition-colors group-hover:text-brand">{title}</b>
          {desc && <span className="mt-0.5 block truncate text-[0.82rem] text-ink-3">{desc}</span>}
        </span>
        <Icon name="chevronRight" size={16} className="mt-1 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
      </Link>
      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line/70 pt-3">
        {items.map((i, k) => (
          <Link
            key={i.to}
            to={i.to}
            className={`relative rounded-lg px-2.5 py-1.5 text-[0.84rem] font-bold transition-colors ${
              k === 0
                ? 'border border-brand/25 bg-brand-light text-brand hover:bg-brand hover:text-white'
                : 'bg-fill text-ink-2 hover:bg-fill-2 hover:text-ink'
            }`}
          >
            {i.label}
            {fresh?.(i.to) && <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-danger ring-2 ring-white" aria-label="새 기능" />}
          </Link>
        ))}
      </div>
    </section>
  )
}

/** 화면의 주된 일 하나 (꽉 찬 파란 카드). 한 화면에 하나만 */
export function HeroLink({ to, icon, title, desc }: { to: string; icon: IconName; title: string; desc?: string }) {
  return (
    <Link to={to} className="flex min-h-[84px] items-center gap-3.5 rounded-2xl bg-brand p-4 text-white shadow-[var(--shadow-float)] transition-colors hover:bg-brand-dark active:scale-[0.99]">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15">
        <Icon name={icon} size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[1.08rem]">{title}</b>
        {desc && <span className="block truncate text-[0.84rem] font-medium text-white/85">{desc}</span>}
      </span>
      <Icon name="chevronRight" size={18} />
    </Link>
  )
}

/** 묶음 제목 (작은 회색 글자). 위에 설명 칸을 따로 달지 않는다 */
export function GroupTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="px-0.5 pt-2 text-xs font-extrabold tracking-wide text-ink-3">{children}</h2>
}
