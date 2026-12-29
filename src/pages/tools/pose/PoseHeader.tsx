import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../../components/Icon'
import PageHeader from '../../../components/PageHeader'
import { STANDALONE } from '../../../lib/standalone'

/** 자세 분석 · 기록 측정 화면 머리. 따로 연 페이지(/motion/)는 앱 메뉴(학생 자료를 읽음)가 없으니 간단한 머리만 */
export default function PoseHeader({ title, sub, right, home }: { title: string; sub: string; right?: ReactNode; home?: boolean | string }) {
  if (!STANDALONE) return <PageHeader title={title} sub={sub} back right={right} />
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <div className="page flex items-center gap-2 py-3">
        {home && (
          <Link to={home === true ? '/' : home} className="btn btn-ghost -ml-2 px-2" aria-label={home === true ? '자세 분석으로' : '목록으로'}>
            <Icon name="chevronLeft" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.35rem] font-extrabold">{title}</h1>
          <p className="truncate text-sm text-ink-2">{sub} · PE LOG</p>
        </div>
        {right}
      </div>
    </header>
  )
}
