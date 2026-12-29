import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import BodyFigure from '../components/BodyFigure'
import { solved, type BodyDeck, type BodyFig } from '../data/bodyDecks'
import { bodyPptSlides } from './bodySlides'
import { BG, BLUE, DIM, FONT, MUTED, WHITE, fit, svgPng } from './sportPptx'

/** 운동생리학 자료 → PowerPoint. 그림은 PNG, 핵심어 · 문제는 고칠 수 있는 글자, 대본은 발표자 노트 */
export async function downloadBodyPptx(d: BodyDeck): Promise<void> {
  const { default: PptxGenJS } = await import('pptxgenjs')
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE' // 13.33 × 7.5 in
  pptx.title = `${d.name} 수업자료`
  pptx.author = 'PE LOG'
  const cache = new Map<string, ReturnType<typeof svgPng>>()
  const png = (fig: BodyFig) => {
    const key = JSON.stringify(fig)
    if (!cache.has(key)) cache.set(key, svgPng(renderToStaticMarkup(createElement(BodyFigure, { fig })), 1600))
    return cache.get(key)!
  }
  for (const s of bodyPptSlides(d)) {
    const slide = pptx.addSlide()
    slide.background = { color: BG }
    const text = (t: string, x: number, y: number, w: number, h: number, fontSize: number, color = WHITE) => slide.addText(t, { x, y, w, h, fontFace: FONT, fontSize, bold: true, color, valign: 'top' })
    const figure = async (fig: BodyFig) => slide.addImage(fit(await png(fig), 0.3, 0.6, 8.6, 6.3))
    if (s.kind === 'cover') {
      if (s.fig) await figure(s.fig)
      text(s.group, 9.2, 2.3, 3.9, 0.5, 20, MUTED)
      text(s.title.length > 5 ? s.title.replace(/ (?=\S+$)/, '\n') : s.title, 9.2, 2.8, 3.9, 1.3, s.title.length > 5 ? 36 : 54) // 긴 제목은 두 줄이라 작게
      text(s.sub, 9.2, 4.1, 3.9, 1.5, 20, MUTED)
    } else if (s.kind === 'scene') {
      const at = s.at ?? 0
      const { steps, title, notes, ref } = s.scene
      await figure(steps[at].fig)
      text(`${s.chapter}  ${title}`, 9.2, 1.5, 3.9, 0.9, 20, BLUE)
      text(steps[at].k, 9.2, 2.5, 3.9, 1.5, 36)
      text(steps[at].line, 9.2, 4.1, 3.9, 1.4, 24)
      text(`${at + 1} / ${steps.length}`, 9.2, 5.8, 3.9, 0.5, 20, MUTED)
      slide.addNotes([...notes.map((n) => `• ${n}`), `[${ref}]`].join('\n'))
    } else if (s.kind === 'ask') {
      const { ask } = s
      const open = s.at === 1
      const order = Array.isArray(ask.answer) ? ask.answer : null
      const [x, w] = ask.fig ? [9.1, 4] : [0.9, 11.5]
      if (ask.fig) await figure(open ? solved(ask.fig) : ask.fig)
      text(`Q${s.no}  ${order ? '순서 맞히기' : '확인 문제'}`, x, 0.6, w, 0.5, 20, BLUE)
      text(ask.q, x, 1.1, w, 1.3, ask.fig ? 26 : 34)
      const shown = order && open ? order : ask.options.map((_, k) => k)
      shown.forEach((o, k) => {
        const right = open && (order !== null || o === ask.answer)
        slide.addText(`${order && !open ? '·' : `${k + 1}.`} ${ask.options[o]}`, { shape: pptx.ShapeType.roundRect, rectRadius: 0.08, x, y: 2.5 + k * 0.72, w, h: 0.62, fontFace: FONT, fontSize: 20, bold: true, color: right ? '000000' : open ? DIM : WHITE, fill: { color: right ? '30D158' : '1D1D1F' }, valign: 'middle' })
      })
      if (open) text(ask.why, x, 2.6 + shown.length * 0.72, w, 1.4, 20)
      slide.addNotes(open ? `${ask.why} [${ask.ref}]` : '먼저 학생에게 묻고, 다음 장에서 답을 보여 주세요.')
    } else if (s.kind === 'sources') {
      text(s.title, 0.6, 0.4, 12, 0.8, 30)
      slide.addText([...s.sources.map((x) => ({ text: `${x.label} (${x.edition})\n${x.url}`, options: { bullet: true, breakLine: true } })), { text: s.note ?? '', options: {} }], { x: 0.6, y: 1.3, w: 12.1, h: 5.6, fontFace: FONT, fontSize: 14, color: WHITE, valign: 'top', paraSpaceAfter: 6 })
    }
  }
  await pptx.writeFile({ fileName: `${d.name} 수업자료.pptx` })
}
