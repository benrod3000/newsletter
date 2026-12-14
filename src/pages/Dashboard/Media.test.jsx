import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import MediaPage from './Media'

const m = vi.hoisted(() => ({
  session: { workspaceId: 'a', email: 'owner@example.invalid', role: 'owner' },
  list: vi.fn(), uploadUrl: vi.fn(), create: vi.fn(), remove: vi.fn(), toast: vi.fn(),
}))
vi.mock('../../stores/authStore', () => ({ useAuthStore: () => m.session }))
vi.mock('../../lib/api', () => ({ assetsAPI: { list: m.list, uploadUrl: m.uploadUrl, create: m.create, remove: m.remove } }))
vi.mock('../../components/Toast', () => ({ useToast: () => ({ addToast: m.toast }) }))

const asset = { id: 'file-a', filename: 'Guide.pdf', mime: 'application/pdf', bytes: 50, public_url: 'https://example.invalid/guide.pdf', used_by: [] }
const payload = assets => ({ data: { data: { assets, used_bytes: 50, quota_bytes: 1000 } } })
beforeEach(() => {
  vi.clearAllMocks()
  m.session = { workspaceId: 'a', email: 'owner@example.invalid', role: 'owner' }
  m.list.mockResolvedValue(payload([asset]))
  m.remove.mockResolvedValue({})
})
afterEach(cleanup)

describe('media library safety', () => {
  it('requires confirmation before deleting a file', async () => {
    render(<MediaPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Guide.pdf' }))
    expect(m.remove).not.toHaveBeenCalled()
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: /delete/i }))
    expect(m.remove).toHaveBeenCalledWith('a', 'file-a')
  })
  it('does not allow viewers to upload or delete', async () => {
    m.session.role = 'viewer'
    const view = render(<MediaPage />)
    expect(await screen.findByRole('button', { name: 'Delete Guide.pdf' })).toBeDisabled()
    expect(view.container.querySelector('input[type=file]')).toBeDisabled()
  })
  it('does not expose stale library results after switching workspaces', async () => {
    let finish
    m.list.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    const view = render(<MediaPage />)
    m.session = { ...m.session, workspaceId: 'b' }
    m.list.mockResolvedValue(payload([{ ...asset, id: 'file-b', filename: 'New.pdf' }]))
    view.rerender(<MediaPage />)
    await screen.findByText('New.pdf')
    await act(async () => { finish(payload([asset])) })
    expect(screen.queryByText('Guide.pdf')).not.toBeInTheDocument()
  })
  it('does not start a storage upload after the originating workspace unmounts', async () => {
    let finish
    m.uploadUrl.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
    const view = render(<MediaPage />)
    await screen.findByText('Guide.pdf')
    fireEvent.change(view.container.querySelector('input[type=file]'), { target: { files: [new File(['fixture'], 'sample.pdf', { type: 'application/pdf' })] } })
    expect(m.uploadUrl).toHaveBeenCalledTimes(1)
    m.session = { ...m.session, workspaceId: 'b' }
    view.rerender(<MediaPage />)
    await act(async () => { finish({ data: { data: { signed_url: 'https://example.invalid/upload', storage_path: 'a/file.pdf' } } }) })
    expect(m.create).not.toHaveBeenCalled()
    expect(m.toast).not.toHaveBeenCalled()
  })
})
