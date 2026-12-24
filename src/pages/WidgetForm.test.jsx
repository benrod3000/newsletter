import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, render, cleanup, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import WidgetForm from './WidgetForm'
import axios from 'axios'

/**
 * The embedded capture form, actually rendered.
 *
 * Nothing rendered this component before, which let a real defect through: a hook
 * was placed above the `useState` that produced the value it reads. That is a
 * temporal dead zone error - it throws the moment the component mounts - and both
 * `npm run build` and the rest of the suite stayed green, because a bundler does
 * not evaluate the function body and no test had ever called it.
 *
 * These tests are deliberately shallow. Their value is that the component mounts at
 * all, and that its loading state stays small: the placeholder is what the embed
 * host measures itself against, and an oversized one made the iframe balloon and
 * then collapse on every load.
 */

vi.mock('axios', () => ({
  default: {
    // Never resolves, so the component stays in its loading state.
    get: vi.fn(() => new Promise(() => {})),
    post: vi.fn(),
  },
}))

function renderWidget() {
  return render(
    <MemoryRouter initialEntries={['/w/abc']}>
      <Routes>
        <Route path="/w/:id" element={<WidgetForm />} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  axios.get.mockReset().mockImplementation(() => new Promise(() => {}))
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('WidgetForm', () => {
  it('mounts without throwing', () => {
    // The regression this file exists for. A hook reading `loading` before its
    // declaration threw "Cannot access 'loading' before initialization" here.
    expect(() => renderWidget()).not.toThrow()
  })

  it('shows a loading state that announces itself', () => {
    renderWidget()
    expect(screen.getByRole('status')).toBeTruthy()
    expect(screen.getByText('Loading form')).toBeTruthy()
  })

  it('keeps the loading placeholder small', () => {
    // The host iframe measures this. The shared dashboard LoadingState that used to
    // be here rendered six skeleton bars in a p-8 card - roughly 400px - so the
    // frame grew to fit it and snapped back once the widget arrived. Two skeleton
    // bars, one row: smaller than any real widget, so the frame only ever grows.
    const { container } = renderWidget()
    expect(container.querySelectorAll('.skeleton')).toHaveLength(2)
    expect(container.textContent).not.toContain('Loading widget')
  })
})

describe('Visitor location preference', () => {
  const widget = { size: 'slim', type: 'newsletter', button_text: 'Subscribe', collect_location: true }
  it('does not request geolocation on typing or blur; only on explicit action', async () => {
    const getCurrentPosition = vi.fn()
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
    axios.get.mockResolvedValueOnce({ data: { widget } })
    renderWidget()
    const email = await screen.findByLabelText('Email address')
    fireEvent.change(email, { target: { value: 'test@example.com' } })
    fireEvent.blur(email)
    expect(getCurrentPosition).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Use my precise location' }))
    expect(getCurrentPosition).toHaveBeenCalledTimes(1)
  })
  it.each([
    ['browser exception', () => { throw new Error('blocked') }],
    ['invalid latitude', success => success({ coords: { latitude: 91, longitude: 0 } })],
    ['invalid longitude', success => success({ coords: { latitude: 0, longitude: NaN } })],
    ['permission denied', (_, fail) => fail()],
  ])('allows submission without coordinates after %s', async (_, getCurrentPosition) => {
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
    axios.get.mockResolvedValueOnce({ data: { widget } })
    axios.post.mockReset().mockResolvedValueOnce({ data: { ok: true } })
    renderWidget()
    const email = await screen.findByLabelText('Email address')
    fireEvent.change(email, { target: { value: 'fan@example.test' } })
    fireEvent.click(screen.getByRole('button', { name: 'Use my precise location' }))
    expect(screen.getByText(/Device location unavailable/)).toBeInTheDocument()
    await act(async () => { fireEvent.submit(email.closest('form')) })
    const payload = axios.post.mock.calls[0][1]
    expect(payload).not.toHaveProperty('browser_latitude')
    expect(payload).not.toHaveProperty('browser_longitude')
  })

  it('ignores late fixes after cancellation and accepts a fresh zero coordinate', async () => {
    const getCurrentPosition = vi.fn()
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
    axios.get.mockResolvedValueOnce({ data: { widget } })
    axios.post.mockReset().mockResolvedValueOnce({ data: { ok: true } })
    renderWidget()
    const email = await screen.findByLabelText('Email address')
    fireEvent.change(email, { target: { value: 'fan@example.test' } })
    const locate = () => fireEvent.click(screen.getByRole('button', { name: 'Use my precise location' }))
    locate()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel location request' }))
    locate()
    act(() => getCurrentPosition.mock.calls[0][0]({ coords: { latitude: 10, longitude: 20 } }))
    expect(screen.queryByText('Device location ready to share')).not.toBeInTheDocument()
    act(() => getCurrentPosition.mock.calls[1][0]({ coords: { latitude: 0, longitude: -1 } }))
    await act(async () => { fireEvent.submit(email.closest('form')) })
    expect(axios.post.mock.calls[0][1]).toMatchObject({ browser_latitude: 0, browser_longitude: -1 })
  })

  it('omits location sharing on disabled forms', async () => {
    axios.get.mockResolvedValueOnce({ data: { widget: { ...widget, collect_location: false } } })
    renderWidget()
    await screen.findByLabelText('Email address')
    expect(screen.queryByText('Use my precise location')).not.toBeInTheDocument()
  })
})

describe('Capture Form retries', () => {
  it('retains answers and the attempt ID until the visitor changes the response', async () => {
    axios.get.mockResolvedValueOnce({ data: { widget: {
      size: 'slim', type: 'lead_magnet', button_text: 'Request file', collect_location: false,
    } } })
    axios.post.mockReset()
      .mockRejectedValueOnce(new Error('lost response'))
      .mockResolvedValueOnce({ data: {} })
      .mockResolvedValueOnce({ data: { ok: true, replayed: true } })
    renderWidget()
    const email = await screen.findByLabelText('Email address')
    fireEvent.change(email, { target: { value: 'first@example.test' } })
    const send = () => fireEvent.submit(email.closest('form'))
    send()
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
    expect(email).toHaveValue('first@example.test')
    send()
    await screen.findByText(/could not confirm your submission/i)
    fireEvent.change(email, { target: { value: 'second@example.test' } })
    send()
    await screen.findByText(/Your request was saved/)
    const ids = axios.post.mock.calls.map(([, payload]) => payload.attempt_id)
    expect(ids[0]).toMatch(/^[a-f0-9-]{36}$/)
    expect(ids[1]).toBe(ids[0])
    expect(ids[2]).not.toBe(ids[0])
  })
})

describe('Phone collection with text signups disabled', () => {
  it('collects the number without offering or inferring text consent', async () => {
    axios.get.mockResolvedValueOnce({ data: { widget: {
      size: 'small', type: 'newsletter', fields: { phone: { required: true } },
      button_text: 'Join', success_message: 'Saved successfully', collect_location: false,
    } } })
    axios.post.mockReset().mockResolvedValueOnce({ data: { ok: true } })
    renderWidget()
    const email = await screen.findByLabelText('Email address')
    fireEvent.change(email, { target: { value: 'first@example.test' } })
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '+12135550127' } })
    expect(screen.queryByText(/Text me about events/i)).toBeNull()
    fireEvent.submit(email.closest('form'))
    await screen.findByText('Saved successfully')
    const payload = axios.post.mock.calls[0][1]
    expect(payload.phone).toBe('+12135550127')
    expect(payload).not.toHaveProperty('sms_consent')
  })
  it('shows an unavailable notice on legacy SMS embeds', async () => {
    axios.get.mockResolvedValueOnce({ data: { widget: { type: 'sms_list' } } })
    renderWidget()
    await screen.findByText(/Text signups are currently unavailable/)
    expect(screen.queryByLabelText('Email address')).toBeNull()
  })
})
