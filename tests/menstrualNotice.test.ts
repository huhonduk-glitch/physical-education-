import { describe, expect, it } from 'vitest'
import { menstrualSummary } from '../src/lib/menstrualNotice'

describe('생리 견학 직전일 · 이달 횟수 계산', () => {
  it('이전 기록이 없으면 경고 없음', () => {
    expect(menstrualSummary([], '2026-05-15')).toEqual({
      monthCount: 0,
      alreadyToday: false,
      lastDate: null,
      daysAgo: null,
      warnRepeat: false,
    })
  })

  it('다른 사유(부상·질병)는 제외하고 생리만 계산', () => {
    const res = menstrualSummary(
      [
        { date: '2026-05-10', reason: '부상' },
        { date: '2026-05-12', reason: '질병' },
        { date: '2026-04-10', reason: '생리' },
      ],
      '2026-05-15',
    )
    expect(res).toEqual({
      monthCount: 0,
      alreadyToday: false,
      lastDate: '2026-04-10',
      daysAgo: 35,
      warnRepeat: false,
    })
  })

  it('20일 이내 재기록이면 warnRepeat=true', () => {
    const res = menstrualSummary([{ date: '2026-04-30', reason: '생리' }], '2026-05-15')
    expect(res.lastDate).toBe('2026-04-30')
    expect(res.daysAgo).toBe(15)
    expect(res.monthCount).toBe(0)
    expect(res.warnRepeat).toBe(true)
  })

  it('이번 달 이미 1회 기록이 있으면 20일 넘어도 warnRepeat=true', () => {
    const res = menstrualSummary([{ date: '2026-05-01', reason: '생리' }], '2026-05-25')
    expect(res.monthCount).toBe(1)
    expect(res.daysAgo).toBe(24)
    expect(res.warnRepeat).toBe(true)
  })

  it('오늘 이미 생리 견학이 기록돼 있으면 alreadyToday=true', () => {
    const res = menstrualSummary(
      [
        { date: '2026-04-14', reason: '생리' },
        { date: '2026-05-15', reason: '생리' },
      ],
      '2026-05-15',
    )
    expect(res.alreadyToday).toBe(true)
    expect(res.monthCount).toBe(1)
    expect(res.lastDate).toBe('2026-04-14')
    expect(res.daysAgo).toBe(31)
    expect(res.warnRepeat).toBe(false)
  })
})
