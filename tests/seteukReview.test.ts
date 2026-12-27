import { describe, expect, it } from 'vitest'
import { applyIssueFix, parseAiReview, runLocalReview, summarizeClassReview } from '../src/lib/seteukReview'

describe('세특 8개 영역 정밀 점검 엔진 (오프라인 1단계)', () => {
  it('기재 금지 · 유의어 · 맞춤법 · 과장 · 괄호 짝 오류를 영역별로 진단하고 원클릭 치환안을 제공한다', () => {
    const text = '유튜브로 배구 영상을 보고 역활을 할수있도록 완벽하게 준비함(연습 포함.'
    const issues = runLocalReview(text, { subject: '체육1' })

    const sub = issues.find((i) => i.category === 'substitute')
    expect(sub).toMatchObject({ quote: '유튜브', suggestion: '동영상 플랫폼' })

    const sp1 = issues.find((i) => i.category === 'spelling' && i.quote === '역활')
    expect(sp1?.suggestion).toBe('역할')

    const sp2 = issues.find((i) => i.category === 'spelling' && i.quote === '할수')
    expect(sp2?.suggestion).toBe('할 수')

    expect(issues.some((i) => i.category === 'style' && i.id === 'local:style-exaggeration')).toBe(true)
    expect(issues.some((i) => i.category === 'format' && i.id === 'local:brackets')).toBe(true)

    // 원클릭 치환 적용
    const fixed = applyIssueFix(text, sub!)
    expect(fixed).toContain('동영상 플랫폼으로')
    expect(fixed).not.toContain('유튜브')
  })

  it('한 글 내 같은 종결어미 · 상투 부사 반복과 수준 분량 미달을 안내한다', () => {
    const text = '적극적으로 참여함. 적극적으로 발표함. 적극적으로 정리함. 꾸준히 활동함.'
    const issues = runLocalReview(text, { minBytes: 400, maxBytes: 800 })
    expect(issues.some((i) => i.id === 'local:adverb-repeat')).toBe(true)
    expect(issues.some((i) => i.id === 'local:length-short')).toBe(true)
  })

  it('깨끗한 체육 세특은 오류 · 경고가 없다', () => {
    const text = '배드민턴 수업에서 하이클리어 스윙 타점을 스스로 점검하며 안정된 궤도를 형성함. 모둠 연습에서 동료의 자세를 세심하게 관찰해 피드백을 나누며 협력적으로 참여함.'
    const issues = runLocalReview(text, { subject: '체육1', minBytes: 100, maxBytes: 1500 })
    expect(issues.filter((i) => i.severity === 'error' || i.severity === 'warn')).toEqual([])
  })

  it('공식 3종 문서 추가 점검: 한자 · 외국문자 · AI 마크다운 · 이름 뒤바뀜 · 개인정보 · 방과후 스포츠클럽 · 타 영역 혼입', () => {
    const r1 = runLocalReview('**배드민턴** 體育 수업에서 テスト를 진행함.', { subject: '체육1' })
    expect(r1.some((i) => i.id === 'local:hanja' && i.severity === 'error')).toBe(true)
    expect(r1.some((i) => i.id === 'local:foreign-script' && i.severity === 'error')).toBe(true)
    expect(r1.some((i) => i.id === 'local:ai-markdown' && i.severity === 'error')).toBe(true)

    const r2 = runLocalReview('학생가가 학생나와 협력해 수업을 이끎.', {
      studentName: '학생가',
      classNames: ['학생가', '학생나', '학생다'],
    })
    expect(r2.some((i) => i.id === 'local:self-name' && i.severity === 'error')).toBe(true)
    expect(r2.some((i) => i.id === 'local:other-student-name' && i.severity === 'error')).toBe(true)

    const r3 = runLocalReview('특수교육대상학생으로 방과후 스포츠클럽과 교육청 주최 스포츠클럽대회에 참가함. 학생자치회 회장으로서 봉사활동 시간을 채움.')
    expect(r3.some((i) => i.id === 'local:official-privacy-health')).toBe(true)
    expect(r3.some((i) => i.id === 'local:official-sports-club-extra' && i.severity === 'error')).toBe(true)
    expect(r3.some((i) => i.id === 'local:official-cross-area')).toBe(true)
  })
})

describe('2단계 AI 정밀 점검 JSON 파서 및 반 전체 집계', () => {
  it('코드블록으로 감싼 JSON 배열을 ReviewIssue 카드로 파싱한다', () => {
    const raw = '```json\n[{"category":"spelling","severity":"warn","title":"조사 호응","quote":"동영상 플랫폼로","suggestion":"동영상 플랫폼으로","reason":"받침이 있어 으로가 자연스러워요.","basis":"한글 맞춤법"}]\n```'
    const parsed = parseAiReview(raw)
    expect(parsed.rawFallback).toBeUndefined()
    expect(parsed.issues).toHaveLength(1)
    expect(parsed.issues[0]).toMatchObject({
      source: 'ai',
      category: 'spelling',
      severity: 'warn',
      quote: '동영상 플랫폼로',
      suggestion: '동영상 플랫폼으로',
    })
  })

  it('빈 배열 또는 특이 사항 없음이면 이슈 0건', () => {
    expect(parseAiReview('[]')).toEqual({ issues: [] })
    expect(parseAiReview('특이 사항 없음')).toEqual({ issues: [] })
  })

  it('반 전체 점검 요약을 정확히 집계한다', () => {
    const map = new Map([
      ['s1', runLocalReview('교내 체육대회에서 우승함.')],
      ['s2', runLocalReview('유튜브 영상을 참고해 동작을 연습함.')],
      ['s3', runLocalReview('배구 언더핸드 패스 자세를 반복 연습하며 정확도를 높임.')],
    ])
    const summary = summarizeClassReview(map, ['s1', 's2', 's3'])
    expect(summary).toMatchObject({
      checkedStudents: 3,
      errorStudents: 1,
      warnStudents: 1,
      cleanStudents: 1,
    })
    expect(summary.byCategory.prohibited).toBeGreaterThanOrEqual(1)
    expect(summary.byCategory.substitute).toBe(1)
  })
})
