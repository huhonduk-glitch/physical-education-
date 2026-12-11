import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MP_LOG_URL, noMediapipeLog, stripMediapipeLog } from '../scripts/no-mediapipe-log'

const bundle = readFileSync(new URL('../node_modules/@mediapipe/tasks-vision/vision_bundle.mjs', import.meta.url), 'utf8')

describe('MediaPipe 사용 통계 보내기 막기 (CLAUDE.md 0-4)', () => {
  it('설치된 MediaPipe에서 Google 기록 주소를 없앤다', () => {
    expect(bundle).toContain(MP_LOG_URL)
    const out = stripMediapipeLog(bundle)
    expect(out).not.toContain('odml.pa.googleapis.com') // type.googleapis.com/… 은 자료형 이름이라 남아도 됨
    expect(out).toContain('about:invalid')
  })
  it('주소가 없거나 여러 곳이면 멈춘다 — 판이 바뀌면 사람이 다시 확인', () => {
    expect(() => stripMediapipeLog('const a = 1')).toThrow()
    expect(() => stripMediapipeLog(`${MP_LOG_URL} ${MP_LOG_URL}`)).toThrow()
  })
  it('MediaPipe 파일에만 적용한다', () => {
    const t = noMediapipeLog().transform as (code: string, id: string) => { code: string } | undefined
    expect(t(`x="${MP_LOG_URL}"`, '/src/mine.ts')).toBeUndefined()
    expect(t(bundle, '/node_modules/@mediapipe/tasks-vision/vision_bundle.mjs')?.code).toContain('about:invalid')
  })
  it('빌드 결과에 주소가 남으면 빌드를 멈춘다', () => {
    const plugin = noMediapipeLog()
    const errors: string[] = []
    const ctx = { error: (m: string) => { errors.push(m); throw new Error(m) } }
    const gen = plugin.generateBundle as (this: typeof ctx, o: unknown, b: Record<string, unknown>) => void
    expect(() => gen.call(ctx, {}, { 'a.js': { type: 'chunk', fileName: 'a.js', code: `fetch("${MP_LOG_URL}")` } })).toThrow()
    expect(errors[0]).toContain('a.js')
    expect(() => gen.call(ctx, {}, { 'b.js': { type: 'chunk', fileName: 'b.js', code: 'ok' } })).not.toThrow()
  })
})
