import { describe, expect, it } from 'vitest'
import { SPORTS } from '../src/data/sports'
import { SPORT_KEYS } from '../src/data/sportKeys'
import { SPORT_POSTERS } from '../src/data/sportPosters'
import { existsSync } from 'fs'
import { fitText, POSTER_H, POSTER_W, posterLayout, posterRows, SLIDE_SIZES, slideCardText, textWidth, wrapText } from '../src/lib/rulePoster'
import { rulePosterSvg, titleSize } from '../src/components/RulePoster'
import { buildSlides } from '../src/lib/sportSlides'

describe('핵심 규칙 한 장 그림', () => {
  it('카드 배치: 3 · 5 한 줄, 4 = 2 × 2, 7 = 4 + 3 · 카드가 그림 안에, 겹치지 않음', () => {
    expect(posterRows(3)).toEqual([3])
    expect(posterRows(4)).toEqual([2, 2])
    expect(posterRows(5)).toEqual([5])
    expect(posterRows(7)).toEqual([4, 3])
    for (const n of [3, 4, 5, 6, 7]) {
      const cards = posterLayout(n)
      expect(cards.length).toBe(n)
      for (const c of cards) {
        expect(c.x).toBeGreaterThanOrEqual(0)
        expect(c.x + c.w).toBeLessThanOrEqual(POSTER_W)
        expect(c.y + c.h).toBeLessThanOrEqual(POSTER_H)
        expect(c.vis.x + c.vis.w).toBeLessThanOrEqual(c.x + c.w)
        expect(c.text.w).toBeGreaterThan(100)
      }
    }
  })
  it('줄바꿈: 띄어쓰기 단위, 줄마다 폭 안 · 상자에 맞는 글자 크기', () => {
    const lines = wrapText('공을 잡은 선수는 3초 안에 패스하거나 슛해야 해요.', 200, 24)
    expect(lines.join(' ')).toBe('공을 잡은 선수는 3초 안에 패스하거나 슛해야 해요.')
    for (const l of lines) expect(textWidth(l, 24)).toBeLessThanOrEqual(200)
    const t = fitText('가'.repeat(80), undefined, 300, 120)
    expect(t.lines.length * t.size * 1.38).toBeLessThanOrEqual(120 + 1)
  })
  it('모든 종목: 그림이 만들어지고 핵심 규칙 제목 · 조항이 들어감, 슬라이드 2번째 장', () => {
    for (const g of SPORTS) {
      const svg = rulePosterSvg(g)
      expect(svg.startsWith('<svg')).toBe(true)
      for (const k of SPORT_KEYS[g.id].keys) {
        expect(svg, g.id).toContain(k.title.replace(/&/g, '&amp;').replace(/"/g, '&quot;'))
        expect(svg, g.id).toContain(`[${k.ref}]`)
      }
      expect(buildSlides(g)[1].kind).toBe('poster')
    }
  })
  it('선생님 그림 파일이 있고 슬라이드 · 출처에 들어감', () => {
    for (const [id, ps] of Object.entries(SPORT_POSTERS)) {
      const g = SPORTS.find((s) => s.id === id)!
      const s = buildSlides(g)
      for (const p of ps) {
        expect(existsSync(`public/${p.src}`), p.src).toBe(true)
        expect(s.some((x) => x.kind === 'poster' && x.poster?.src === p.src)).toBe(true)
      }
      const src = s[s.length - 1]
      expect(src.kind === 'sources' && src.posters.length).toBe(ps.length)
    }
  })
})

describe('자유 이용 삽화', () => {
  it('붙인 절이 실제로 있고, 파일 · 저작자 · 라이선스가 있음', async () => {
    const { SECTION_ILLUST } = await import('../src/data/sportIllustrations')
    const { PHOTOS } = await import('../src/data/sportPhotos')
    for (const [id, m] of Object.entries(SECTION_ILLUST)) {
      const g = SPORTS.find((s) => s.id === id)!
      for (const [title, f] of Object.entries(m)) {
        const sec = g.sections.find((s) => s.title === title)
        expect(sec, `${id} ${title}`).toBeTruthy()
        expect(sec!.figure, `${id} ${title}`).toBeTruthy()
        if (f.kind === 'photo') {
          const p = PHOTOS[f.photo]
          expect(p && existsSync(`public/${p.src}`), f.photo).toBe(true)
          expect(p.ai || /CC0|CC BY|Public domain/.test(p.license)).toBe(true) // AI 생성 그림(2026-12-14)은 PE LOG가 만듦
        }
      }
    }
  })
  it('슬라이드 · PPT용: 카드 제목 · 본문 32 이상(1280 화면에서 약 25px), 잘림(…) 없음, 조항 · 그림 이름표 빠짐', () => {
    for (const g of SPORTS) {
      const keys = SPORT_KEYS[g.id]?.keys ?? []
      if (!keys.length || keys.every((k) => k.img)) continue // 그림 장은 그림이 들어감(눈으로 확인)
      const cards = posterLayout(keys.length, true)
      keys.forEach((k, i) => {
        const b = cards[i]
        expect(titleSize(k.title, b.w - 22 - 52 - 14, [40, ...SLIDE_SIZES.filter((x) => x < 40)]), `${g.id} ${k.title}`).toBeGreaterThanOrEqual(32)
        const { t } = slideCardText(b, k.line)
        expect(t.lines.at(-1)?.endsWith('…'), `${g.id} ${k.title}`).toBe(false)
        expect(textWidth(t.lines.join(''), 1) > 0 && t.size >= 32).toBe(true)
      })
      const svg = rulePosterSvg(g, true)
      expect(svg).toContain('rp-nolabel')
      expect(svg).not.toContain(`[${keys[0].ref}]`)
    }
  })
})
