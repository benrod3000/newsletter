import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import SignupPage from './SignupPage'
import { rememberSetup, signupDestination, takeSetup, wordpressEntry } from '../lib/signup-setup'

const mocks = vi.hoisted(() => ({ signup: vi.fn(), setAuth: vi.fn() }))
vi.mock('../lib/api', () => ({ authAPI: { signup: mocks.signup }, oauthUrl: name => '/' + name }))
vi.mock('../stores/authStore', () => ({ useAuthStore: select => select({setAuth:mocks.setAuth}) }))
vi.mock('../components/Turnstile', () => ({ default: ({onVerify}) =>
  <button type="button" onClick={() => onVerify('fixture')}>Pass challenge</button> }))

afterEach(() => { cleanup(); sessionStorage.clear(); vi.restoreAllMocks() })

it.each([true, false, 'wordpress'])('respects the optional setup choice after email signup: %s', async selected => {
  mocks.signup.mockResolvedValue({data:{workspaceId:'a',role:'owner',token:'fixture'}})
  render(<MemoryRouter initialEntries={[selected === 'wordpress' ? '/signup?setup=wordpress' : '/signup']}><Routes>
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/dashboard" element={<p>Overview</p>} />
    <Route path="/dashboard/widgets" element={<p>Capture Forms</p>} />
  </Routes></MemoryRouter>)
  if (selected === 'wordpress') {
    expect(screen.getByRole('link', {name:/Already have an account/})).toHaveAttribute('href', '/login?setup=wordpress')
    expect(screen.queryByRole('checkbox', {name:/I use Squarespace/})).toBeNull()
  }
  if (selected === true) fireEvent.click(screen.getByRole('checkbox',{name:/I use Squarespace/}))
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), {target:{value:'owner@example.invalid'}})
  fireEvent.change(document.querySelector('input[type=password]'), {target:{value:'fictional signup test'}})
  fireEvent.click(screen.getByText('Pass challenge'))
  fireEvent.click(screen.getByRole('button',{name:'Create Account'}))
  expect(await screen.findByText(selected ? 'Capture Forms' : 'Overview')).toBeVisible()
})

it('consumes the setup hint once and ignores expired choices or read-only roles', () => {
  const clock = vi.spyOn(Date, 'now').mockReturnValue(1000000)
  rememberSetup(true)
  expect(takeSetup()).toBe(true)
  expect(takeSetup()).toBe(false)
  rememberSetup(true)
  clock.mockReturnValue(2000000)
  expect(takeSetup()).toBe(false)
  expect(signupDestination(true, 'viewer')).toBe('/dashboard')
  expect(signupDestination(true, 'owner')).toBe('/dashboard/widgets?setup=squarespace')
})

it('keeps the WordPress hint local to one return and only offers editing to the right roles', () => {
  expect(wordpressEntry('?redirect=/dashboard/widgets')).toBe(false)
  expect(wordpressEntry('?setup=wordpress&setup=other')).toBe(false)
  const clock = vi.spyOn(Date, 'now').mockReturnValue(1000000)
  rememberSetup(true)
  rememberSetup('wordpress')
  expect(signupDestination(takeSetup(), 'editor')).toBe('/dashboard/widgets')
  expect(takeSetup()).toBe(false)
  expect(signupDestination('wordpress', 'viewer')).toBe('/dashboard')
  rememberSetup('wordpress')
  clock.mockReturnValue(2000000)
  expect(takeSetup()).toBe(false)
})
