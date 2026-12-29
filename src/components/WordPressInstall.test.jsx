import { it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import WordPressInstall from './WordPressInstall'

afterEach(cleanup)
it('keeps the same hosted fallback when switching WordPress hosts', () => {
  const url = 'https://example.invalid/w/demo'
  render(<WordPressInstall url={url} />)
  fireEvent.click(screen.getByText('Install on WordPress'))
  const select = screen.getByRole('combobox')
  fireEvent.change(select, { target: { value: 'com' } })
  expect(screen.getByText('WordPress.com code support')).toHaveAttribute('href', 'https://wordpress.com/support/code/')
  fireEvent.change(select, { target: { value: 'self' } })
  expect(screen.getByText(/editor permissions/)).toBeVisible()
  expect(screen.queryByText('WordPress.com code support')).toBeNull()
  expect(screen.getByLabelText('Hosted form link')).toHaveValue(url)
  expect(screen.getByRole('link', { name: /Open live form/ })).toHaveAttribute('href', url)
})
it('does not offer a live link for an inactive form', () => {
  render(<WordPressInstall url={null} />)
  expect(screen.queryByRole('link')).toBeNull()
  expect(screen.getByText(/Activate this form/)).toBeVisible()
})

it('offers the plugin and preserves the form source in the classic shortcode', () => {
  const url = 'https://newsletter.brod3000.com/w/tour?source=website'
  render(<WordPressInstall url={url} />)
  fireEvent.click(screen.getByText('Install on WordPress'))
  fireEvent.click(screen.getByText('Use the Veloce Forms plugin'))
  const zip = screen.getByRole('link', { name: /Download Veloce Forms/ })
  expect(zip).toHaveAttribute('download')
  expect(zip).toHaveAttribute('href', '/assets/veloce-forms-0.2.0.zip')
  expect(screen.getByLabelText('Classic editor shortcode')).toHaveValue(`[veloce_form url="${url}"]`)
})
