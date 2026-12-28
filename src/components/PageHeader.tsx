import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCrumb } from './BottomNav'

/** 화면 제목 줄. 스크롤해도 위에 붙어 있고, 뒤 배경이 살짝 비친다. */
export default function PageHeader({ title, sub, back, right, wide }: { title: ReactNode; sub?: ReactNode; back?: boolean; right?: ReactNode; wide?: boolean | 'xl' | 'full' }) {
  const navigate = useNavigate()
  // PC: 제목 위 위치 표시 (‘수업 › 종목 수업자료’). 마지막이 제목과 같으면 큰 메뉴만
  const crumb = useCrumb()
  const trail = crumb.length > 0 && crumb[crumb.length - 1] === title ? crumb.slice(0, -1) : crumb
  return (
    <header className={`print:hidden sticky top-0 z-20 mb-2 border-b border-line/70 bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur-md ${wide === 'full' ? 'lg:static lg:mb-0' : 'lg:top-14 lg:mb-4'}`}>
      <div className={`page flex min-h-[56px] items-center gap-1.5 py-2 ${wide === 'full' ? 'lg:max-w-none' : wide === 'xl' ? 'lg:max-w-[72rem]' : wide ? 'lg:max-w-[64rem]' : ''}`}>
        {back && (
          <button type="button" className="btn btn-ghost -ml-2 px-2" aria-label="뒤로" onClick={() => navigate(-1)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}
        <div className="min-w-0 flex-1">
          {trail.length > 0 && <p className="hidden truncate text-[0.74rem] font-semibold text-ink-3 lg:block">{trail.join(' › ')}</p>}
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            {/* 긴 제목(평가 · 진도표 이름)은 잘라 '…'로 숨기지 않고 두 줄까지 보여 준다 */}
            <h1 className="line-clamp-2 text-[1.25rem] leading-tight font-extrabold tracking-tight text-ink [word-break:normal] lg:text-[1.35rem]">{title}</h1>
            {sub && <p className="truncate text-[0.84rem] font-medium text-ink-3">{sub}</p>}
          </div>
        </div>
        {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
      </div>
    </header>
  )
}
