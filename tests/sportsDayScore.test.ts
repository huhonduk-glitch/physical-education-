import { describe, expect, it } from 'vitest'
import { dayStandings, readPoints, readTeams, setTeams, togglePlace, type DayBoard } from '../src/lib/sportsDayScore'

describe('체육대회 반 대항 점수', () => {
  it('반 이름 묶음을 펼친다', () => {
    expect(readTeams('1학년 1~3반, 교사팀\n2-1')).toEqual(['1학년 1반', '1학년 2반', '1학년 3반', '교사팀', '2-1'])
    expect(readTeams('A팀, A팀')).toEqual(['A팀'])
  })
  it('점수 글을 숫자로', () => {
    expect(readPoints('100, 70 / 40 · 20 x')).toEqual([100, 70, 40, 20])
  })
  it('합계 순, 합계가 같으면 1위 · 2위 횟수 순', () => {
    const b: DayBoard = {
      teams: ['1반', '2반', '3반', '4반'],
      events: [
        { id: 'a', name: '줄다리기', points: [100, 70, 40], places: ['1반', '2반', '3반'] },
        { id: 'b', name: '이어달리기', points: [100, 70, 40], places: ['2반', '3반', '1반'] },
        { id: 'c', name: '피구', points: [30, 0], places: ['3반'] },
      ],
    }
    const r = dayStandings(b)
    expect(r.map((x) => [x.team, x.total, x.rank])).toEqual([
      ['2반', 170, 1],
      ['3반', 140, 2],
      ['1반', 140, 3],
      ['4반', 0, 4],
    ])
  })
  it('합계 · 등수 횟수가 다 같으면 같은 순위', () => {
    const b: DayBoard = { teams: ['가', '나', '다'], events: [{ id: 'a', name: 'x', points: [10, 10], places: ['가', '나'] }, { id: 'b', name: 'y', points: [10, 10], places: ['나', '가'] }] }
    expect(dayStandings(b).map((x) => x.rank)).toEqual([1, 1, 3])
  })
  it('같은 합계면 1위 횟수로 가림', () => {
    const b: DayBoard = {
      teams: ['가', '나'],
      events: [
        { id: 'a', name: 'x', points: [50, 50], places: ['가', '나'] },
        { id: 'b', name: 'y', points: [50, 50], places: ['가', '나'] },
      ],
    }
    expect(dayStandings(b).map((x) => x.rank)).toEqual([1, 2])
  })
  it('등수 누르기 · 다시 누르면 빠지고 뒤가 당겨짐 · 반을 지우면 등수에서도 빠짐', () => {
    let e = { id: 'a', name: 'x', points: [3, 2, 1], places: [] as string[] }
    e = togglePlace(togglePlace(togglePlace(e, '1반'), '2반'), '3반')
    expect(togglePlace(e, '1반').places).toEqual(['2반', '3반'])
    expect(setTeams({ teams: ['1반', '2반', '3반'], events: [e] }, ['1반', '3반']).events[0].places).toEqual(['1반', '3반'])
  })
})
