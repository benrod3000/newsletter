import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DashboardLayout from './DashboardLayout'
import { CommandActionProvider } from '../components/CommandActionContext'

vi.mock('../stores/authStore', () => ({
  useAuthStore: () => ({ email: 'owner@example.invalid', workspaceId: 'workspace', role: 'owner', clearAuth: vi.fn() }),
}))
afterEach(cleanup)
function page() { return render(<MemoryRouter initialEntries={['/dashboard']}><CommandActionProvider><DashboardLayout /></CommandActionProvider></MemoryRouter>) }

describe('dashboard navigation accessibility', () => {
  it('organizes all existing workspace routes by workflow and exposes mobile actions', () => {
    page()
    const sidebar = document.getElementById('desktop-dashboard-nav')
    for (const group of ['Audience','Acquisition','Messaging','Reporting','Workspace']) expect(within(sidebar).getByText(group,{exact:true})).toBeInTheDocument()
    expect(within(sidebar).getAllByRole('link')).toHaveLength(9)
    expect(within(sidebar).getByRole('link',{name:'Command Center'})).toHaveAttribute('aria-current','page')
    expect(screen.getByRole('button',{name:'Search'})).toBeInTheDocument()
    expect(screen.getByRole('button',{name:'Help'})).toBeInTheDocument()
  })
  it('renders desktop navigation and preserves link names when collapsed', () => {
    page()
    const sidebar = document.getElementById('desktop-dashboard-nav')
    expect(within(sidebar).getByRole('link', { name: 'Contacts' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    expect(within(sidebar).getByRole('link', { name: 'Contacts' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
  })
  it('focuses the mobile drawer, traps tab and restores focus on escape', () => {
    page()
    const opener = screen.getByRole('button', { name: 'Open navigation menu' })
    opener.focus()
    fireEvent.click(opener)
    const dialog = screen.getByRole('dialog', { name: 'Navigation menu' })
    const close = within(dialog).getByRole('button', { name: 'Close menu' })
    expect(close).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(within(dialog).getByRole('link', { name: 'Settings' })).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })
})
