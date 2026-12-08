// portfolio/privacy.md를 고쳤으면 이것을 돌린다: node scripts/privacy-page.ts
// → public/privacy/index.html의 전문 칸(<!-- privacy:start --> ~ <!-- privacy:end -->)을 다시 만든다. tests/privacyPolicy.test.ts가 둘이 같은지 본다
import { readFileSync, writeFileSync } from 'node:fs'
import { policyHtml } from '../src/lib/policyMd.ts'

const page = 'public/privacy/index.html'
const [A, B] = ['<!-- privacy:start -->', '<!-- privacy:end -->']
const html = readFileSync(page, 'utf8')
const a = html.indexOf(A)
const b = html.indexOf(B)
if (a < 0 || b < a) throw new Error(`${page}에 ${A} · ${B} 표시가 없어요`)
writeFileSync(page, `${html.slice(0, a + A.length)}\n${policyHtml(readFileSync('portfolio/privacy.md', 'utf8'))}\n${html.slice(b)}`)
console.log(`${page} 다시 만듦`)
