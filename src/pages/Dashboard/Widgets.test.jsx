import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import WidgetsPage from './Widgets'
import { MemoryRouter } from 'react-router-dom'
import { within } from '@testing-library/react'

function renderWidgets(url = '/dashboard/widgets') {
  return render(<MemoryRouter initialEntries={[url]}><WidgetsPage /></MemoryRouter>)
}

const m = vi.hoisted(() => ({
  session: { workspaceId: 'a', email: 'owner@example.invalid', role: 'owner' },
  retention: vi.fn(), widgets: vi.fn(), analytics: vi.fn(), lists: vi.fn(), createList: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), toast: vi.fn(),
}))
vi.mock('../../stores/authStore', () => ({ useAuthStore: () => m.session }))
vi.mock('../../lib/api', () => ({
  widgetsAPI: { retention: m.retention, analytics: m.analytics, list: m.widgets, create: m.create, update: m.update, remove: m.remove },
  listsAPI: { list: m.lists, create: m.createList },
}))
vi.mock('../../components/AssetPicker', () => ({ default: () => null }))
vi.mock('../../components/Toast', () => ({ useToast: () => ({ addToast: m.toast }) }))
vi.mock('../../lib/features', () => ({ SMS_ENABLED: false }))

beforeEach(() => {
  vi.clearAllMocks()
  m.session = { workspaceId: 'a', email: 'owner@example.invalid', role: 'owner' }
  m.widgets.mockResolvedValue({ data: { widgets: [] } })
  m.analytics.mockImplementation((_workspace, days) => Promise.resolve({ data: { period: { days }, widgets: [] } }))
  m.lists.mockResolvedValue({ data: { lists: [{ id: 'list-a', name: 'List A' }] } })
  m.create.mockResolvedValue({ data: { widget: { id: 'fixture' } } })
})
afterEach(cleanup)

async function startForm() {
  await screen.findByRole('button', { name: /new form/i })
  fireEvent.click(screen.getByRole('button', { name: /new form/i }))
  fireEvent.change(screen.getByPlaceholderText('My Free Guide'), { target: { value: 'Draft name' } })
  await screen.findByRole('option', { name: 'List A' })
  fireEvent.change(screen.getByRole('combobox', { name: 'Target List' }), { target: { value: 'list-a' } })
}

