import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Input from './Input'
import Button from './Button'

describe('Shared form controls', () => {
  it('gives repeated labels distinct input ids', () => {
    render(<><Input label="Email" /><Input label="Email" /></>)
    const fields = screen.getAllByLabelText('Email')
    expect(fields).toHaveLength(2)
    expect(fields[0].id).not.toBe(fields[1].id)
  })

  it('connects help and errors to the input', () => {
    const { rerender } = render(<Input label="Email" helperText="Use your work email" />)
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Use your work email')
    rerender(<Input label="Email" error="Invalid email" />)
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Invalid email')
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('exposes a keyboard-accessible password toggle', () => {
    render(<Input label="Password" type="password" />)
    const toggle = screen.getByRole('button', { name: 'Show password' })
    expect(toggle.tabIndex).toBe(0)
    fireEvent.click(toggle)
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument()
  })

  it('announces loading buttons and prevents repeat activation', () => {
    render(<Button loading>Save</Button>)
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })
})
