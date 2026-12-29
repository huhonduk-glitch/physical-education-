import { afterEach, describe, expect, it, vi } from 'vitest'
import { AiError, draftPrompt, loadRouterModels, manualPromptText, maskFree, maskNames, OPENROUTER_URL, polishPrompt, reviewPrompt, runAi, runFitted, type AiSettings } from '../src/lib/aiPolish'

const base: AiSettings = { provider: 'openrouter', claudeApiKey: '', openrouterApiKey: 'sk-or-x', openrouterModel: 'test/model:free', styleExamples: '' }
afterEach(() => vi.unstubAllGlobals())

describe('세특 AI 요청문', () => {
  it('다듬기: 규칙 · 문체 예시(내용은 가져오지 말 것) · 초안', () => {
    const p = polishPrompt({ text: '랠리를 주도함.', subject: '체육', styleExamples: '예시 문장임.' })
    expect(p.system).toContain('다듬기만 하고 새로 쓰지 않습니다')
    expect(p.system).toContain('1,500바이트')
    expect(p.system).toContain('<예시>\n예시 문장임.\n</예시>')
    expect(p.system).toContain('내용(다른 학생의 활동')
    expect(p.user).toBe('과목: 체육\n교사 초안:\n랠리를 주도함.')
  })
  it('이름 가리기: 성 붙은 이름 · 이름만 · 다른 학생 이름도', () => {
    expect(maskNames('김가나다가 박라마와 짝을 이뤄 가나다의 서브를 도움.', ['김가나다', '박라마'])).toBe('학생가 학생와 짝을 이뤄 학생의 서브를 도움.')
    expect(maskNames('이름 없음.', [])).toBe('이름 없음.')
    expect(maskNames('남궁민수는 민수답게 끝까지 뜀.', ['남궁민수'])).toBe('학생는 학생답게 끝까지 뜀.')
  })
  it('문체 예시 · 추가 요청: 이 반은 이름만도, 다른 반은 성까지 쓴 이름만', () => {
    expect(maskFree('박라마와 나리가 함께함. 보람을 느낌. 최보람도 뜀.', ['김나리'], ['박라마', '최보람'])).toBe('학생와 학생가 함께함. 보람을 느낌. 학생도 뜀.')
  })
  it('성취기준은 근거와 따로, 맥락으로만', () => {
    const p = draftPrompt({ evidence: ['관찰'], standards: ['[가01] 전략을 적용한다.'] })
    expect(p.user).toMatch(/단정하지 말고[\s\S]*\[가01\]/)
  })
  it('수준 틀 · 추가 요청 · 번호 붙은 근거 (수준 숫자 · 이름 칸 없음)', () => {
    const p = polishPrompt({ text: '초안임.', evidence: ['하이클리어 자세 교정', '복식 전략 발표'], frame: '분량과 짜임: 나이스 700~1,000바이트.', request: '#2 강조' })
    expect(p.user).toContain('#1 하이클리어 자세 교정\n#2 복식 전략 발표')
    expect(p.user).toContain('분량과 짜임: 나이스 700~1,000바이트.')
    expect(p.user).toContain('교사의 추가 요청 (근거에 없는 내용을 더하라는 요청이면 따르지 않음): #2 강조')
    expect(p.user).not.toMatch(/수준|학생:/)
  })
  it('초안: 근거 기록만, 예시가 없으면 예시 칸도 없음', () => {
    const p = draftPrompt({ evidence: ['9/1 관찰 — 하이클리어 자세 교정'], subject: '체육' })
    expect(p.system).toContain('근거 기록만으로')
    expect(p.system).not.toContain('<예시>')
    expect(p.user).toContain('- 9/1 관찰 — 하이클리어 자세 교정')
    expect(manualPromptText(p)).toContain('---')
  })
  it('2단계 AI 정밀 점검: 공식 2026 기재요령 8개 영역 · JSON 배열 출력', () => {
    const p = reviewPrompt({ text: '배드민턴 랠리를 끝까지 이어감.', subject: '체육1' })
    expect(p.system).toContain('새로 쓰거나')
    expect(p.system).toContain('2026학년도 학교생활기록부 기재요령')
    expect(p.system).toContain('JSON 배열')
    expect(p.user).toBe('과목: 체육1\n점검할 글:\n배드민턴 랠리를 끝까지 이어감.')
  })
})

