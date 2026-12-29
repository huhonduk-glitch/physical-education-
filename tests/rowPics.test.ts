import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import POSES from '../src/data/body3d.json'
import { BODY_DECKS } from '../src/data/bodyDecks'
import { ROW_PICS } from '../src/data/rowPics'

const rows = BODY_DECKS.flatMap((d) => [d.cover, ...d.scenes.flatMap((s) => s.steps.map((x) => x.fig))]).flatMap((f) => (f.kind === 'rows' ? [f.rows] : []))

describe('3D 해부 그림', () => {
  it('표에 있는 그림 파일이 모두 있다', () => {
    for (const n of Object.keys(POSES)) expect(existsSync(`public/body3d/${n}.webp`), n).toBe(true)
  })
  it('그림에 이은 설명은 모두 자료에 있는 글이고, 한 묶음은 세 줄 모두 그림이 있거나 없다', () => {
    const lines = new Set(rows.flat().map((r) => r[1]))
    for (const k of Object.keys(ROW_PICS)) expect(lines.has(k), k).toBe(true)
    for (const r of rows) expect([0, r.length], r.map((x) => x[1]).join(' / ')).toContain(r.filter((x) => ROW_PICS[x[1]]).length)
  })
})
