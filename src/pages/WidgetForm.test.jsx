import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, cleanup, screen, fireEvent, waitFor } from '@testing-library/react'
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
  axios.post.mockReset()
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

describe('optional device location', () => {
  let originalGeo
  let getCurrentPosition
  beforeEach(() => {
    originalGeo = Object.getOwnPropertyDescriptor(navigator, 'geolocation')
    getCurrentPosition = vi.fn(success => success({ coords: { latitude: 33.04, longitude: -117.29 } }))
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } })
    axios.post.mockResolvedValue({ data: { ok: true } })
  })
  afterEach(() => {
    if (originalGeo) Object.defineProperty(navigator, 'geolocation', originalGeo)
    else delete navigator.geolocation
  })
  function loaded(collect_location = true) {
    axios.get.mockResolvedValue({ data: { widget: { id: 'abc', type: 'newsletter', size: 'medium', headline: 'Updates', button_text: 'Subscribe', fields: { email: { required: true } }, collect_location } } })
    renderWidget()
  }
  it('never prompts on email input, and submits without coordinates after removal', async () => {
    loaded()
    const email = await screen.findByRole('textbox', { name: /email/i })
    fireEvent.change(email, { target: { value: 'test@example.invalid' } })
    fireEvent.blur(email)
    expect(getCurrentPosition).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Share my current location' }))
    expect(getCurrentPosition).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Remove shared location' }))
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }))
    await waitFor(() => expect(axios.post).toHaveBeenCalled())
    expect(axios.post.mock.calls[0][1]).toEqual({ email: 'test@example.invalid' })
  })
  it('sends consent and paired coordinates only after a visitor action', async () => {
    loaded()
    fireEvent.change(await screen.findByRole('textbox', { name: /email/i }), { target: { value: 'test@example.invalid' } })
    fireEvent.click(screen.getByRole('button', { name: 'Share my current location' }))
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }))
    await waitFor(() => expect(axios.post).toHaveBeenCalled())
    expect(axios.post.mock.calls[0][1]).toMatchObject({ location_consent: true, browser_latitude: 33.04, browser_longitude: -117.29 })
  })
  it('does not offer device location when collection is disabled', async () => {
    loaded(false)
    await screen.findByRole('button', { name: 'Subscribe' })
    expect(screen.queryByRole('button', { name: 'Share my current location' })).not.toBeInTheDocument()
    expect(getCurrentPosition).not.toHaveBeenCalled()
  })
})
