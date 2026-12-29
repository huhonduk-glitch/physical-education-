// 전술보드(선생님 앱 k-tacticboard)의 기본 전술 좌표와 경기장 선을 읽어 src/data/tacticPlays.json을 만든다: node scripts/tactic-plays.mjs
// 전술보드 쪽은 읽기만 한다. 전술이 바뀌면 다시 돌린다. 좌표는 100 × 60 화면, 장면마다 바뀐 자리만 적혀 있어 앞 장면에 더한다.
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../../k-tacticboard/static/', import.meta.url)
const { DEFAULT_TEMPLATES } = createRequire(import.meta.url)(new URL('tactics.js', dir).pathname.slice(1).replaceAll('%20', ' '))
const app = readFileSync(new URL('app.js', dir), 'utf8')
const cut = (from, to) => app.slice(app.indexOf(from), app.indexOf(to, app.indexOf(from)))
const board = new Function('state', `${cut('const SPORTS', '\n};')}\n};\n${cut('const COURT_SPECS', 'function drawingSvg').split('\nfunction ').filter((f, i) => !i || /^court(Rect|Svg)/.test(f)).join('\nfunction ')}\nreturn courtSvg()`)
const ID = { soccer: 'football', teeBall: 'teeball', relay: 'athletics' }
const courts = {}, plays = {}
for (const t of DEFAULT_TEMPLATES) {
  if (t.sportKey === 'dodgeball') continue // PE LOG에 없는 종목
  const id = ID[t.sportKey] ?? t.sportKey
  courts[id] ??= board({ sportKey: t.sportKey }).replace(/<text[\s\S]*?<\/text>/g, '')
  let p = {}, b
  const scenes = t.scenes.map((s) => {
    p = { ...p, ...s.p }
    b = s.b ?? b
    return { label: s.label.replace(/^\d+\.\s*/, ''), note: s.note, p, b, d: (s.d ?? []).filter((d) => d[0] !== 'text') }
  })
  ;(plays[id] ??= []).push({ name: t.name.replace(/^\S+\s/, ''), line: t.description, scenes })
}
writeFileSync(new URL('../src/data/tacticPlays.json', import.meta.url), `${JSON.stringify({ courts, plays })}\n`)
console.log(Object.entries(plays).map(([k, v]) => `${k} ${v.length}: ${v.map((x) => `${x.name}(${x.scenes.length})`).join(' / ')}`).join('\n'))
