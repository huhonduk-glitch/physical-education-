import { describe, expect, it } from 'vitest'
import { analyzeClassSimilarity, charNgrams, findSharedSentences, jaccard } from '../src/lib/seteukSimilarity'

describe('반 전체 세특 유사도 · 중복 표현 오프라인 검사', () => {
  it('문자 3-gram 유사도: 같은 글은 1, 전혀 다른 글은 낮음', () => {
    const a = charNgrams('배드민턴 하이클리어 자세를 분석하고 모둠 연습을 성실히 주도함.')
    const b = charNgrams('배드민턴 하이클리어 자세를 분석하여 모둠 연습을 성실히 주도함.')
    const c = charNgrams('체력 측정에서 근지구력 향상을 목표로 주 3회 보강 운동을 계획하고 실천함.')
    expect(jaccard(a, a)).toBe(1)
    expect(jaccard(a, b)).toBeGreaterThan(0.75)
    expect(jaccard(a, c)).toBeLessThan(0.1)
  })

  it('복붙에 가까운 두 학생 세특을 찾고 공통 문장을 알려준다', () => {
    const res = analyzeClassSimilarity([
      {
        id: 's1',
        label: '1번 학생A',
        text: '배드민턴 수업에서 하이클리어 스윙 궤도를 스스로 점검하며 타점을 안정화함. 모둠 활동에서 동료를 배려하며 규칙을 잘 지킴.',
      },
      {
        id: 's2',
        label: '2번 학생B',
        text: '배드민턴 수업에서 하이클리어 스윙 궤도를 스스로 점검하며 타점을 안정화함. 모둠 활동에서 동료를 배려하며 규칙을 잘 지킴.',
      },
      {
        id: 's3',
        label: '3번 학생C',
        text: '배구 언더핸드 패스 시 무릎 반동을 활용해 공의 높이를 일정하게 조절함. 팀 경기에서 수비 위치를 빠르게 파악해 빈 공간을 커버함.',
      },
    ])

    expect(res.pairs).toHaveLength(1)
    expect(res.pairs[0]).toMatchObject({ aId: 's1', bId: 's2' })
    expect(res.pairs[0].score).toBe(1)
    expect(res.pairs[0].shared.length).toBeGreaterThanOrEqual(1)
    expect(res.byStudent.get('s1')?.[0]?.otherId).toBe('s2')
    expect(res.byStudent.get('s2')?.[0]?.otherId).toBe('s1')
    expect(res.byStudent.get('s3')).toBeUndefined()
  })

  it('25자 미만 짧은 글이나 빈칸은 유사도 비교에서 뺀다', () => {
    const res = analyzeClassSimilarity([
      { id: 's1', label: '1번 학생A', text: '성실히 참여함.' },
      { id: 's2', label: '2번 학생B', text: '성실히 참여함.' },
      { id: 's3', label: '3번 학생C', text: '' },
    ])
    expect(res.pairs).toEqual([])
  })

  it('반 전체에서 3명 이상에게 반복된 상투 문장을 추출한다', () => {
    const common = '수업 중 안전 수칙을 철저히 준수하고 교구 정리에 솔선수범함.'
    const res = analyzeClassSimilarity([
      { id: 's1', label: '1번 학생A', text: `배드민턴 랠리에서 끝까지 집중함. ${common}` },
      { id: 's2', label: '2번 학생B', text: `배구 서브 정확도를 높이기 위해 반복 연습함. ${common}` },
      { id: 's3', label: '3번 학생C', text: `농구 레이업 슛 동작을 영상으로 점검함. ${common}` },
      { id: 's4', label: '4번 학생D', text: '체력 측정에서 꾸준히 기록을 단축함.' },
    ])
    expect(res.repeated).toHaveLength(1)
    expect(res.repeated[0]).toMatchObject({ phrase: common, count: 3 })
    expect(res.repeated[0].studentIds).toEqual(['s1', 's2', 's3'])
  })

  it('findSharedSentences는 조사만 살짝 다른 거의 같은 문장도 찾는다', () => {
    const shared = findSharedSentences(
      '배구 경기에서 세터 역할을 맡아 공격수에게 안정적으로 토스를 연결함.',
      '배구 경기에서 세터 역할을 맡아 공격수에게 안정적인 토스를 연결함.',
    )
    expect(shared).toHaveLength(1)
  })
})