describe('capture form safety', () => {
  it('presents human goals without adding steps or altering form presets', async () => {
    renderWidgets()
    await startForm()
    expect(screen.getByText('Give people a reason to stay connected.')).toBeInTheDocument()
    const giveaway = screen.getByRole('button', {name:/give something away/i})
    expect(giveaway).toHaveAttribute('aria-pressed','true')
    const event = screen.getByRole('button',{name:/bring people together/i})
    fireEvent.click(event)
    expect(event).toHaveAttribute('aria-pressed','true')
    expect(giveaway).toHaveAttribute('aria-pressed','false')
    fireEvent.click(screen.getByRole('button',{name:/next: permission/i}))
    expect(screen.getByRole('button',{name:'First Name'})).toHaveAttribute('aria-pressed','true')
    expect(screen.getByRole('button',{name:'Last Name'})).toHaveAttribute('aria-pressed','true')
    expect(m.create).not.toHaveBeenCalled()
  })
  it('validates the editable name rather than a generated public URL', async () => {
    renderWidgets()
    await screen.findByRole('button', { name: /new form/i })
    fireEvent.click(screen.getByRole('button', { name: /new form/i }))
    fireEvent.click(screen.getByRole('button', { name: /next: permission/i }))
    expect(screen.getByRole('textbox', { name: 'Form name' })).toHaveAttribute('aria-invalid','true')
    expect(screen.getByText('Enter a form name.')).toBeInTheDocument()
    expect(screen.getByText('Created automatically when you publish.')).toBeInTheDocument()
    expect(screen.queryByText('Required', {exact:true})).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Form name' }), {target:{value:'東京'}})
    fireEvent.change(screen.getByRole('combobox', {name:'Target List'}), {target:{value:'list-a'}})
    fireEvent.change(screen.getByPlaceholderText('https://example.com/my-guide.pdf'), {target:{value:'https://example.invalid/guide.pdf'}})
    fireEvent.click(screen.getByRole('button',{name:/next: permission/i}))
    expect(screen.getByRole('button',{name:'Next: design'})).toBeInTheDocument()
  })
  it('does not offer form mutations to viewers', async () => {
    m.session={...m.session,role:'viewer'}
    m.widgets.mockResolvedValue({data:{widgets:[{id:'w',name:'Read-only form',slug:'read-only',type:'newsletter'}]}})
    renderWidgets()
    expect(await screen.findByText('Read-only form')).toBeInTheDocument()
    expect(screen.queryByRole('button',{name:/new form/i})).not.toBeInTheDocument()
    expect(screen.queryByRole('button',{name:'Edit'})).not.toBeInTheDocument()
    expect(screen.queryByRole('button',{name:'Delete form'})).not.toBeInTheDocument()
  })
  it('preserves draft values when going back from step two', async () => {
    renderWidgets()
    await startForm()
    fireEvent.change(screen.getByPlaceholderText('https://example.com/my-guide.pdf'), { target: { value: 'https://example.invalid/guide.pdf' } })
    fireEvent.click(screen.getByRole('button', { name: /next: permission/i }))
    expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /back/i }))
    expect(screen.getByPlaceholderText('My Free Guide')).toHaveValue('Draft name')
    expect(screen.getByPlaceholderText('https://example.com/my-guide.pdf')).toHaveValue('https://example.invalid/guide.pdf')
    expect(screen.getByRole('combobox', { name: 'Target List' })).toHaveValue('list-a')
    expect(m.create).not.toHaveBeenCalled()
  })

  it('requires design and review before publishing', async () => {
    renderWidgets()
    await startForm()
    fireEvent.change(screen.getByPlaceholderText('https://example.com/my-guide.pdf'), { target: { value: 'https://example.invalid/guide.pdf' } })
    fireEvent.click(screen.getByRole('button', { name: /next: permission/i }))
    expect(screen.queryByRole('button', { name: 'Publish form' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next: design' }))
    expect(screen.queryByRole('button', { name: 'Publish form' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next: review' }))
    expect(screen.getByRole('button', { name: 'Publish form' })).toBeInTheDocument()
    expect(screen.getByText('Location collection')).toBeInTheDocument()
    expect(screen.getByText('On: automatic IP enrichment; device location optional')).toBeInTheDocument()
    expect(m.create).not.toHaveBeenCalled()
  })

  it('keeps IP enrichment while hiding the device prompt', async () => {
    renderWidgets()
    await startForm()
    fireEvent.change(screen.getByPlaceholderText('https://example.com/my-guide.pdf'), { target: { value: 'https://example.invalid/guide.pdf' } })
    fireEvent.click(screen.getByRole('button',{name:/next: permission/i}))
    const offer = screen.getByRole('checkbox',{name:/Offer precise location sharing/i})
    expect(offer).toBeChecked()
    fireEvent.click(offer)
    expect(offer).not.toBeChecked()
    fireEvent.click(screen.getByRole('button',{name:'Next: design'}))
    fireEvent.click(screen.getByRole('button',{name:'Next: review'}))
    expect(screen.getByText('IP estimate only')).toBeVisible()
  })

  it('previews a reversible borderless form and saves the design', async () => {
    renderWidgets()
    await startForm()
    fireEvent.change(screen.getByPlaceholderText('https://example.com/my-guide.pdf'), { target: { value: 'https://example.invalid/guide.pdf' } })
    fireEvent.click(screen.getByRole('button',{name:/next: permission/i}))
    fireEvent.click(screen.getByRole('button',{name:'Next: design'}))
    const toggle = screen.getByRole('checkbox',{name:/Borderless form/i})
    expect(toggle).not.toBeChecked()
    const outer = screen.getByLabelText('Outer background hex')
    fireEvent.change(outer,{target:{value:'#abc123'}})
    fireEvent.click(toggle)
    expect(document.querySelector('[data-form-frame="borderless"]')).not.toBeNull()
    expect(screen.queryByLabelText('Outer background hex')).toBeNull()
    fireEvent.click(toggle)
    expect(screen.getByLabelText('Outer background hex')).toHaveValue('#abc123')
    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('button',{name:'Next: review'}))
    expect(screen.getByText('Borderless')).toBeVisible()
    await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Publish form'}))})
    expect(m.create.mock.calls[0][1].styles).toMatchObject({borderless:true,bg_color:'#abc123'})
  })

  it('previews independent spacing, restores defaults and publishes both values', async () => {
    renderWidgets()
    await startForm()
    fireEvent.change(screen.getByPlaceholderText('https://example.com/my-guide.pdf'), {target:{value:'https://example.invalid/guide.pdf'}})
    fireEvent.click(screen.getByRole('button',{name:/next: permission/i}))
    fireEvent.click(screen.getByRole('button',{name:'Next: design'}))
    const padding = screen.getByLabelText('Form padding')
    const gap = screen.getByLabelText('Space between fields')
    const form = document.querySelector('[data-form-frame] form')
    expect(padding).toHaveValue('')
    expect(gap).toHaveValue('')
    fireEvent.change(padding,{target:{value:'4'}})
    fireEvent.change(gap,{target:{value:'12'}})
    expect(form.style.gap).toBe('12px')
    expect(form.parentElement.style.padding).toBe('4px')
    fireEvent.change(padding,{target:{value:''}})
    expect(form.parentElement.style.padding).toBe('')
    expect(form.style.gap).toBe('12px')
    fireEvent.change(padding,{target:{value:'4'}})
    fireEvent.click(screen.getByRole('button',{name:'Next: review'}))
    expect(screen.getByText('4 px')).toBeVisible()
    await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Publish form'}))})
    expect(m.create.mock.calls[0][1].styles).toMatchObject({form_padding:4,field_gap:12})
  })

  it('clears a file URL when changing to a coupon', async () => {
    renderWidgets()
    await startForm()
    fireEvent.change(screen.getByPlaceholderText('https://example.com/my-guide.pdf'), { target: { value: 'https://example.invalid/guide.pdf' } })
    fireEvent.click(screen.getByRole('button', { name: /coupon code/i }))
    expect(screen.getByPlaceholderText('SAVE20')).toHaveValue('')
  })

  it('discards unsaved forms on workspace switch', async () => {
    const view = renderWidgets()
    await startForm()
    m.session = { ...m.session, workspaceId: 'b' }
    view.rerender(<MemoryRouter initialEntries={['/dashboard/widgets']}><WidgetsPage /></MemoryRouter>)
    await screen.findByRole('button', { name: /new form/i })
    expect(screen.queryByDisplayValue('Draft name')).not.toBeInTheDocument()
  })

  it('submits only once and freezes edits while saving', async () => {
    let finish
    m.create.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    renderWidgets()
    await startForm()
    fireEvent.change(screen.getByPlaceholderText('https://example.com/my-guide.pdf'), { target: { value: 'https://example.invalid/guide.pdf' } })
    fireEvent.click(screen.getByRole('button', { name: /next: permission/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Next: design' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next: review' }))
    expect(screen.getByRole('heading', { name: 'Review before publishing' })).toBeInTheDocument()
    const save = screen.getByRole('button', { name: 'Publish form' })
    fireEvent.click(save)
    fireEvent.click(save)
    expect(m.create).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: /back/i })).toBeDisabled()
    await act(async () => { finish({ data: { widget: { id: 'fixture' } } }) })
    await waitFor(() => expect(screen.getByRole('button', { name: /new form/i })).toBeInTheDocument())
  })
})

