import { Link } from 'react-router-dom'
import { ddayText, type Dday } from '../../lib/dash'
import { shortDateLabel } from '../../lib/dates'

const TONE: Record<Dday['kind'], string> = {
  work: 'text-brand',
  exam: 'text-caution',
  off: 'text-danger',
  school: 'text-ink',
  class: 'text-ok',
}

/** 홈 D-day: 스쿨보드풍 깨끗한 흰 카드 + 포인트 숫자 */
export default function DdayTile({ list }: { list: Dday[] }) {
  const main = list[0]
  if (!main)
    return (
      <Link to="/work/calendar" className="dash-tile flex flex-col items-center justify-center bg-white text-center transition-colors hover:border-brand/40">
        <p className="text-[1.45rem] leading-none font-black text-ink-3">D-day</p>
        <p className="mt-1.5 text-[0.78rem] font-semibold text-ink-3">업무 달력 · 학사일정을 넣으면 여기에 떠요</p>
      </Link>
    )
  return (
    <Link to="/work/calendar" className="dash-tile flex flex-col items-center justify-center bg-white text-center transition-colors hover:border-brand/40" aria-label={`${main.title} ${ddayText(main.days)}`}>
      <p className={`text-[1.95rem] leading-none font-black tracking-tight tabular-nums xl:text-[2.2rem] ${TONE[main.kind]}`}>{ddayText(main.days)}</p>
      <p className="mt-1 line-clamp-2 max-w-full text-[0.94rem] leading-snug font-extrabold text-ink">{main.title}</p>
      <p className="text-[0.76rem] font-bold text-ink-3">{shortDateLabel(main.date)}</p>
      {list.length > 1 && (
        <p className="mt-1 hidden max-w-full truncate text-[0.72rem] font-semibold text-ink-3 xl:block">
          {list
            .slice(1, 3)
            .map((d) => `${ddayText(d.days)} ${d.title}`)
            .join(' · ')}
        </p>
      )}
    </Link>
  )
}
