/**
 * 생리 견학 직전 날짜 · 이달 횟수 계산 (여고 체육 현장용). 순수 함수.
 * 건강 정보이므로 화면 기본 노출을 피하고, 교사가 '생리'를 선택하거나 확인을 눌렀을 때만 보여 준다.
 */
import type { Absence } from '../db/types'

export interface MenstrualSummary {
  /** 이번 달(currentDate와 같은 YYYY-MM) 생리 견학 횟수 (오늘 포함) */
  monthCount: number
  /** currentDate 당일에 이미 생리 견학이 있는지 */
  alreadyToday: boolean
  /** currentDate 이전 가장 최근 생리 견학 날짜 (YYYY-MM-DD) */
  lastDate: string | null
  /** 직전 생리 견학으로부터 경과 일수 */
  daysAgo: number | null
  /** 이번 달 이미 1회 이상 있거나 20일 이내 재기록인지 */
  warnRepeat: boolean
}

function diffDays(a: string, b: string): number {
  const ta = Date.parse(`${a}T00:00:00Z`)
  const tb = Date.parse(`${b}T00:00:00Z`)
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return 0
  return Math.round((tb - ta) / 86400000)
}

export function menstrualSummary(absences: readonly Pick<Absence, 'date' | 'reason'>[], currentDate: string): MenstrualSummary {
  const mine = absences.filter((a) => a.reason === '생리')
  const ym = currentDate.slice(0, 7)
  const monthDates = new Set(mine.filter((a) => a.date.startsWith(ym)).map((a) => a.date))
  const alreadyToday = monthDates.has(currentDate)
  const before = mine
    .filter((a) => a.date < currentDate)
    .map((a) => a.date)
    .sort()
  const lastDate = before.length ? before[before.length - 1] : null
  const daysAgo = lastDate ? diffDays(lastDate, currentDate) : null
  const monthCountBeforeToday = [...monthDates].filter((d) => d !== currentDate).length
  const warnRepeat = monthCountBeforeToday >= 1 || (daysAgo !== null && daysAgo <= 20)
  return {
    monthCount: monthDates.size,
    alreadyToday,
    lastDate,
    daysAgo,
    warnRepeat,
  }
}