describe('per-form reporting', () => {
  const widget = { id: 'form-a', name: 'My form', slug: 'my-form', type: 'newsletter', submission_count: 0 }
  it('shows a measured zero rather than an unavailable conversion', async () => {
    m.widgets.mockResolvedValue({ data: { widgets: [widget] } })
    m.analytics.mockImplementation((_workspace, days) => Promise.resolve({ data: { period: { days }, widgets: [{ id: widget.id, impressions: 20, submissions: 0, conversionRatePercent: 0 }] } }))
    renderWidgets()
    expect(await screen.findByText('0.0%')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Date range'), { target: { value: '7' } })
    await waitFor(() => expect(m.analytics).toHaveBeenCalledWith('a', 7))
  })
  it('rejects all-time data for a selected reporting window', async () => {
    m.widgets.mockResolvedValue({ data: { widgets: [widget] } })
    m.analytics.mockResolvedValue({ data: { widgets: [{ id: widget.id, impressions: 20, submissions: 10, conversionRatePercent: 50 }] } })
    renderWidgets()
    expect(await screen.findByText('Performance is unavailable. Form editing remains available.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.queryByText('50.0%')).not.toBeInTheDocument()
  })
})

describe('Retained form data', () => {
  it.each(['viewer', 'editor'])('keeps the preview hidden from %s', async role => {
    m.session = { ...m.session, role }
    renderWidgets()
    await screen.findByRole('heading', { name: 'Capture Forms' })
    expect(screen.queryByText('Preview retained form data')).toBeNull()
    expect(m.retention).not.toHaveBeenCalled()
  })

  it('loads counts only on request and removes the old results when a new window fails', async () => {
    const data = { days: 90, cutoff: '2026-09-19T00:00:00Z', total: 27, detached: 12,
      network: 27, browser: 27, location: 27, undated: 2 }
    m.retention.mockResolvedValueOnce({ data }).mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ data: { ...data, days: 180, total: 0, detached: 0, network: 0, browser: 0, location: 0 } })
    renderWidgets()
    fireEvent.click(await screen.findByText('Preview retained form data'))
    expect(m.retention).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '90 days' }))
    expect(await screen.findByText('Without a linked contact')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText(/It can still contain personal information/)).toBeInTheDocument()
    expect(screen.getByText(/submission date is missing/)).toBeInTheDocument()
    expect(m.retention).toHaveBeenCalledWith('a', 90, expect.anything())
    fireEvent.click(screen.getByRole('button', { name: '180 days' }))
    await screen.findByText(/Counts unavailable/)
    expect(screen.queryByText('Without a linked contact')).toBeNull()
    expect(screen.queryByText(/It can still contain personal information/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Older submissions')).toBeInTheDocument()
  })
})

