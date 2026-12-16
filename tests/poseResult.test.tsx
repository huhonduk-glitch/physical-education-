// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PoseResult from '../src/pages/tools/pose/PoseResult'
import { synthJump } from './fixtures/sljumpSynth'

// AI 평가 카드는 앱 설정(useApp)이 필요해 여기서는 빼고 본다 (AI 요청 · 답 읽기는 tests/motionAi.test.ts)
vi.mock('../src/pages/tools/pose/AiCoach', () => ({ default: () => null }))

afterEach(cleanup)

describe('PoseResult', () => {
  it('순간 칩 · 팔 흔들기 고칠 점 · 체공 시간을 보여 준다', () => {
    const { frames } = synthJump({ noArm: true })
    render(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" height="" onHeight={() => {}} onNext={() => {}} />)
    const moments = within(screen.getByRole('group', { name: '순간' }))
    for (const chip of ['최저점', '이륙', '최고점', '착지']) expect(moments.getByRole('button', { name: new RegExp(chip) })).toBeTruthy()
    expect(screen.getByText(/팔을 뒤로 크게 흔들었다가/)).toBeTruthy()
    expect(screen.getAllByText(/체공/).length).toBeGreaterThan(0)
  })
  it('사람이 없으면 안내만', () => {
    const frames = Array.from({ length: 30 }, (_, i) => ({ t: i / 30, pts: null }))
    render(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" height="" onHeight={() => {}} onNext={() => {}} />)
    expect(screen.getByText(/사람을 찾지 못했어요/)).toBeTruthy()
  })
})

describe('PoseResult 분석판', () => {
  it('키를 넣으면 어림 기록(cm) · 이륙 속도(m/s)를, 없으면 체공 시간을 크게', () => {
    const { frames } = synthJump()
    const { rerender } = render(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" height="" onHeight={() => {}} onNext={() => {}} />)
    expect(screen.getByText('체공 시간', { selector: 'p' })).toBeTruthy()
    expect(screen.getAllByText('키 필요').length).toBeGreaterThan(0)
    rerender(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" height="170" onHeight={() => {}} onNext={() => {}} />)
    expect(screen.getByText(/어림 기록/)).toBeTruthy()
    expect(screen.getByText(/m\/s$/, { selector: 'dd' })).toBeTruthy()
  })
  it('단계 5개 탭과 체크 목록', () => {
    const { frames } = synthJump()
    render(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" height="" onHeight={() => {}} onNext={() => {}} />)
    const stages = within(screen.getByRole('group', { name: '단계' }))
    for (const name of ['준비', '웅크리기', '밀기', '비행', '착지']) expect(stages.getByRole('button', { name })).toBeTruthy()
    expect(screen.getByRole('button', { name: '팔 뒤로 빼기' })).toBeTruthy()
  })
})

describe('PoseResult 직접 고르기 · 재생', () => {
  it('착지를 못 찾으면 안내하고, 칩을 눌러 지금 장면을 착지로 정할 수 있다', () => {
    const { frames } = synthJump({ cutBeforeLanding: true })
    render(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" height="" onHeight={() => {}} onNext={() => {}} />)
    expect(screen.getByText(/착지 순간을 직접 골라 주세요/)).toBeTruthy()
    const chip = within(screen.getByRole('group', { name: '순간' })).getByRole('button', { name: /착지/ }) as HTMLButtonElement
    expect(chip.disabled).toBe(false)
  })
  it('재생 중에 화면이 다시 그려져도 뼈대 그리기가 이어진다', () => {
    const queue = new Map<number, FrameRequestCallback>()
    let id = 0
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => (queue.set(++id, cb), id))
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((k) => void queue.delete(k))
    const { frames } = synthJump()
    const { container } = render(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" height="" onHeight={() => {}} onNext={() => {}} />)
    const v = container.querySelector('video')!
    Object.defineProperty(v, 'paused', { configurable: true, get: () => false })
    act(() => void v.dispatchEvent(new Event('play')))
    expect(queue.size).toBe(1)
    raf.mockRestore()
    caf.mockRestore()
  })
})
