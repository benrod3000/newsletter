import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DashboardLayout from './DashboardLayout'

vi.mock('../stores/authStore', () => ({ useAuthStore: () => ({ email: 'test@example.invalid', workspaceId: 'fixture', role: 'owner', clearAuth: vi.fn() }) }))
afterEach(cleanup)
function mount() { return render(<MemoryRouter initialEntries={['/dashboard']}><DashboardLayout /></MemoryRouter>) }

describe('dashboard navigation', () => {
  it('renders desktop links and current page semantics', () => {
    mount()
    const sidebar = document.getElementById('desktop-dashboard-menu')
    expect(within(sidebar).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
    expect(within(sidebar).getByRole('link', { name: 'Media' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Toggle sidebar' }))
    expect(within(sidebar).getByRole('link', { name: 'Overview' })).toBeInTheDocument()
  })
  it('opens a modal mobile menu, traps focus and restores it on Escape', () => {
    mount()
    const opener = screen.getByRole('button', { name: 'Open menu' })
    opener.focus()
    const overflow = document.body.style.overflow
    fireEvent.click(opener)
    const drawer = screen.getByRole('dialog', { name: 'Dashboard menu' })
    const close = within(drawer).getByRole('button', { name: 'Close menu' })
    expect(close).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(within(drawer).getByRole('link', { name: 'Settings' })).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
    expect(document.body.style.overflow).toBe(overflow)
  })
})
