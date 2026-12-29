// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import POSES from '../src/data/body3d.json'
import { PLAYS, SKILLS, teachesOf } from '../src/data/sportSkills'
import { SPORTS } from '../src/data/sports'
import { TeachFigure } from '../src/components/TeachFigure'
import { textWidth, wrapText } from '../src/lib/rulePoster'
import { buildSlides } from '../src/lib/sportSlides'

describe('종목 기술 · 전술 그림 장', () => {
  it('모든 종목에 기술 그림 장이 있고, 붙일 절 · 동작 그림이 실제로 있다', () => {
    for (const g of SPORTS) {
      const secs = SKILLS[g.id]
      expect(secs, g.id).toBeTruthy()
      for (const [title, skills] of secs) {
        expect(g.sections.map((x) => x.title), g.id).toContain(title)
        for (const s of skills) for (const [pose] of s.pics) expect(POSES, `${g.id} ${s.name}`).toHaveProperty([pose])
      }
      const slides = buildSlides(g).flatMap((s) => (s.kind === 'teach' ? [s.teach.title] : []))
      for (const s of secs.flatMap((x) => x[1])) expect(slides, g.id).toContain(s.name)
    }
  })
  it('전술 자료가 있는 종목은 전술판 장이 나오고, 장면은 한 장에 2개까지 · 좌표는 화면 안', () => {
    for (const id of Object.keys(PLAYS)) {
      const g = SPORTS.find((x) => x.id === id)!
      const boards = g.sections.flatMap((s) => teachesOf(id, s.title)).flatMap((t) => ('scenes' in t.fig ? [t.fig] : []))
      expect(boards.length, id).toBeGreaterThan(0)
      for (const b of boards) {
        expect(b.court, id).toContain('<rect')
        expect(b.scenes.length).toBeLessThanOrEqual(2)
        for (const s of b.scenes) for (const [x, y] of Object.values(s.p)) expect(x >= 0 && x <= 100 && y >= 0 && y <= 60, `${id} ${s.label}`).toBe(true)
      }
    }
  })
  it('PPT에서 넘치지 않는다: 설명 두 줄 · 고칠 점 두 줄 · 그림 이름표는 칸 안', () => {
    const lines = (t: string, pt: number, inch: number) => textWidth(t, pt) / (inch * 72 * 0.92)
    for (const g of SPORTS)
      for (const s of buildSlides(g)) {
        if (s.kind !== 'teach') continue
        const { title, line, tip = '', fig } = s.teach
        for (const t of [line, tip]) expect(lines(t, 18, 12.3), `${g.id} ${title}: ${t}`).toBeLessThan(1.95)
        const n = 'pics' in fig ? fig.pics.length : fig.scenes.length
        const w = (1600 - 24 * (n - 1)) / n
        for (const [t, size] of 'pics' in fig ? fig.pics.map((p) => [p[1], 40] as const) : fig.scenes.map((x) => [x.label, 40] as const))
          expect(textWidth(t, size) + 50, `${g.id} ${title}: ${t}`).toBeLessThan(w)
        if ('scenes' in fig) for (const x of fig.scenes) expect(wrapText(x.note, w, 34).length, `${g.id} ${title}: ${x.note}`).toBe(1)
      }
  })
  it('그림은 혼자서도 열리는 SVG다 (PPT는 SVG를 그림 파일로 읽는다)', () => {
    // 종목마다 기술 하나 · 전술 하나면 그림 모양은 다 본다 (전부 그리면 느린 컴퓨터에서 5초를 넘는다)
    for (const g of SPORTS) {
      const all = buildSlides(g).flatMap((s) => (s.kind === 'teach' ? [s] : []))
      for (const s of [all.find((x) => 'pics' in x.teach.fig), all.find((x) => 'scenes' in x.teach.fig)]) {
        if (!s) continue
        const doc = new DOMParser().parseFromString(renderToStaticMarkup(createElement(TeachFigure, { fig: s.teach.fig, title: s.teach.title })), 'image/svg+xml')
        expect(doc.querySelector('parsererror'), `${g.id} ${s.teach.title}`).toBeNull()
        expect(doc.documentElement.namespaceURI, g.id).toBe('http://www.w3.org/2000/svg')
      }
    }
  })
})
