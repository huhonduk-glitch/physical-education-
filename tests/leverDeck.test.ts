import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import BodyFigure from '../src/components/BodyFigure'
import { bicepsForce, LEVERS, reachTorque } from '../src/components/LeverFigure'
import { bodyDeckOf, BODY_DECKS, deckPath, type BodyFig } from '../src/data/bodyDecks'

const deck = () => bodyDeckOf('levers')!
const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))

describe('운동역학 자료: 인체의 지레', () => {
  it('지레 종류 = 가운데에 있는 점 (1종 받침점 · 2종 작용점 · 3종 힘점)', () => {
    for (const [id, l] of Object.entries(LEVERS)) {
      const mid = (['F', 'L', 'E'] as const).slice().sort((a, b) => l[a][0] - l[b][0])[1]
      expect(mid, id).toBe(({ 1: 'F', 2: 'L', 3: 'E' } as const)[l.cls])
    }
    expect(Object.fromEntries(Object.entries(LEVERS).map(([k, l]) => [k, l.cls]))).toEqual({ seesaw: 1, barrow: 2, tweezers: 3, head: 1, heel: 2, arm: 3, knee: 3 })
  })
  it('힘과 무게는 받침점을 중심으로 서로 반대로 돌린다', () => {
    for (const [id, l] of Object.entries(LEVERS)) {
      const turn = (p: [number, number], d: [number, number]) => Math.sign((p[0] - l.F[0]) * d[1] - (p[1] - l.F[1]) * d[0])
      expect(turn(l.E, l.eDir) * turn(l.L, l.lDir), id).toBe(-1)
    }
  })
  it('계산이 교재 예제와 같다 (OpenStax College Physics 2e 예제 9.4: 470 N)', () => {
    expect(Math.round(bicepsForce())).toBe(470)
    expect(reachTorque('far') / reachTorque('near')).toBeCloseTo(3)
  })
  it('세 점은 어느 그림에서나 같은 이름, 묻는 점은 ?', () => {
    for (const of of Object.keys(LEVERS) as (keyof typeof LEVERS)[]) {
      const s = svg({ kind: 'lever', of })
      for (const n of ['받침점', '힘점', '작용점']) expect(s, of).toContain(`>${n}<`)
    }
    const q = svg({ kind: 'lever', of: 'arm', ask: 'E' })
    expect(q).toContain('>?<')
    expect(q).not.toContain('>힘점<')
  })
  it('운동역학은 따로 연다', () => {
    expect(deck().field).toBe('운동역학')
    expect(deckPath(deck())).toBe('/mechanics/levers')
    expect(BODY_DECKS.filter((d) => d.field !== '운동역학').map(deckPath)).toEqual(['/body/circulation', '/body/cpr', '/body/muscle'])
  })
})