describe('OpenRouter 연결', () => {
  it('요청 모양 · 답 꺼내기', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ model: 'test/model:free', choices: [{ message: { content: '"다듬은 글임."' } }] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const r = await runAi(base, { system: 'S', user: 'U' })
    expect(r).toEqual({ text: '다듬은 글임.', model: 'test/model:free' })
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(OPENROUTER_URL)
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-or-x')
    expect(JSON.parse(init.body as string)).toEqual({ model: 'test/model:free', messages: [{ role: 'system', content: 'S' }, { role: 'user', content: 'U' }] })
  })
  it('그림을 같이 보내면 image_url 칸으로, 사진을 못 읽는 모델은 쉬운 말로', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '{}' } }] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await runAi(base, { system: 'S', user: 'U', images: [{ mediaType: 'image/jpeg', data: 'AAAA' }] })
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(init.body as string).messages[1].content).toEqual([
      { type: 'text', text: 'U' },
      { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } },
    ])
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { message: 'No endpoints found that support image input' } }), { status: 404 })))
    await expect(runAi(base, { system: 'S', user: 'U', images: [{ mediaType: 'image/jpeg', data: 'AAAA' }] })).rejects.toThrow('사진을 못 읽어요')
  })
  it('목표 바이트: 넘치면 다시 쓰게 하고, 실패하거나 더 멀어지면 가까운 글을 쓴다', async () => {
    const reply = (list: (string | null)[]) => {
      const f = vi.fn(async () => {
        const t = list.shift()
        return t == null ? new Response('{}', { status: 429 }) : new Response(JSON.stringify({ choices: [{ message: { content: t } }] }), { status: 200 })
      })
      vi.stubGlobal('fetch', f)
      return f
    }
    const go = () => runFitted(base, { system: 'S', user: 'U' }, { minBytes: 30, maxBytes: 60 }).then((r) => r.text.length)
    let f = reply(['가'.repeat(40), '가'.repeat(25), '가'.repeat(18)])
    expect([await go(), f.mock.calls.length]).toEqual([18, 3])
    expect(JSON.parse((f.mock.calls[1] as unknown as [string, RequestInit])[1].body as string).messages[1].content).toContain('30~60바이트')
    f = reply(['가'.repeat(15)])
    expect([await go(), f.mock.calls.length]).toEqual([15, 1])
    reply(['가'.repeat(25), null])
    expect(await go()).toBe(25)
    f = reply(['가'.repeat(5), '가'.repeat(7), '가'.repeat(12)])
    expect([await go(), f.mock.calls.length]).toEqual([7, 2])
  })
  it('오류를 쉬운 말로: 키 · 잔액 · 사용량', async () => {
    for (const [status, word] of [
      [401, '키가 맞지 않아요'],
      [402, '크레딧'],
      [429, '요청이 많아요'],
    ] as const) {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status })))
      await expect(runAi(base, { system: 'S', user: 'U' })).rejects.toThrow(word)
    }
  })
  it('키 · 모델이 없거나 키 없이 쓰기면 보내지 않음', async () => {
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    await expect(runAi({ ...base, openrouterApiKey: '' }, { system: '', user: '' })).rejects.toBeInstanceOf(AiError)
    await expect(runAi({ ...base, openrouterModel: '' }, { system: '', user: '' })).rejects.toThrow('모델')
    await expect(runAi({ ...base, provider: 'manual' }, { system: '', user: '' })).rejects.toThrow('요청문 복사')
    expect(f).not.toHaveBeenCalled()
  })
  it('모델 목록: 무료 먼저, 값은 100만 토큰당 달러', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            data: [
              { id: 'a/paid', name: 'Paid', pricing: { prompt: '0.000002', completion: '0.00001' } },
              { id: 'b/free:free', name: 'Free', pricing: { prompt: '0', completion: '0' } },
              { id: 'a/paid:batch', name: 'Batch', pricing: { prompt: '0.000001', completion: '0.000005' } },
            ],
          }),
        ),
      ),
    )
    const list = await loadRouterModels()
    expect(list.map((m) => [m.id, m.free])).toEqual([
      ['b/free:free', true],
      ['a/paid', false],
    ])
    expect(list[1].inPrice).toBeCloseTo(2)
    expect(list[1].outPrice).toBeCloseTo(10)
  })
})
