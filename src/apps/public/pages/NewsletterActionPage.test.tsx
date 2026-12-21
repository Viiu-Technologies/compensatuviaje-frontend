import { describe, expect, test, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import NewsletterActionPage from './NewsletterActionPage'
import { confirmSubscription, unsubscribeFromNewsletter } from '../services/newsService'

vi.mock('../services/newsService', () => ({
  confirmSubscription: vi.fn(),
  unsubscribeFromNewsletter: vi.fn(),
}))
vi.mock('../components/Header', () => ({ default: () => null }))
vi.mock('../components/Footer', () => ({ default: () => null }))

const renderAt = (action: 'confirm' | 'unsubscribe') =>
  render(
    <MemoryRouter initialEntries={['/blog/x/T']}>
      <Routes>
        <Route path="/blog/x/:token" element={<NewsletterActionPage action={action} />} />
      </Routes>
    </MemoryRouter>
  )

describe('NewsletterActionPage', () => {
  beforeEach(() => {
    vi.mocked(confirmSubscription).mockResolvedValue({ ok: true, message: '' } as never)
    vi.mocked(unsubscribeFromNewsletter).mockResolvedValue({ ok: true, message: '' } as never)
  })

  test('tras confirmar, invita a medir la huella', async () => {
    renderAt('confirm')
    const link = await screen.findByRole('link', { name: 'Mide tu huella' })
    expect(link).toHaveAttribute('href', '/calculadora')
  })

  test('tras darse de baja, no empuja a la calculadora', async () => {
    renderAt('unsubscribe')
    await screen.findByText('Te has dado de baja', { selector: 'h1' })
    expect(screen.queryByRole('link', { name: 'Mide tu huella' })).toBeNull()
  })

  test('si falla, el contacto es el buzón real de Manu', async () => {
    vi.mocked(confirmSubscription).mockResolvedValue({ ok: false, message: '' } as never)
    renderAt('confirm')
    expect(await screen.findByRole('link', { name: 'manu@compensatuviaje.com' })).toHaveAttribute(
      'href',
      'mailto:manu@compensatuviaje.com'
    )
  })
})
