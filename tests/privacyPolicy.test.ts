import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { policyHtml } from '../src/lib/policyMd'

const md = readFileSync('portfolio/privacy.md', 'utf8')
const page = readFileSync('public/privacy/index.html', 'utf8').replace(/\r/g, '') // 윈도 체크아웃의 CRLF

// 에듀집 공통틀(지시서 첨부 처리방침_공통틀.md 1절): 앱 6개가 같은 조 번호를 쓴다
const ARTICLES = [
  '개인정보의 처리 목적',
  '처리하는 개인정보의 항목과 수집 방법',
  '개인정보의 처리 · 보유 기간과 파기',
  '만 14세 미만 아동의 개인정보 보호',
  '개인정보의 제3자 제공',
  '개인정보 처리의 위탁 · 국외 이전 · 외부 서비스',
  '정보주체와 법정대리인의 권리와 행사 방법',
  '개인정보의 안전성 확보 조치',
  '개인정보 자동 수집 장치(쿠키 · 분석 도구)',
  '개인정보 보호책임자',
  '권익침해 구제 방법',
  '개인정보 처리방침의 변경',
]

describe('개인정보 처리방침', () => {
  it('제1조~제12조가 공통틀 제목 · 순서대로 있다', () => {
    const got = [...md.matchAll(/^## 제(\d+)조\((.*)\)$/gm)].map((m) => [Number(m[1]), m[2]])
    expect(got).toEqual(ARTICLES.map((t, i) => [i + 1, t]))
  })

  it('웹 페이지(public/privacy)의 전문이 privacy.md와 같다 — 다르면 node scripts/privacy-page.ts', () => {
    const block = page.split('<!-- privacy:start -->')[1].split('<!-- privacy:end -->')[0]
    expect(block.trim()).toBe(policyHtml(md))
  })

  it('채우지 않은 칸({{…}})이 없다 — 에듀집 보완요청 대상', () => {
    expect(md).not.toContain('{{')
    expect(page).not.toContain('{{')
  })
  it('구글 OAuth 확인이 보는 문장이 남아 있다', () => {
    for (const s of ['drive.appdata', 'pelog-sync.json', 'Limited Use', 'English summary', 'api-services-user-data-policy']) expect(page).toContain(s)
  })

  it('마크다운에 HTML 태그를 쓰지 않는다(사이트 · PDF로 그대로 옮기려고)', () => {
    expect(md).not.toMatch(/<[a-z!/]/i)
  })

  it('변환: 표 · 목록 · 굵게 · 코드 · 링크, 글 속 < 는 그대로 글자로', () => {
    const h = policyHtml('# 제목\n\n## 제1조(목적)\n\n문단 **굵게** `코드` [링크](https://a.kr/x?y=1&z=2) <b>\n\n- 하나\n- 둘\n\n1. 첫\n2. 둘\n\n| 가 | 나 |\n|---|---|\n| 1 | 2 |')
    expect(h).toContain('<h1>제목</h1>\n<section>\n<h2>제1조(목적)</h2>')
    expect(h).toContain('<p>문단 <b>굵게</b> <code>코드</code> <a href="https://a.kr/x?y=1&amp;z=2" target="_blank" rel="noopener">링크</a> &lt;b&gt;</p>')
    expect(h).toContain('<ul><li>하나</li><li>둘</li></ul>')
    expect(h).toContain('<ol><li>첫</li><li>둘</li></ol>')
    expect(h).toContain('<thead><tr><th>가</th><th>나</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody>')
    expect(h.endsWith('</section>')).toBe(true)
  })
})
