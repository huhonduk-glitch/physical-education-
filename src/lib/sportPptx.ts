import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import CourtDiagram, { type CourtId } from '../components/CourtDiagram'
import { rulePosterSvg } from '../components/RulePoster'
import RuleVisual, { type Visual } from '../components/RuleVisual'
import type { SportGuide } from '../data/sports'
import { PHOTOS, photoCredit } from '../data/sportPhotos'
import { buildSlides, teachImage } from './sportSlides'
import { SPORT_KEYS } from '../data/sportKeys'

/**
 * 종목 자료 → PowerPoint 파일. 앱 안 슬라이드와 같은 목록(buildSlides), 같은 검은 화면 디자인 — 줄은 모두 보인 상태로.
 * pptxgenjs(MIT)를 이 버튼을 누를 때만 불러온다. 사진은 앱에 넣어 둔 파일, 경기장 · 핵심 규칙 그림은 SVG를 PNG로 바꿔 넣는다 → 인터넷 없이 만들어짐.
 */
const BASE = import.meta.env.BASE_URL
const FONT = 'Malgun Gothic'
const BG = '000000'
const WHITE = 'F5F5F7'
const MUTED = 'A1A1A6'
const DIM = '86868B'
const BLUE = '2997FF'
const CARD = '1D1D1F'

/** 종목마다 바탕 · 강조색 (2026-12-14 교사: '종목다운 PPT'). 없는 종목은 검은 화면 + 파랑 */
const THEMES: Record<string, { bg: string; accent: string; card: string }> = {
  basketball: { bg: '17110B', accent: 'FF7A1A', card: '2B2016' }, // 마루 · 주황 공
  badminton: { bg: '0D1A18', accent: '22B3A2', card: '1A2B28' }, // 배드민턴 · 청록
  volleyball: { bg: '0E1622', accent: '3B8BEB', card: '1B2636' }, // 배구 · 파랑
  netball: { bg: '14101C', accent: 'A066D8', card: '251C30' }, // 넷볼 · 보라
  football: { bg: '0F1A12', accent: '3DBE5B', card: '1C2B20' }, // 잔디 · 초록
}

interface Img {
  data: string
  w: number
  h: number
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = fail
    im.src = src
  })
}

async function toPng(src: string, maxW: number, bg = '#000000'): Promise<Img> {
  const im = await loadImage(src)
  const w = Math.min(maxW, im.naturalWidth || maxW)
  const h = Math.round(((im.naturalHeight || maxW * 0.6) / (im.naturalWidth || maxW)) * w)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(im, 0, 0, w, h)
  return { data: c.toDataURL(src.endsWith('.jpg') ? 'image/jpeg' : 'image/png', 0.88), w, h }
}

