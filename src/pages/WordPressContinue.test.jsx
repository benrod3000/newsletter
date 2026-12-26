import { StrictMode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import WordPressContinue from './WordPressContinue'

const setAuth = vi.hoisted(() => vi.fn())
vi.mock('../stores/authStore', () => ({ useAuthStore: selector => selector({ setAuth }) }))
vi.mock('../components/Turnstile', () => ({ default: () => null }))
vi.mock('../lib/api', () => ({ oauthUrl: () => '/' }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  setAuth.mockClear()
})

function open(body, ok = true) {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok, json: async () => body })))
  render(<StrictMode><MemoryRouter initialEntries={['/oauth/wordpress/continue?redirect=/elsewhere']}>
    <Routes>
      <Route path="/oauth/wordpress/continue" element={<WordPressContinue />} />
      <Route path="/dashboard" element={<p>Dashboard</p>} />
    </Routes>
  </MemoryRouter></StrictMode>)
}

const member = { token: 'fixture', workspaceId: 'workspace', email: 'pilot@example.invalid', role: 'owner' }

it('redeems once under StrictMode and opens the dashboard', async () => {
  open({ step: 'signed-in', ...member })
  await screen.findByText('Dashboard')
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith('/api/auth/oauth/wordpress/exchange',
    expect.objectContaining({ method: 'POST', credentials: 'same-origin', redirect: 'error' }))
  expect(setAuth).toHaveBeenCalledWith(member)
})

it('opens the existing authenticator form without granting access', async () => {
  open({ step: 'totp-pending', partialToken: 'challenge' })
  await screen.findByLabelText(/authentication code/i)
  expect(setAuth).not.toHaveBeenCalled()
})

it.each([
  [{ step: 'signed-in', ...member }, false],
  [{ step: 'signed-in', ...member, role: '' }, true],
  [{ step: 'totp-pending', partialToken: 'challenge', ...member }, true],
])('does not open a workspace for an expired or invalid response %j', async (body, ok) => {
  open(body, ok)
  await screen.findByRole('alert')
  expect(setAuth).not.toHaveBeenCalled()
})
