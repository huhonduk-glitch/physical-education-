import { expect, it } from 'vitest'
import { motionAiPrompt, parseMotionAi } from '../src/lib/motionAi'

it('요청문: 숫자 질문만, 영상 · 점수 안 씀 지시', () => {
  const p = motionAiPrompt('- 손 속도 6.1 m/s')
  expect(p.user).toBe('- 손 속도 6.1 m/s')
  expect(p.system).toContain('영상은 보지 못합니다')
  expect(p.system).toContain('JSON 하나만')
})

it('답 읽기: 앞뒤 말이 붙어도 JSON만, 개수 제한 · 모르는 verdict는 ok', () => {
  const raw = '여기 있어요\n{"verdict":"great","summary":"무릎을 잘 굽혔어요.","good":["a","b","c","d"],"fix":[{"what":"팔을 더 뻗어요","drill":"벽 패스 10번"},{"what":""}],"caution":""}\n끝'
  const a = parseMotionAi(raw)!
  expect(a.verdict).toBe('ok')
  expect(a.good).toHaveLength(3)
  expect(a.fix).toEqual([{ what: '팔을 더 뻗어요', drill: '벽 패스 10번' }])
})

it('못 읽으면 null', () => {
  expect(parseMotionAi('JSON 없음')).toBeNull()
  expect(parseMotionAi('{"verdict":"good"}')).toBeNull()
})
