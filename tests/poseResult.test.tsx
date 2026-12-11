// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import PoseResult from '../src/pages/tools/pose/PoseResult'
import { synthJump } from './fixtures/sljumpSynth'

afterEach(cleanup)

describe('PoseResult', () => {
  it('순간 칩 · 팔 흔들기 고칠 점 · 체공 시간을 보여 준다', () => {
    const { frames } = synthJump({ noArm: true })
    render(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" onNext={() => {}} />)
    for (const chip of ['최저점', '이륙', '최고점', '착지']) expect(screen.getByRole('button', { name: new RegExp(chip) })).toBeTruthy()
    expect(screen.getByText(/팔을 뒤로 크게 흔들었다가/)).toBeTruthy()
    expect(screen.getAllByText(/체공/).length).toBeGreaterThan(0)
  })
  it('사람이 없으면 안내만', () => {
    const frames = Array.from({ length: 30 }, (_, i) => ({ t: i / 30, pts: null }))
    render(<PoseResult url="blob:x" frames={frames} aspect={1} targets={{}} label="1번 시도" onNext={() => {}} />)
    expect(screen.getByText(/사람을 찾지 못했어요/)).toBeTruthy()
  })
})
