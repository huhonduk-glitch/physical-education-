/**
 * 개인정보 처리방침(portfolio/privacy.md) → HTML (2026-12-08 에듀집 등록).
 * 앱 화면(/more/privacy)과 웹 페이지(public/privacy/index.html, scripts/privacy-page.ts)가 같은 글을 쓰게 한 곳에서 바꾼다.
 * shortcut: privacy.md에 쓰는 마크다운만(# 제목, 단락, - · 1. 목록, | 표, **굵게**, `코드`, [글](주소)) — 다른 꼴을 쓰면 여기를 늘린다.
 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const inline = (s: string) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')

const LIST = /^(-|\d+\.) /

export function policyHtml(md: string): string {
  const lines = md.replace(/\r/g, '').split('\n')
  const out: string[] = []
  let open = false
  for (let i = 0; i < lines.length; ) {
    const l = lines[i]
    if (!l.trim()) {
      i++
      continue
    }
    const h = /^(#{1,3}) (.*)$/.exec(l)
    if (h) {
      const n = h[1].length
      if (n === 2) {
        if (open) out.push('</section>')
        out.push(/[A-Za-z]{5}/.test(h[2]) && !/[가-힣]/.test(h[2]) ? '<section lang="en">' : '<section>')
        open = true
      }
      out.push(`<h${n}>${inline(h[2])}</h${n}>`)
      i++
      continue
    }
    if (l.startsWith('|')) {
      const rows: string[] = []
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++])
      const cells = (r: string, tag: string) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => `<${tag}>${inline(c.trim())}</${tag}>`).join('')
      const [head, , ...body] = rows
      out.push(`<div class="tbl"><table><thead><tr>${cells(head, 'th')}</tr></thead><tbody>${body.map((r) => `<tr>${cells(r, 'td')}</tr>`).join('')}</tbody></table></div>`)
      continue
    }
    if (LIST.test(l)) {
      const tag = l.startsWith('-') ? 'ul' : 'ol'
      const items: string[] = []
      while (i < lines.length && LIST.test(lines[i])) items.push(lines[i++].replace(LIST, ''))
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`)
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^#{1,3} /.test(lines[i]) && !lines[i].startsWith('|') && !LIST.test(lines[i])) para.push(lines[i++].trim())
    out.push(`<p>${inline(para.join(' '))}</p>`)
  }
  if (open) out.push('</section>')
  return out.join('\n')
}