describe('sharing a public capture form', () => {
  afterEach(() => vi.unstubAllGlobals())
  const widget = { id: 'form-a', name: 'Tour', slug: 'tour', type: 'newsletter' }
  const url = 'https://newsletter.brod3000.com/w/form-a'
  async function share(writeText) {
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    m.widgets.mockResolvedValue({ data: { widgets: [widget] } })
    renderWidgets()
    fireEvent.click(await screen.findByRole('button', { name: 'Copy link' }))
  }
  it('copies the public ID link without a workspace or visitor identifier', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    await share(writeText)
    await screen.findByText('Public form link copied.')
    expect(writeText).toHaveBeenCalledWith(url)
    expect(screen.getByText(/forwarded links/)).toBeInTheDocument()
  })
  it('offers manual copy when clipboard permission is denied', async () => {
    await share(vi.fn().mockRejectedValue(new Error('denied')))
    expect(await screen.findByLabelText('Public form link')).toHaveValue(url)
    expect(screen.queryByText('Public form link copied.')).not.toBeInTheDocument()
  })
})

it('copies a labeled link and displays submission counts independently of loads', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  try {
    m.widgets.mockResolvedValue({data:{widgets:[{id:'tour',name:'Tour',type:'newsletter'}]}})
    m.analytics.mockImplementation((_ws, days) => Promise.resolve({data:{period:{days},widgets:[
      {id:'tour',submissions:9,impressions:10,linkSources:{'instagram-story':7,untagged:2},contactBreakdown:{'instagram-story':{new:5,existing:2,unknown:0,cities:[{name:'Los Angeles, CA, US',count:5}]},untagged:{new:0,existing:0,unknown:2}}}
    ]}}))
    renderWidgets()
    fireEvent.change(await screen.findByLabelText('Link placement'), { target: { value: 'instagram-story' } })
    fireEvent.click(screen.getByRole('button',{name:'Copy link'}))
    await screen.findByText('Public form link copied.')
    expect(writeText).toHaveBeenCalledWith('https://newsletter.brod3000.com/w/tour?source=instagram-story')
    fireEvent.click(await screen.findByText('Submissions by link'))
    expect(screen.getByText('Untagged').parentElement).toHaveTextContent('2 unknown')
    expect(screen.getByText(/Los Angeles, CA, US/)).toHaveTextContent('Los Angeles, CA, US (5)')
    expect(screen.getByRole('link',{name:/all contacts in Audience Atlas/})).toHaveAttribute('href','/dashboard/subscribers?view=geography')
    expect(screen.getByText('5 new')).toBeInTheDocument()
    expect(screen.getByText('2 existing')).toBeInTheDocument()
    expect(screen.getByText('Instagram Story',{selector:'dt'}).parentElement).toHaveTextContent('7')
  } finally { vi.unstubAllGlobals() }
})

