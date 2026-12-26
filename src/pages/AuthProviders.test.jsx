import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SignupPage from './SignupPage'
import LoginPage from './LoginPage'

vi.mock('../components/Turnstile', () => ({ default: () => null }))
vi.mock('../stores/authStore', () => ({ useAuthStore: selector => selector({ setAuth: vi.fn() }) }))
vi.mock('../lib/api', () => ({
  authAPI: {},
  oauthUrl: provider => 'https://api.example.invalid/api/auth/oauth/' + provider,
}))

afterEach(() => {
  cleanup()
  window.history.replaceState({}, '', '/')
})

describe('account creation providers', () => {
  it('still supports Google and email signup but does not offer GitHub registration', () => {
    render(<MemoryRouter><SignupPage /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Google' })).toHaveAttribute('href',
      'https://api.example.invalid/api/auth/oauth/google')
    expect(screen.queryByRole('link', { name: /github/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument()
  })
  it('preserves the existing GitHub sign-in route and explains its purpose', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /github \(existing accounts\)/i })).toHaveAttribute('href',
      'https://api.example.invalid/api/auth/oauth/github')
    expect(screen.getByRole('link', { name: 'Google' })).toBeInTheDocument()
  })
  it('explains the rejected GitHub registration with an account creation option', () => {
    window.history.replaceState({}, '', '/login?oauth_error=github_registration_closed')
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    expect(screen.getByText(/New GitHub registrations are closed/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create account' })).toBeInTheDocument()
  })
})
