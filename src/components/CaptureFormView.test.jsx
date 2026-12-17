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