describe('acquisition report handoff', () => {
  const widget = { id: 'tour', name: 'Tour signup', type: 'newsletter' }
  const row = {
    id: widget.id, impressions: 100, submissions: 40, conversionRatePercent: 40,
    linkSources: { 'instagram-story': 30, qr: 10 },
    contactBreakdown: {
      'instagram-story': { new: 22, existing: 7, unknown: 1 },
      qr: { new: 8, existing: 2, unknown: 0 },
    },
  }
  function setReport(result = row) {
    m.widgets.mockResolvedValue({ data: { widgets: [widget] } })
    m.analytics.mockImplementation((_workspace, days) => Promise.resolve({ data: { period: { days }, widgets: [result] } }))
  }
  it('opens the 14-day report from Analytics and counts known outcomes without inferring consent', async () => {
    setReport()
    renderWidgets('/dashboard/widgets?days=14')
    expect(await screen.findByLabelText('Date range')).toHaveValue('14')
    const summary = await screen.findByLabelText('Contact outcomes')
    expect(within(summary).getByText('30')).toBeVisible()
    expect(within(summary).getByText('9')).toBeVisible()
    expect(within(summary).getByText('1')).toBeVisible()
    expect(m.analytics).toHaveBeenCalledWith('a', 14)
    expect(screen.getByText(/These counts do not measure email consent/)).toBeVisible()
    fireEvent.change(screen.getByLabelText('Date range'), { target: { value: '7' } })
    await waitFor(() => expect(m.analytics).toHaveBeenCalledWith('a', 7))
  })
  it('keeps unfamiliar tags distinct from missing tags even without contact outcomes', async () => {
    setReport({ ...row, linkSources: { qr: 25, untagged: 10, constructor: 5 }, contactBreakdown: null })
    renderWidgets()
    expect(await screen.findByText('25 of 40 submissions with a recognized link tag')).toBeVisible()
    expect(screen.getByText(/10 untagged · 5 unrecognized/)).toBeVisible()
    expect(screen.getByText(/QR code for the merch table/)).toBeVisible()
    fireEvent.click(screen.getByText('Submissions by link'))
    expect(screen.getByText('Unrecognized tag').parentElement).toHaveTextContent('5 total')
    expect(screen.getByText('Untagged').parentElement).toHaveTextContent('10 total')
  })
  it.each([{qr:null},{qr:39},{qr:41,untagged:-1},[[40]],{qr:39.5,untagged:0.5}])('withholds inconsistent link counts %j', async linkSources => {
    setReport({ ...row, linkSources })
    renderWidgets()
    fireEvent.click(await screen.findByText('Submissions by link'))
    expect(screen.getByText('Link breakdown unavailable.')).toBeVisible()
    expect(screen.queryByText(/with a recognized link tag/)).toBeNull()
  })
  it('does not prompt editors to copy a link for a paused form', async () => {
    setReport({ ...row, linkSources: { untagged: 40 }, contactBreakdown: null })
    m.widgets.mockResolvedValue({ data: { widgets: [{ ...widget, is_active: false }] } })
    renderWidgets()
    expect(await screen.findByText('0 of 40 submissions with a recognized link tag')).toBeVisible()
    expect(screen.queryByText(/QR code for the merch table/)).toBeNull()
  })
  it.each(['?days=14&days=7','?days=15','?days=014','?days='])('defaults to 30 days for invalid or ambiguous range %s', async query => {
    setReport()
    renderWidgets('/dashboard/widgets'+query)
    expect(await screen.findByLabelText('Date range')).toHaveValue('30')
    expect(m.analytics).toHaveBeenCalledWith('a',30)
  })
  it.each([
    { ...row, linkSources: null },
    { ...row, submissions: 41 },
    { ...row, contactBreakdown: { ...row.contactBreakdown, qr: { new: 8, existing: 1, unknown: 0 } } },
    { ...row, contactBreakdown: { ...row.contactBreakdown, qr: { new: 8, existing: 2, unknown: -1 } } },
  ])('does not show a confident summary for incomplete reports', async result => {
    setReport(result)
    renderWidgets()
    expect(await screen.findByText(/Contact outcomes unavailable/)).toBeVisible()
    expect(screen.queryByLabelText('Contact outcomes')).toBeNull()
  })
})

it('keeps reviewed click lists out of form signup destinations', async () => {
  m.lists.mockResolvedValue({data:{lists:[{id:'list-a',name:'List A'},{id:'review',name:'LA click review',click_derived:true}]}})
  renderWidgets()
  await startForm()
  expect(screen.queryByRole('option',{name:'LA click review'})).toBeNull()
  expect(screen.getByRole('option',{name:'List A'})).toBeInTheDocument()
})

