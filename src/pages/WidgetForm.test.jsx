import { mayExpire } from '../lib/download-link'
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

function renderWidget(path = '/w/abc') {
  return render(
    <MemoryRouter initialEntries={[path]}>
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
    expect(payload).not.toHaveProperty('device_location_consent')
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
    expect(axios.post.mock.calls[0][1]).toMatchObject({ device_location_consent: true, browser_latitude: 0, browser_longitude: -1 })
  })

  it('retains the IP notice without requesting device location in IP-only mode', async () => {
    const getCurrentPosition = vi.fn()
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } })
    axios.get.mockResolvedValueOnce({data:{widget:{...widget,fields:{device_location:{enabled:false}}}}})
    axios.post.mockReset().mockResolvedValueOnce({data:{ok:true}})
    renderWidget()
    const email = await screen.findByLabelText('Email address')
    expect(screen.getByText(/IP address/)).toBeVisible()
    expect(screen.queryByText(/precise location/i)).toBeNull()
    fireEvent.change(email,{target:{value:'fan@example.invalid'}})
    await act(async()=>{fireEvent.submit(email.closest('form'))})
    expect(getCurrentPosition).not.toHaveBeenCalled()
    expect(axios.post.mock.calls[0][1]).not.toHaveProperty('device_location_consent')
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
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t confirm your submission. Keep your answers the same and try again.')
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

