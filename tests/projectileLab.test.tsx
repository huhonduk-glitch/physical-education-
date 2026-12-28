// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { bestAngle, range } from '../src/lib/projectile'
import ProjectileLab from '../src/pages/body/ProjectileLab'

it('속도 · 각도 · 높이를 밀면 거리가 바뀐다', () => {
  render(<ProjectileLab />)
  const text = () => screen.getByRole('status').textContent!
  expect(text()).toContain(`${range(3.3, 35, 0.2).toFixed(2)} m`)
  fireEvent.change(screen.getByLabelText(/^각도/), { target: { value: '60' } })
  expect(text()).toContain(`${range(3.3, 60, 0.2).toFixed(2)} m`)
  fireEvent.change(screen.getByLabelText(/^높이/), { target: { value: '1' } })
  expect(text()).toContain(`${range(3.3, 60, 1).toFixed(2)} m`)
  expect(text()).toContain(`${bestAngle(3.3, 1).toFixed(0)}°`)
})