it('uses the same Website label in displayed code, clipboard and both platform links, with an opt-out', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', {clipboard:{writeText}})
  try {
    m.widgets.mockResolvedValue({data:{widgets:[{id:'tour',name:'Tour',type:'newsletter'}]}})
    renderWidgets()
    fireEvent.click(await screen.findByRole('button',{name:'Embed'}))
    fireEvent.click(screen.getByText('Install on Squarespace'))
    const label = screen.getByLabelText('Label submissions as Website')
    const base = 'https://newsletter.brod3000.com/w/tour'
    for (const suffix of ['?source=website','']) {
      expect(screen.getByLabelText('Hosted form link')).toHaveValue(base + suffix)
      expect(screen.getByLabelText('Squarespace button URL')).toHaveValue(base + suffix)
      expect(screen.queryByText(/Link copied/)).toBeNull()
      await act(async () => { fireEvent.click(screen.getByText('Copy Squarespace URL')) })
      expect(writeText).toHaveBeenLastCalledWith(base + suffix)
      expect(screen.getByText(/Paste it into your Squarespace button/)).toBeVisible()
      const code = document.querySelector('pre').textContent
      expect(code).toContain('src="' + base + suffix + '"')
      await act(async () => { fireEvent.click(screen.getByRole('button',{name:'Copy Code'})) })
      expect(writeText).toHaveBeenLastCalledWith(code)
      fireEvent.click(label)
    }
  } finally { vi.unstubAllGlobals() }
})

it('keeps Squarespace URLs selectable when copying fails and separates inline instructions', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } })
  try {
    m.widgets.mockResolvedValue({data:{widgets:[{id:'tour',name:'Tour',type:'newsletter'}]}})
    renderWidgets()
    fireEvent.click(await screen.findByRole('button', {name:'Embed'}))
    fireEvent.click(screen.getByText('Install on Squarespace'))
    fireEvent.click(screen.getByText('Copy Squarespace URL'))
    expect(await screen.findByText(/copy it manually/)).toBeVisible()
    expect(screen.getByLabelText('Squarespace button URL')).toHaveValue('https://newsletter.brod3000.com/w/tour?source=website')
    expect(screen.getByText(/Display Source off/)).not.toBeVisible()
    fireEvent.click(screen.getByText('Show the form on the page instead'))
    expect(screen.getByText(/Display Source off/)).toBeVisible()
  } finally { vi.unstubAllGlobals() }
})

it('does not offer a Squarespace link for an inactive form', async () => {
  m.widgets.mockResolvedValue({data:{widgets:[{id:'tour',name:'Tour',type:'newsletter',is_active:false}]}})
  renderWidgets()
  fireEvent.click(await screen.findByRole('button', {name:'Embed'}))
  expect(screen.queryByText('Install on Squarespace')).toBeNull()
  expect(screen.queryByLabelText('Squarespace button URL')).toBeNull()
})

it('guides Squarespace setup without automatically creating a list, subscribing or publishing', async () => {
  m.lists.mockResolvedValueOnce({data:{lists:[]}})
  m.createList.mockResolvedValueOnce({data:{}})
  renderWidgets('/dashboard/widgets?setup=squarespace')
  const create = await screen.findByRole('button', {name:/Create “Website signups” list/})
  expect(m.createList).not.toHaveBeenCalled()
  await act(async () => { fireEvent.click(create) })
  expect(m.createList).toHaveBeenCalledWith('a', {name:'Website signups'})
  await startForm()
  expect(screen.getByRole('button',{name:/build a following/i})).toHaveAttribute('aria-pressed','true')
  fireEvent.click(screen.getByRole('button', { name: /next: permission/i }))
  const join = screen.getByRole('checkbox', {name:/Also add them/i})
  expect(join).not.toBeChecked()
  fireEvent.click(screen.getByRole('button',{name:'Next: design'}))
  expect(screen.getByText(/confirm that subscribers/)).toBeVisible()
  fireEvent.click(join)
  fireEvent.click(screen.getByRole('button',{name:'Next: design'}))
  expect(screen.getByRole('button',{name:'Next: review'})).toBeVisible()
  expect(m.create).not.toHaveBeenCalled()
})

it('opens the Squarespace link on Embed and leaves viewers out of setup', async () => {
  m.widgets.mockResolvedValue({data:{widgets:[{id:'tour',name:'Tour',type:'newsletter'}]}})
  renderWidgets('/dashboard/widgets?setup=squarespace')
  fireEvent.click(await screen.findByRole('button',{name:'Embed'}))
  expect(screen.getByLabelText('Squarespace button URL')).toBeVisible()
  cleanup()
  m.session.role = 'viewer'
  renderWidgets('/dashboard/widgets?setup=squarespace')
  await screen.findByText('Tour')
  expect(screen.queryByRole('region',{name:'Squarespace setup'})).toBeNull()
})