describe('File exchange', () => {
  async function submit(result, type = 'lead_magnet') {
    axios.get.mockResolvedValueOnce({ data: { widget: {
      size: 'slim', type, button_text: 'Get file', collect_location: false,
      success_message: 'Check your inbox!',
    } } })
    axios.post.mockReset().mockResolvedValueOnce({ data: { ok: true, ...result } })
    renderWidget()
    const email = await screen.findByLabelText('Email address')
    expect(email).toHaveAttribute('autocomplete', 'email')
    expect(email).toHaveAttribute('inputmode', 'email')
    expect(email).toHaveAttribute('autocapitalize', 'none')
    fireEvent.change(email, { target: { value: 'fan@example.test' } })
    fireEvent.submit(email.closest('form'))
    await screen.findByRole('status')
  }
  const url = 'https://artist.example.test/live.pdf?token=abc'
  it('keeps the inbox exchange after provider acceptance', async () => {
    await submit({ email_sent: true, download_url: url })
    expect(screen.getByText('Check your inbox!')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
  it('opens the original signed link on request without a second submission', async () => {
    const link = 'https://example.invalid/file?X-Amz-Expires=600&sig=a%2Fb'
    await submit({email_sent:true,download_url:link})
    const calls = axios.post.mock.calls.length
    fireEvent.click(screen.getByRole('button',{name:'Didn’t get the email?'}))
    expect(screen.getByRole('link',{name:'Open your download'})).toHaveAttribute('href',link)
    expect(axios.post.mock.calls).toHaveLength(calls)
  })
  it('does not offer recovery for a missing destination', async () => {
    await submit({email_sent:true,download_url:null})
    expect(screen.queryByRole('button',{name:'Didn’t get the email?'})).toBeNull()
  })
  it('offers the returned file immediately when email was not sent', async () => {
    await submit({ email_sent: false, download_url: url })
    expect(screen.getByRole('link', { name: 'Open your download' })).toHaveAttribute('href', url)
    expect(screen.queryByText('Check your inbox!')).not.toBeInTheDocument()
  })
  const signed = 'https://artist.example.test/set?file=a%2Fb&token=abc%2B123%3D'
  it('copies the original signed link after inbox recovery without another submission', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', {clipboard:{writeText}})
    await submit({email_sent:true, download_url:signed})
    expect(screen.queryByText('Copy download link')).toBeNull()
    fireEvent.click(screen.getByRole('button',{name:'Didn’t get the email?'}))
    expect(screen.queryByText('Check your inbox!')).toBeNull()
    fireEvent.click(screen.getByRole('button',{name:'Copy download link'}))
    expect(await screen.findByText(/Link copied/)).toBeVisible()
    expect(writeText).toHaveBeenCalledWith(signed)
    expect(axios.post).toHaveBeenCalledTimes(1)
  })
  it('offers manual selection if the clipboard is blocked', async () => {
    vi.stubGlobal('navigator', {clipboard:{writeText:vi.fn().mockRejectedValue(new Error('blocked'))}})
    await submit({email_sent:false,download_url:encodeURIComponent(signed)})
    fireEvent.click(screen.getByRole('button',{name:'Copy download link'}))
    const input = await screen.findByLabelText('Select and copy the download link')
    expect(input).toHaveValue(signed)
    expect(input).toHaveAttribute('readonly')
    expect(screen.queryByText(/Link copied/)).toBeNull()
    expect(axios.post).toHaveBeenCalledTimes(1)
  })
  it.each([signed, encodeURIComponent(signed)])('preserves signed fallback %s', async download_url => {
    await submit({ email_sent: false, download_url })
    expect(screen.getByRole('link', { name: 'Open your download' })).toHaveAttribute('href', signed)
  })
  it.each([null, 'broken', 'https://artist.example.test/a\nb', 'https%3A%2F%2Fartist.example.test%2F%0A', '%zz', encodeURIComponent('javascript:void(0)'), 'javascript:void(0)', 'https://user:pass@example.test/file'])(
    'avoids inbox promises or unusable fallback %s', async download_url => {
      await submit({ email_sent: false, download_url })
      expect(screen.queryByText('Copy download link')).toBeNull()
      expect(screen.getByText(/Contact the sender/)).toBeInTheDocument()
      expect(screen.queryByText('Check your inbox!')).not.toBeInTheDocument()
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
    })
  it('keeps coupons as text', async () => {
    await submit({ download_url: 'TOUR25' }, 'coupon')
    expect(screen.getByText('TOUR25')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

it.each([['instagram-bio','instagram-bio'],['other',undefined],['qr&source=email',undefined]])('passes only an unambiguous placement %s', async (source,expected) => {
  axios.get.mockResolvedValueOnce({data:{widget:{type:'newsletter',size:'slim',button_text:'Join',collect_location:false}}})
  axios.post.mockReset().mockResolvedValueOnce({data:{ok:true}})
  renderWidget('/w/abc?source='+source+'&extra=private-value')
  const email = await screen.findByLabelText('Email address')
  fireEvent.change(email,{target:{value:'fan@example.test'}})
  await act(async () => { fireEvent.submit(email.closest('form')) })
  const payload = axios.post.mock.calls[0][1]
  expect(payload.link_source).toBe(expected)
  expect(JSON.stringify(payload)).not.toContain('private-value')
})

describe('autofill and interrupted downloads', () => {
  async function form() {
    axios.get.mockResolvedValueOnce({data:{widget:{
      type:'lead_magnet', size:'large', collect_location:false, subscribe_to_list:true,
      fields:Object.fromEntries(['email','first_name','last_name','phone','postal_code'].map(k=>[k,{required:true}])),
    }}})
    axios.post.mockReset().mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({data:{ok:true,replayed:true}})
    renderWidget()
    const email = await screen.findByLabelText('Email address')
    fireEvent.change(email,{target:{value:'old@example.invalid'}})
    const node = email.closest('form')
    const fields = {'given-name':'Ana','family-name':'Lee',email:'fan@example.invalid',tel:'5555550100','postal-code':'90012'}
    for (const [key,value] of Object.entries(fields)) {
      const input = node.elements.namedItem(key)
      expect(input.autocomplete).toBe(key)
      input.value = value
    }
    return node
  }
  it('submits visible values without inferring permission and reuses an unchanged attempt',async()=>{
    const node = await form()
    await act(async()=>{fireEvent.submit(node)})
    expect(screen.getByText(/Keep your answers/)).toBeInTheDocument()
    const first = axios.post.mock.calls[0][1]
    expect(first).toMatchObject({email:'fan@example.invalid',first_name:'Ana',last_name:'Lee',phone:'5555550100',postal_code:'90012',analytics_consent:false})
    expect(first.sms_consent).toBeUndefined()
    expect(first.attempt_id).toBeTruthy()
    await act(async()=>{fireEvent.submit(node)})
    expect(axios.post.mock.calls[1][1]).toEqual(first)
    expect(screen.getByRole('status')).toHaveTextContent('couldn’t confirm email delivery')
  })
  it('starts a different attempt after an email correction',async()=>{
    const node = await form()
    await act(async()=>{fireEvent.submit(node)})
    node.elements.namedItem('email').value='corrected@example.invalid'
    await act(async()=>{fireEvent.submit(node)})
    expect(axios.post.mock.calls[1][1].attempt_id).not.toBe(axios.post.mock.calls[0][1].attempt_id)
  })
})

it.each([
  ['https://example.invalid/file?X-Amz-Expires=900',true],
  ['https://example.invalid/file?X-Goog-Expires=60',true],
  ['https://example.invalid/file?se=tomorrow&sig=abc',true],
  ['https://example.invalid/file?Expires=123&Signature=abc',true],
  ['https://example.invalid/file?source=story',false],
  ['https://example.invalid/file?se=2',false],
  ['invalid',false],
])('checks expiry hints on %s', (link, expected) => expect(mayExpire(link)).toBe(expected))

describe('Recovering a public form', () => {
  it.each([503, undefined])('retries a failed load in place after %s without submitting', async status => {
    axios.post.mockReset()
    axios.get.mockRejectedValueOnce({response:{status}}).mockResolvedValueOnce({
      data:{widget:{type:'newsletter',size:'slim',button_text:'Join',collect_location:false}}
    })
    renderWidget()
    expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t load')
    expect(screen.queryByText('Not Found')).toBeNull()
    fireEvent.click(screen.getByRole('button',{name:'Try again'}))
    expect(await screen.findByLabelText('Email address')).toBeVisible()
    expect(axios.get).toHaveBeenCalledTimes(2)
    expect(axios.get.mock.calls[1][0]).toBe(axios.get.mock.calls[0][0])
    expect(axios.post).not.toHaveBeenCalled()
  })
  it('keeps the unavailable state for a missing form', async () => {
    axios.get.mockRejectedValueOnce({response:{status:404}})
    renderWidget()
    expect(await screen.findByText('Not Found')).toBeVisible()
    expect(screen.queryByRole('button',{name:'Try again'})).toBeNull()
  })
})

describe('One-time file measurement', () => {
  it.each(['unchecked', 'checked', 'autofill'])('keeps marketing separate when %s', async mode => {
    axios.get.mockResolvedValueOnce({ data: { widget: { size: 'slim', type: 'lead_magnet',
      button_text: 'Get the file', email_download: true, subscribe_to_list: false, collect_location: false } } })
    axios.post.mockReset().mockResolvedValueOnce({ data: { ok: true, email_sent: true } })
    renderWidget()
    const choice = await screen.findByRole('checkbox', { name: /this email only/i })
    const node = choice.closest('form')
    const address = node.elements.namedItem('email')
    fireEvent.change(address, { target: { value: 'request@example.invalid' } })
    if (mode !== 'unchecked') fireEvent.click(choice)
    if (mode === 'autofill') address.value = 'second@example.invalid'
    await act(async () => { fireEvent.submit(node) })
    expect(axios.post).toHaveBeenCalledTimes(1)
    const body = axios.post.mock.calls[0][1]
    expect(body).toMatchObject({ displayed_subscription: false, analytics_consent: false })
    expect(body.download_measurement).toBe(mode === 'checked' ? 'download-v1' : undefined)
  })
})
