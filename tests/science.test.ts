import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import changelog from '../public/changelog.json'
import BodyFigure from '../src/components/BodyFigure'
import { BOT_FAQ } from '../src/data/botFaq'
import { bodyDeckOf, BODY_DECKS, decksOfSport, type BodyFig } from '../src/data/bodyDecks'
import { PRINCIPLES } from '../src/data/principles'
import { sportOf } from '../src/data/sports'
import { bodyPptSlides, MODEL_SOURCE } from '../src/lib/bodySlides'
import { at, bestAngle, easiestShot, airTime, fall, overNet, range, shot, slowed } from '../src/lib/projectile'

describe('투사체 계산', () => {
  it('교재 예제와 같다 (OpenStax College Physics 2e 3.4: 25 m/s · 35° · 20 m 아래 → 3.96초)', () => {
    expect(fall(25, 35, 20)).toBeCloseTo(3.96, 2)
    expect(range(25, 35, 20)).toBeCloseTo(25 * Math.cos((35 * Math.PI) / 180) * 3.96, 0)
  })
  it('잘게 나눠 따라간 길과 같다', () => {
    const dt = 1e-5
    let [x, y, vy] = [0, 0.2, 3.3 * Math.sin((35 * Math.PI) / 180)]
    const vx = 3.3 * Math.cos((35 * Math.PI) / 180)
    while (y > 0) [x, y, vy] = [x + vx * dt, y + vy * dt, vy - 9.8 * dt]
    expect(range(3.3, 35, 0.2)).toBeCloseTo(x, 3)
  })
  it('같은 높이면 45°, 떨어지는 곳이 낮으면 45°보다 작을 때 가장 멀다', () => {
    expect(bestAngle(5, 0)).toBeCloseTo(45, 5)
    const a = bestAngle(3.3, 0.2)
    expect(a).toBeLessThan(45)
    for (const d of [-1, 1]) expect(range(3.3, a, 0.2)).toBeGreaterThan(range(3.3, a + d, 0.2))
  })
})