const svgPng = (svg: string, w: number) => toPng(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', `<svg width="${w}" `))}`, w)
const visualPng = (v: Visual) => svgPng(renderToStaticMarkup(createElement(RuleVisual, { v })), 1200)
const courtPng = (court: CourtId) => svgPng(renderToStaticMarkup(createElement(CourtDiagram, { court })), 1600)

/** 상자(x, y, w, h 인치) 안에 비율을 지켜 넣기 */
const fit = (img: Img, x: number, y: number, w: number, h: number) => {
  const s = Math.min(w / img.w, h / img.h)
  const iw = img.w * s
  const ih = img.h * s
  return { data: img.data, x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih }
}
/** 상자를 꽉 채우고 넘치는 쪽을 자르기 (표지 사진) */
const cover = (img: Img, x: number, y: number, w: number, h: number) => ({ data: img.data, x, y, w, h, sizing: { type: 'cover' as const, w, h } })

export async function downloadSportPptx(g: SportGuide): Promise<void> {
  const { default: PptxGenJS } = await import('pptxgenjs')
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE' // 13.33 × 7.5 in
  pptx.title = `${g.name} 수업자료`
  pptx.author = 'PE LOG'
  const T = THEMES[g.id] ?? { bg: BG, accent: BLUE, card: CARD }
  const keys0 = SPORT_KEYS[g.id]?.keys ?? []
  const keyImgs = keys0.length > 0 && keys0.every((k) => k.img)
  const eyebrow = (slide: ReturnType<typeof pptx.addSlide>, n: string, label: string, x: number, y: number, w: number) =>
    slide.addText(
      [
        ...(n ? [{ text: `${n}  `, options: { color: T.accent } }] : []),
        { text: label, options: { color: MUTED } },
      ],
      { x, y, w, h: 0.45, fontFace: FONT, fontSize: 16, bold: true },
    )
  const heading = (slide: ReturnType<typeof pptx.addSlide>, text: string, x: number, y: number, w: number, h = 1.1, size = 36) =>
    slide.addText(text, { x, y, w, h, fontFace: FONT, fontSize: size, bold: true, color: WHITE, valign: 'top', fit: 'shrink' })

  for (const s of buildSlides(g)) {
    const slide = pptx.addSlide()
    slide.background = { color: T.bg }
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.08, fill: { color: T.accent }, line: { color: T.accent } })
    if (s.kind === 'cover') {
      if (s.cover) {
        const img = await toPng(`${BASE}${s.cover.src}`, 1400)
        slide.addImage(cover(img, 0, 0.08, 7.6, 7.42))
        slide.addShape(pptx.ShapeType.rect, { x: 5.2, y: 0, w: 2.4, h: 7.5, fill: { color: T.bg, transparency: 40 }, line: { color: T.bg, transparency: 100 } })
        slide.addText(photoCredit(s.cover), { x: 0.2, y: 7.05, w: 7, h: 0.35, fontFace: FONT, fontSize: 9, color: DIM })
      }
      const x = s.cover ? 7.2 : 0.8
      slide.addText(s.group, { x, y: 1.7, w: 5.8, h: 0.5, fontFace: FONT, fontSize: 20, bold: true, color: MUTED })
      slide.addText(s.title, { x, y: 2.2, w: 5.8, h: 1.6, fontFace: FONT, fontSize: 66, bold: true, color: WHITE, fit: 'shrink' })
      slide.addText(s.sub, { x, y: 3.9, w: 5.8, h: 1, fontFace: FONT, fontSize: 20, color: MUTED, valign: 'top' })
      if (s.keys.length) slide.addText(s.keys.map((k, i) => ({ text: `${i + 1} ${k}`, options: { breakLine: true } })), { x, y: 5, w: 5.8, h: 1.6, fontFace: FONT, fontSize: 15, bold: true, color: WHITE, valign: 'top' })
      continue
    }
    if (s.kind === 'poster') {
      // 한 장 그림: 선생님 그림은 그대로, 앱 포스터는 SVG → PNG (1600 × 900 = 슬라이드와 같은 16:9)
      if (s.poster) {
        const img = await toPng(`${BASE}${s.poster.src}`, 2000)
        slide.addImage(fit(img, 0.2, 0.15, 12.93, s.poster.note ? 6.55 : 7.2))
        slide.addText(`${s.poster.credit}${s.poster.note ? ` · 바로잡기 — ${s.poster.note}` : ''}`, { x: 0.3, y: s.poster.note ? 6.75 : 7.05, w: 12.7, h: s.poster.note ? 0.7 : 0.35, fontFace: FONT, fontSize: 11, color: s.poster.note ? 'FFD60A' : DIM, align: 'center', valign: 'top', fit: 'shrink' })
      } else if (keyImgs) {
        // 핵심 규칙 그림(제목 · 키워드가 그림 안에 있음)을 2 × 2 · 한 줄로
        const cols = keys0.length === 4 ? 2 : Math.min(keys0.length, 3)
        const rows = Math.ceil(keys0.length / cols)
        const cw = (12.73 - (cols - 1) * 0.2) / cols
        const ch = (7.1 - (rows - 1) * 0.2) / rows
        for (const [i, k] of keys0.entries()) slide.addImage(fit(await toPng(`${BASE}${k.img}`, 1200), 0.3 + (i % cols) * (cw + 0.2), 0.25 + Math.floor(i / cols) * (ch + 0.2), cw, ch))
      } else {
        const img = await toPng(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(rulePosterSvg(g))}`, 2400)
        slide.addImage({ data: img.data, x: 0, y: 0, w: 13.33, h: 7.5 })
      }
      continue
    }
    if (s.kind === 'key') {
      if (s.key.img) {
        // 가르치는 그림(제목 · 키워드 포함)이 장 전체 — 설명은 발표자 노트
        slide.addImage(fit(await toPng(`${BASE}${s.key.img}`, 1800), 0.25, 0.2, 12.83, 7.2))
        slide.addNotes([s.key.line, s.key.why, `[${s.key.ref}]`].filter(Boolean).join('\n'))
        continue
      }
      slide.addImage(fit(await visualPng(s.key.visual), 0.4, 0.6, 6.8, 6.3))
      eyebrow(slide, String(s.no), `핵심 규칙 · ${s.total}가지 중`, 7.6, 1.2, 5.3)
      heading(slide, s.key.title, 7.6, 1.7, 5.3, 1.2, 38)
      slide.addText(s.key.line, { x: 7.6, y: 3, w: 5.3, h: 1.8, fontFace: FONT, fontSize: 22, bold: true, color: WHITE, valign: 'top', fit: 'shrink' })
      if (s.key.why) slide.addText(s.key.why, { x: 7.6, y: 4.8, w: 5.3, h: 1.3, fontFace: FONT, fontSize: 16, color: MUTED, valign: 'top', fit: 'shrink' })
      slide.addText(`[${s.key.ref}]`, { x: 7.6, y: 6.2, w: 5.3, h: 0.4, fontFace: FONT, fontSize: 13, bold: true, color: DIM })
      continue
    }
    if (s.kind === 'quiz') {
      eyebrow(slide, `Q${s.no}`, `O / X 퀴즈 · ${s.total}문제`, 0.8, 0.8, 11.7)
      slide.addText(s.quiz.q, { x: 0.8, y: 1.4, w: 11.7, h: 1.8, fontFace: FONT, fontSize: 34, bold: true, color: WHITE, align: 'center', valign: 'middle', fit: 'shrink' })
      for (const [k, m] of (['O', 'X'] as const).entries()) {
        const right = (m === 'O') === s.quiz.a
        slide.addShape(pptx.ShapeType.ellipse, { x: 4.6 + k * 2.6, y: 3.4, w: 1.6, h: 1.6, fill: { color: right ? (m === 'O' ? '30D158' : 'FF453A') : '2C2C2E' }, line: { color: T.bg } })
        slide.addText(m, { x: 4.6 + k * 2.6, y: 3.4, w: 1.6, h: 1.6, fontFace: FONT, fontSize: 54, bold: true, color: right ? T.bg : '48484A', align: 'center', valign: 'middle' })
      }
      slide.addText(`${s.quiz.why}  [${s.quiz.ref}]`, { x: 1.2, y: 5.4, w: 10.9, h: 1.2, fontFace: FONT, fontSize: 20, color: WHITE, align: 'center', valign: 'top', fit: 'shrink' })
      slide.addNotes('정답 동그라미가 칠해져 있어요. 수업에서는 먼저 손을 들게 한 뒤 보여 주세요.')
      continue
    }
    if (s.kind === 'sources') {
      heading(slide, s.title, 0.6, 0.4, 12, 0.8, 30)
      const lines = [
        ...s.sources.map((x) => ({ text: `${x.label} (${x.edition})\n${x.url}`, options: { bullet: true, breakLine: true } })),
        ...s.photos.filter((p) => !p.ai).map((p) => ({ text: `${photoCredit(p)} · ${p.url}`, options: { bullet: true, breakLine: true } })),
        ...s.posters.map((p) => ({ text: `그림: ${p.title} — ${p.credit}`, options: { bullet: true, breakLine: true } })),
        ...(keyImgs || s.photos.some((p) => p.ai) ? [{ text: '장면 그림: AI 생성(Google Gemini) — 규칙과 맞는지 PE LOG가 한 장씩 확인한 참고 그림', options: { bullet: true, breakLine: true } }] : []),
        { text: '경기장 · 핵심 규칙 그림은 규칙서 내용으로 PE LOG가 직접 그림. 규칙 요약은 규칙서를 읽고 쉬운 말로 줄인 것(원문 아님).', options: { breakLine: true } },
      ]
      slide.addText(lines, { x: 0.6, y: 1.3, w: 12.1, h: 5.8, fontFace: FONT, fontSize: 13, color: WHITE, valign: 'top', paraSpaceAfter: 6 })
      continue
    }
    // 절
    const fp = s.figure?.kind === 'photo' ? PHOTOS[s.figure.photo] : null
    // 삽화 · 도식은 자르지 않고 오른쪽 흰 칸에 (경기장 그림처럼)
    const ill = fp?.illust ? fp : null
    const photo = ill ? null : fp
    const court = s.figure?.kind === 'court' ? s.figure : null
    let x = 0.6
    let w = 12.1
    const notes = s.notes?.map((it) => `• ${it.t}${it.ref ? ` [${it.ref}]` : ''}`).join('\n')
    if (ill && teachImage(s)) {
      // 가르치는 그림(제목 · 키워드가 그림 안에)이 장 전체 — 키워드 · 문장은 발표자 노트
      slide.addImage(fit(await toPng(`${BASE}${ill.src}`, 1800), 0.25, 0.2, 12.83, 7.2))
      slide.addNotes([s.items.map((it) => it.t).join(' / '), notes].filter(Boolean).join('\n'))
      continue
    }
    if (photo) {
      // 키워드 장은 그림이 주인공 — 더 넓게
      const pw = s.notes ? 7 : 6
      const img = await toPng(`${BASE}${photo.src}`, 1400)
      slide.addImage(cover(img, 0, 0.08, pw, 7.42))
      slide.addShape(pptx.ShapeType.rect, { x: pw - 1.4, y: 0, w: 1.4, h: 7.5, fill: { color: T.bg, transparency: 45 }, line: { color: T.bg, transparency: 100 } })
      slide.addText(photoCredit(photo), { x: 0.2, y: 7.05, w: pw - 0.4, h: 0.35, fontFace: FONT, fontSize: 9, color: DIM })
      x = pw + 0.4
      w = 13.33 - x - 0.4
    } else if (ill && s.figure) {
      w = 5.9
      const img = await toPng(`${BASE}${ill.src}`, 1200, '#ffffff')
      slide.addShape(pptx.ShapeType.roundRect, { x: 6.8, y: 1.0, w: 6, h: 5.6, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF' }, rectRadius: 0.15 })
      const box = fit(img, 6.95, 1.15, 5.7, 5.3)
      slide.addImage(box)
      slide.addText(`${s.figure.caption}
${photoCredit(ill)}`, { x: 6.8, y: 6.65, w: 6, h: 0.7, fontFace: FONT, fontSize: 10, color: DIM, align: 'center', valign: 'top', fit: 'shrink' })
    } else if (court) {
      w = 5.9
      const img = await courtPng(court.court)
      const box = fit(img, 6.8, 1.2, 6, 5.4)
      slide.addImage(box)
      slide.addText(court.caption, { x: 6.8, y: box.y + box.h + 0.05, w: 6, h: 0.4, fontFace: FONT, fontSize: 11, color: DIM, align: 'center' })
    }
    eyebrow(slide, String(s.chapter), s.part ? `${s.title} · ${s.part}` : s.title, x, 0.35, w)
    heading(slide, s.lead ?? s.title, x, 0.8, w, 1.2, s.lead ? 26 : 34)
    let y = 2.1
    if (s.specs?.length) {
      const cols = s.specs.length > 3 ? 2 : 3
      const cw = (w - (cols - 1) * 0.15) / cols
      s.specs.forEach((sp, k) => {
        const cx = x + (k % cols) * (cw + 0.15)
        const cy = y + Math.floor(k / cols) * 0.95
        slide.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: cw, h: 0.85, fill: { color: T.card }, line: { color: T.card }, rectRadius: 0.08 })
        slide.addText([{ text: sp.label, options: { fontSize: 11, color: MUTED, breakLine: true } }, { text: sp.value, options: { fontSize: 17, bold: true, color: WHITE } }], { x: cx + 0.1, y: cy, w: cw - 0.2, h: 0.85, fontFace: FONT, valign: 'middle', fit: 'shrink' })
      })
      y += Math.ceil(s.specs.length / cols) * 0.95 + 0.15
    }
    if (s.notes) {
      slide.addText(
        s.items.flatMap((it) => [{ text: '■  ', options: { color: T.accent } }, { text: it.t, options: { breakLine: true } }]),
        { x, y, w, h: 7.2 - y, fontFace: FONT, fontSize: 26, bold: true, color: WHITE, valign: 'top', paraSpaceAfter: 18, fit: 'shrink' },
      )
      if (notes) slide.addNotes(notes)
      continue
    }
    slide.addText(
      s.items.flatMap((it) => [
        { text: it.t, options: { bullet: { code: '25CF' }, color: WHITE, breakLine: !it.ref } },
        ...(it.ref ? [{ text: `  [${it.ref}]`, options: { fontSize: 12, color: DIM, breakLine: true } }] : []),
      ]),
      { x, y, w, h: 7.2 - y, fontFace: FONT, fontSize: 18, valign: 'top', paraSpaceAfter: 8, fit: 'shrink' },
    )
  }
  await pptx.writeFile({ fileName: `${g.name} 수업자료.pptx` })
}
