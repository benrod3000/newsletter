import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CaptureFormView from './CaptureFormView'

const widget = {
  size: 'slim', type: 'feedback', headline: 'Tell us more', description: 'Feedback',
  button_text: 'Send feedback', fields: { email: { required: true }, postal_code: { required: true } },
  collect_location: false, success_message: 'Thank you',
}

describe('Shared capture form view', () => {
  it('offers explicit removal of a completed device location before submission', () => {
    const clear = vi.fn()
    render(<CaptureFormView widget={{...widget,collect_location:true}} geoCoords={{latitude:0,longitude:0}} clearGeolocation={clear}/>)
    expect(screen.getByText('Device location ready to share')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:'Remove device location'}))
    expect(clear).toHaveBeenCalledOnce()
    expect(screen.getByText(/collect your IP address/)).toBeInTheDocument()
  })
  it('allows canceling a pending location request and disables removal during submission', () => {
    const clear = vi.fn()
    const {rerender}=render(<CaptureFormView widget={{...widget,collect_location:true}} geoLoading clearGeolocation={clear}/>)
    fireEvent.click(screen.getByRole('button',{name:'Cancel location request'}))
    expect(clear).toHaveBeenCalledOnce()
    rerender(<CaptureFormView widget={{...widget,collect_location:true}} geoCoords={{latitude:0,longitude:0}} submitting clearGeolocation={clear}/>)
    expect(screen.getByRole('button',{name:'Remove device location'})).toBeDisabled()
  })
  it('renders all configured fields in a slim form and stacks additional fields', () => {
    const { container } = render(<CaptureFormView widget={widget} />)
    expect(screen.getByLabelText('Email address')).toBeRequired()
    expect(screen.getByLabelText('ZIP or postal code')).toBeRequired()
    expect(screen.getByLabelText('Your feedback')).toBeInTheDocument()
    expect(container.querySelector('form')).toHaveClass('space-y-2')
    expect(screen.queryByText('Tell us more')).not.toBeInTheDocument()
  })
  it('disables submission in editor preview', () => {
    const submit = vi.fn()
    render(<CaptureFormView widget={widget} preview handleSubmit={submit} />)
    expect(screen.getByRole('button', { name: 'Send feedback' })).toBeDisabled()
    expect(submit).not.toHaveBeenCalled()
  })
  it('renders the configured success message', () => {
    render(<CaptureFormView widget={widget} preview submitted />)
    expect(screen.getByText('Thank you')).toBeInTheDocument()
    expect(screen.queryByLabelText('Email address')).not.toBeInTheDocument()
  })
})

describe('Capture Form tracking choice', () => {
  const signup = { ...widget, type: 'newsletter', subscribe_to_list: true, fields: { email: { required: true } } }
  it('shows the subscription notice and an optional unchecked choice even on slim forms', () => {
    const change = vi.fn()
    render(<CaptureFormView widget={signup} setAnalyticsConsent={change} />)
    expect(screen.getByText('By submitting, you agree to receive emails from this sender.')).toBeVisible()
    const checkbox = screen.getByRole('checkbox', { name: /measure my email opens/i })
    expect(checkbox).not.toBeChecked()
    expect(checkbox).not.toBeRequired()
    fireEvent.click(checkbox)
    expect(change).toHaveBeenCalledWith(true)
    expect(screen.getByRole('link', { name: 'Privacy notice' })).toHaveAttribute('href', '/privacy')
  })
  it('keeps a one-time delivery free of subscription and analytics prompts', () => {
    render(<CaptureFormView widget={{...signup, type: 'lead_magnet', subscribe_to_list: false}} />)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByText(/agree to receive emails/)).not.toBeInTheDocument()
  })
  it('clears the choice when the email address changes', () => {
    const change = vi.fn()
    render(<CaptureFormView widget={signup} analyticsConsent setAnalyticsConsent={change} />)
    fireEvent.change(screen.getByLabelText('Email address'), {target: {value: 'new@example.test'}})
    expect(change).toHaveBeenCalledWith(false)
  })
  it('does not accept changes in previews or during submission', () => {
    const { rerender } = render(<CaptureFormView widget={signup} preview />)
    expect(screen.getByRole('checkbox')).toBeDisabled()
    rerender(<CaptureFormView widget={signup} submitting />)
    expect(screen.getByRole('checkbox')).toBeDisabled()
  })
})

it('applies saved styles while respecting site-specific placement',()=>{
  const branded={...widget,styles:{appearance:{font:'serif',radius:12}}}
  const {rerender}=render(<CaptureFormView widget={branded}/>)
  const action=()=>screen.getByRole('button',{name:'Send feedback'})
  expect(action().style.fontFamily).toBe('serif')
  expect(action().style.borderRadius).toBe('12px')
  rerender(<CaptureFormView widget={branded} placementStyle={{font:'monospace',radius:4}}/>)
  expect(action().style.fontFamily).toBe('monospace')
  expect(action().style.borderRadius).toBe('4px')
})