describe('슛 계산', () => {
  it('그 속도로 던지면 정말 링 가운데를 지난다', () => {
    for (const deg of [40, 52, 65]) {
      const { v, entry } = shot(4.225, 0.95, deg)
      const t = 4.225 / (v * Math.cos((deg * Math.PI) / 180))
      expect(at(v, deg, 0, t)[1]).toBeCloseTo(0.95, 6)
      const [a, b] = [at(v, deg, 0, t - 1e-5), at(v, deg, 0, t)]
      expect((Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI).toBeCloseTo(entry, 1)
    }
  })
  it('가장 느린 속도로 닿는 각도 앞뒤로는 더 빨라야 한다', () => {
    const e = easiestShot(4.225, 0.95)
    for (const d of [-2, 2]) expect(shot(4.225, 0.95, e + d).v).toBeGreaterThan(shot(4.225, 0.95, e).v)
    expect(e).toBeGreaterThan(45)
  })
})

describe('종목 자료 모두', () => {
  const sports = BODY_DECKS.filter((d) => d.sport)
  it('종목마다 실제 종목 화면이 있고, 활동과 출처 · 성취기준이 있다', () => {
    for (const d of sports) {
      expect(sportOf(d.sport!), d.id).toBeTruthy()
      expect(d.scenes.at(-1)!.title, d.id).toBe('직접 해 보기')
      expect(d.field).toBe('운동역학')
    }
  })
  it('만든 숫자에는 예시라고, 연구 인원은 노트에 적는다', () => {
    for (const d of sports)
      for (const s of d.scenes)
        for (const { k, fig } of s.steps) {
          if (fig.kind === 'calc' && !fig.study) expect(renderToStaticMarkup(createElement(BodyFigure, { fig })), k).toContain('예시 숫자')
          if ((fig.kind === 'calc' && fig.study) || fig.kind === 'bars') expect(s.notes.join(), `${d.id} ${s.title}`).toMatch(/\d+명|시뮬레이션|규칙/)
        }
  })
  it('PPT 제목이 낱말 가운데에서 끊기지 않게 짧다', () => {
    // 36pt 한글 8자 폭 (띄어쓰기 · 숫자 · 기호는 반 칸)
    const width = (t: string) => [...t].reduce((n, c) => n + (/[가-힣]/.test(c) ? 1 : 0.55), 0)
    for (const d of sports) for (const s of d.scenes) expect(width(s.title), `${d.id} ${s.title}`).toBeLessThanOrEqual(12.3) // 20pt 장 제목 한 줄
    for (const d of sports) for (const s of d.scenes) for (const x of s.steps) expect(width(x.k), `${d.id} ${x.k}`).toBeLessThanOrEqual(7.8)
  })
  it('사람들이 많이 쓰는 동작 이름은 운동학 용어로', () => {
    for (const d of sports) expect(JSON.stringify(d.scenes.map((s) => [s.title, s.steps])), d.id).not.toMatch(/무릎 펴기|팔꿈치 펴기|손목 꺾기|발목 펴기/)
  })
})

describe('제자리멀리뛰기 속 과학 원리', () => {
  const deck = () => bodyDeckOf('standing-long-jump')!
  it('운동역학의 종목 자료이고 육상 화면에서 연다', () => {
    expect(deck()).toMatchObject({ field: '운동역학', sport: 'athletics' })
  })
  it('원리 카드는 한 번만 쓰고 종목이 가져다 쓴다', () => {
    for (const id of ['ssc', 'force', 'impulse', 'chain', 'projectile', 'com'] as const)
      for (const s of PRINCIPLES[id].scenes) expect(deck().scenes, `${id} ${s.title}`).toContain(s)
  })
  it('원리마다 여섯 가지: 질문 · 그림 · 까닭 · 식과 계산 · 쓰는 법과 실수 · 확인 문제', () => {
    for (const [id, p] of Object.entries(PRINCIPLES)) {
      const notes = p.scenes.flatMap((s) => s.notes).join('\n')
      for (const mark of ['질문:', '왜:', '계산:', '쓰는 법:', '흔한 실수:']) expect(notes, `${id} ${mark}`).toContain(mark)
      expect(p.scenes.some((s) => s.steps.some((x) => x.fig.kind === 'calc')), id).toBe(true)
      expect(p.asks.length, id).toBeGreaterThan(0)
    }
  })
  it('연구 숫자는 저자 · 연도 · 대상과 함께, 만든 숫자는 예시라고 적는다', () => {
    const all = deck().scenes.flatMap((s) => s.notes)
    for (const n of ['21.2%', '3.4 cm', '19~27°']) {
      const line = all.find((x) => x.includes(n))
      expect(line, n).toMatch(/\d{4}/)
      expect(line, n).toMatch(/\d+명/)
    }
    for (const s of deck().scenes)
      for (const { fig } of s.steps) if (fig.kind === 'calc' && !fig.study) expect(renderToStaticMarkup(createElement(BodyFigure, { fig }))).toContain('예시 숫자')
  })
  it('교육과정에 없는 말은 심화로 표시하고 45° 오해를 가르치지 않는다', () => {
    for (const s of deck().scenes) if (/투사체|운동량|포물선/.test(s.title)) expect(s.title).toContain('심화')
    // 오해는 노트의 '흔한 실수'에서만 다룬다
    expect(JSON.stringify([deck().scenes.map((s) => [s.title, s.steps]), deck().asks.map((a) => [a.q, a.why])])).not.toMatch(/45°로 뛰어야|최적 각도는/)
  })
  it('거리 그림: 멀리뛰기는 cm까지, 야구 타구는 m까지만 적는다', () => {
    const svg = (v: number) => renderToStaticMarkup(createElement(BodyFigure, { fig: { kind: 'paths', paths: [{ name: 'a', v, deg: 30, h: 1 }], text: '' } }))
    expect(svg(3)).toMatch(/→ \d\.\d\d m/)
    expect(svg(30)).toContain('→ 81 m')
  })
  it('PPT 출처는 한 장에 8개까지, 빠지는 것 없이 나눈다', () => {
    const src = bodyPptSlides(deck()).flatMap((s) => (s.kind === 'sources' ? [s.sources] : []))
    expect(src.length).toBe(2)
    expect(src.flat()).toEqual([...deck().sources, MODEL_SOURCE])
    for (const x of src) expect(x.length).toBeLessThanOrEqual(8)
  })
  it('그림마다 글자가 30 이상(PPT 18pt)이고 화면 밖으로 나가지 않는다', () => {
    for (const d of BODY_DECKS.filter((x) => x.sport))
      for (const s of d.scenes)
        for (const { k, fig } of s.steps) {
          const svg = renderToStaticMarkup(createElement(BodyFigure, { fig }))
          expect(svg, k).not.toMatch(/NaN|undefined/)
          for (const m of svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" font-size="([\d.]+)"/g)) {
            expect(Number(m[3]), k).toBeGreaterThanOrEqual(30)
            expect(Number(m[1]) >= 0 && Number(m[1]) <= 1000 && Number(m[2]) >= 15 && Number(m[2]) <= 685, `${k} ${m[0]}`).toBe(true)
          }
        }
  })
})

describe('농구 슛 속 과학 원리', () => {
  const deck = () => bodyDeckOf('basketball-shot')!
  it('농구 화면에서 열고 원리 카드를 가져다 쓴다', () => {
    expect(deck()).toMatchObject({ field: '운동역학', sport: 'basketball' })
    for (const s of [PRINCIPLES.projectile.scenes[0], PRINCIPLES.chain.scenes[0], ...PRINCIPLES.spin.scenes]) expect(deck().scenes, s.title).toContain(s)
  })
  it('링이 보이는 폭은 규칙 치수로 계산한 값이다 (FIBA 장비 1.2.1: 안지름 450 mm)', () => {
    const svg = (deg: number) => renderToStaticMarkup(createElement(BodyFigure, { fig: { kind: 'ring', deg, text: '' } }))
    expect(svg(90)).toContain('45.0 cm')
    expect(svg(45)).toContain('31.8 cm')
    expect(svg(35)).toContain('25.8 cm')
  })
})

describe('연구를 부풀려 읽지 않게', () => {
  it('SSC 연구는 수직 점프 높이라고 화면 · 문제 · 노트에 모두 적는다', () => {
    const s = PRINCIPLES.ssc.scenes[0]
    expect(renderToStaticMarkup(createElement(BodyFigure, { fig: s.steps[2].fig }))).toContain('수직 점프')
    expect(s.notes.join()).toContain('멀리뛰기 거리를 잰 연구가 아니')
    expect(PRINCIPLES.ssc.asks[0].q).toContain('수직 점프')
    expect(PRINCIPLES.ssc.asks[0].q).not.toContain('기록')
  })
  it('고관절은 처음 나올 때 엉덩관절과 함께 적는다', () => {
    for (const d of BODY_DECKS) {
      const text = d.scenes.flatMap((s) => [...s.steps.flatMap((x) => [x.k, x.line]), ...s.notes]).join('\n')
      if (text.includes('고관절')) expect(text, d.id).toContain('고관절(엉덩관절)')
    }
  })
})

it('땅콩이와 업데이트 소식의 바로가기는 앱 주소(/로 시작)이고, 과학 원리 자료는 실제로 있다', () => {
  const links = [...BOT_FAQ.flatMap((f) => f.links ?? []), ...changelog.entries.flatMap((e) => e.items as { to?: string }[])].flatMap((l) => (l.to ? [l.to] : []))
  for (const to of links) {
    expect(to).toMatch(/^\//)
    const deck = /^\/(?:mechanics|body)\/([^/?]+)$/.exec(to)
    if (deck) expect(bodyDeckOf(deck[1]), to).toBeTruthy()
  }
})

describe('배구 속 과학 원리', () => {
  const deck = () => bodyDeckOf('volleyball-skills')!
  const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
  it('배구 화면에서 열고 원리 카드를 가져다 쓴다', () => {
    expect(deck()).toMatchObject({ field: '운동역학', sport: 'volleyball' })
    for (const s of [PRINCIPLES.ssc.scenes[1], ...PRINCIPLES.air.scenes, PRINCIPLES.impulse.scenes[1]]) expect(deck().scenes, s.title).toContain(s)
  })
  it('네트를 넘는 곧은 길: 높이 칠수록 가까이 떨어진다', () => {
    const near = overNet(1, 3, 2.24)
    expect(near).toBeCloseTo(2.947, 2)
    // 때린 곳 · 네트 위 · 떨어진 곳이 한 직선
    expect(3 - ((3 - 0) / (1 + near)) * 1).toBeCloseTo(2.24, 9)
    expect(overNet(1, 2.6, 2.24)).toBeGreaterThan(near)
  })
  it('톱스핀은 아래로, 백스핀은 위로 힘을 받는다 (같은 시간 → 같은 길이라는 틀린 설명은 쓰지 않는다)', () => {
    expect(svg({ kind: 'spin', dir: 'top', on: 'air', text: '' })).toContain('아래로 미는 힘')
    expect(svg({ kind: 'spin', dir: 'back', on: 'air', text: '' })).toContain('위로 미는 힘')
    const notes = PRINCIPLES.air.scenes.flatMap((s) => s.notes).join()
    expect(notes).toContain('반대쪽으로')
    expect(notes).toMatch(/동시에 만나.*사실이 아니/)
  })
})

describe('축구 킥 속 과학 원리', () => {
  const deck = () => bodyDeckOf('soccer-kick')!
  const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
  it('축구 화면에서 열고 원리 카드를 가져다 쓴다', () => {
    expect(deck()).toMatchObject({ field: '운동역학', sport: 'football' })
    for (const s of [...PRINCIPLES.balance.scenes, PRINCIPLES.air.scenes[0]]) expect(deck().scenes, s.title).toContain(s)
  })
  it('무게중심이 기저면 안이면 버티고 밖이면 넘어진다', () => {
    expect(svg({ kind: 'base', half: 0.15, com: [0.05, 0.9], text: '' })).toContain('버틴다')
    expect(svg({ kind: 'base', half: 0.15, com: [0.25, 0.9], text: '' })).toContain('넘어간다')
  })
  it('공의 오른쪽을 차면 왼쪽으로 휜다 (위에서 본 회전과 힘의 방향이 같다)', () => {
    expect(svg({ kind: 'strike', at: 'right', text: '' })).toContain('왼쪽으로 휜다')
    expect(svg({ kind: 'strike', at: 'left', text: '' })).toContain('오른쪽으로 휜다')
    expect(svg({ kind: 'strike', at: 'mid', text: '' })).toContain('돌지 않는다')
  })
})

describe('배드민턴 · 탁구 속 과학 원리', () => {
  const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
  it('종목 화면에서 열고 원리 카드를 가져다 쓴다', () => {
    const [b, t] = [bodyDeckOf('badminton-smash')!, bodyDeckOf('table-tennis-drive')!]
    expect([b.sport, t.sport]).toEqual(['badminton', 'tabletennis'])
    for (const s of PRINCIPLES.drag.scenes) expect(b.scenes, s.title).toContain(s)
    for (const s of [PRINCIPLES.air.scenes[0], PRINCIPLES.spin.scenes[0]]) expect(t.scenes, s.title).toContain(s)
  })
  it('셔틀콕은 4.6 m마다 속도가 약 37%로 줄어든다', () => {
    expect(slowed(50, 0, 4.6)).toBe(50)
    expect(slowed(50, 4.6, 4.6) / 50).toBeCloseTo(0.368, 3)
    // 저항이 속도의 제곱에 비례한다는 식을 잘게 나눠 더해도 같은 값
    let [v, x] = [50, 0]
    while (x < 5) { const dt = 1e-5; v -= (v * v / 4.6) * dt; x += v * dt }
    expect(v).toBeCloseTo(slowed(50, 5, 4.6), 1)
  })
  it('톱스핀은 라켓에서 위로, 백스핀은 아래로 튄다', () => {
    expect(svg({ kind: 'spin', dir: 'top', on: 'racket', text: '' })).toContain('위로 튄다')
    expect(svg({ kind: 'spin', dir: 'back', on: 'racket', text: '' })).toContain('아래로 튄다')
  })
})

describe('달리기 속 과학 원리', () => {
  const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
  it('육상 화면에서 열고 원리 카드를 가져다 쓴다', () => {
    const d = bodyDeckOf('sprint-run')!
    expect(d).toMatchObject({ field: '운동역학', sport: 'athletics' })
    for (const s of [PRINCIPLES.force.scenes[0], PRINCIPLES.force.scenes[2]]) expect(d.scenes, s.title).toContain(s)
  })
  it('같은 힘도 기울일수록 앞으로 미는 몫이 크다', () => {
    const [low, high] = [svg({ kind: 'lean', deg: 60, n: 1000, text: '' }), svg({ kind: 'lean', deg: 80, n: 1000, text: '' })]
    expect(low).toContain('앞으로 500 N')
    expect(low).toContain('위로 866 N')
    expect(high).toContain('앞으로 174 N')
  })
})

describe('체조 속 과학 원리', () => {
  it('체조 화면에서 열고 원리 카드를 가져다 쓴다', () => {
    const d = bodyDeckOf('gymnastics-turn')!
    expect(d).toMatchObject({ field: '운동역학', sport: 'gymnastics' })
    for (const s of [...PRINCIPLES.rotation.scenes, PRINCIPLES.balance.scenes[0], PRINCIPLES.impulse.scenes[1]]) expect(d.scenes, s.title).toContain(s)
  })
  it('몸을 모으면 느린 회전이 빨라진다: 관성 × 회전수는 그대로', () => {
    const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
    expect(svg({ kind: 'tuck', on: 'open', text: '' })).toContain('느리게 돈다')
    expect(svg({ kind: 'tuck', on: 'tuck', text: '' })).toContain('빠르게 돈다')
    const calc = PRINCIPLES.rotation.scenes[0].steps.map((s) => s.fig).find((f) => f.kind === 'calc')!
    expect(JSON.stringify(calc)).toContain('12 × 1 = 12')
    expect(JSON.stringify(calc)).toContain('12 ÷ 4 = 3')
  })
})

describe('야구 · 핸드볼 · 테니스 속 과학 원리', () => {
  it('종목 화면에서 열고 원리 카드를 가져다 쓴다', () => {
    const [b, h, t] = ['baseball-batting', 'handball-shot', 'tennis-serve'].map((x) => bodyDeckOf(x)!)
    expect([b.sport, h.sport, t.sport]).toEqual(['baseball', 'handball', 'tennis'])
    expect(b.scenes.map((s) => s.steps)).toContain(PRINCIPLES.rotation.scenes[0].steps)
    expect(h.scenes.flatMap((s) => s.steps)).toContain(PRINCIPLES.impulse.scenes[0].steps[1])
    expect(t.scenes).toContain(PRINCIPLES.air.scenes[0])
  })
  it('야구 타격은 소프트볼 · 티볼 화면에서도 열린다', () => {
    expect(decksOfSport('softball').map((d) => d.id)).toEqual(['baseball-batting'])
    expect(decksOfSport('teeball').map((d) => d.id)).toEqual(['baseball-batting'])
    expect(decksOfSport('baseball')).toHaveLength(1)
    expect(decksOfSport('nosuch')).toEqual([])
  })
  it('곧게 가는 서브는 약 2.61 m보다 높아야 서비스 칸(6.40 m)에 떨어진다', () => {
    expect(overNet(11.885, 2.61, 0.914)).toBeCloseTo(6.4, 1)
    expect(overNet(11.885, 2.5, 0.914)).toBeGreaterThan(6.4)
    expect(overNet(11.885, 2.8, 0.914)).toBeLessThan(6.4)
  })
})

describe('줄넘기 · 플라잉디스크 속 과학 원리', () => {
  const svg = (fig: BodyFig) => renderToStaticMarkup(createElement(BodyFigure, { fig }))
  it('종목 화면에서 열고 원리 카드를 가져다 쓴다', () => {
    expect(bodyDeckOf('jump-rope')!.sport).toBe('jumprope')
    expect(bodyDeckOf('jump-rope')!.scenes).toContain(PRINCIPLES.ssc.scenes[2])
    expect(bodyDeckOf('flying-disc')!.sport).toBe('discgolf')
    expect(decksOfSport('ultimate').map((d) => d.id)).toEqual(['flying-disc'])
  })
  it('떠 있는 시간: 4배 높이 뛰어야 2배 오래 뜬다', () => {
    expect(airTime(0.03)).toBeCloseTo(0.156, 3)
    expect(airTime(0.12) / airTime(0.03)).toBeCloseTo(2, 9)
  })
  it('원반 그림: 돌면 수평, 안 돌면 뒤집힌다', () => {
    expect(svg({ kind: 'disc', on: 'spin', text: '' })).toContain('기울지 않는다')
    expect(svg({ kind: 'disc', on: 'flip', text: '' })).toContain('뒤집힌다')
    expect(svg({ kind: 'disc', on: 'lift', text: '' })).toContain('위로 미는 힘')
  })
})

it('줄넘기 연구 숫자는 원문 그대로: 닿은 시간 0.28초, 떠 있는 시간 여 0.21 · 남 0.25초', () => {
  const s = JSON.stringify(bodyDeckOf('jump-rope'))
  expect(s).toContain('여 0.21 · 남 0.25초')
  expect(s).not.toContain('0.20초')
})

describe('공통 장면을 가져다 쓴 자료에 다른 종목 말이 남지 않는다', () => {
  const WRONG: Record<string, string[]> = {
    'baseball-batting': ['1.28 m', '3.3 m/s', '["공의 질량","0.4 kg"]', '공중에서 힘을 주면'],
    'handball-shot': ['기록이 늘어요', '["몸의 질량"'],
    'flying-disc': ['자전거', '클리어', '높은 서브'],
    'sprint-run': ['멀리뛰기에는', '팔을 흔들기'],
    'soccer-kick': ['코트 안', '같은 서브도'],
    'badminton-smash': ['부딪칠 때'],
    'jump-rope': ['앉으며 버틴다', '앞에서 배운'],
    'basketball-shot': ['멀리 못 갈까요'],
  }
  it.each(Object.entries(WRONG))('%s', (id, words) => {
    const s = JSON.stringify(bodyDeckOf(id))
    for (const w of words) expect(s.includes(w), w).toBe(false)
  })
  it('회전 계산은 축구공 · 농구공 예시라고 적는다', () => {
    const s = JSON.stringify(PRINCIPLES.air.scenes[0])
    expect(s).toContain('["축구공의 질량","0.4 kg"]')
    expect(JSON.stringify(PRINCIPLES.spin.scenes[0].notes)).toContain('농구공만 한')
  })
  it('야구 타구는 야구 속도로 계산하고 공기를 뺐다고 화면에 적는다', () => {
    const s = bodyDeckOf('baseball-batting')!.scenes.find((x) => x.title === '타구의 속도와 각도')!
    for (const st of s.steps) expect((st.fig as { text: string }).text).toContain('공기를 뺀')
    expect(s.notes.join()).toContain(`${range(40, 30, 1).toFixed(0)} m`)
  })
})
