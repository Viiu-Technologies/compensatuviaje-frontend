import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import NewsSubscribersPage from './NewsSubscribersPage'
import adminNewsApi from '../services/adminNewsApi'

vi.mock('../services/adminNewsApi', () => ({
  default: { getSubscribers: vi.fn(), getSubscriberStats: vi.fn(), unsubscribeSubscriber: vi.fn() },
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }))

const api = vi.mocked(adminNewsApi)
const row = (id: string, status: 'activo' | 'bloqueado', email: string) => ({
  id, email, name: null, status, source: 'b2c_users', lawfulBasis: 'legitimate_interest',
  createdAt: '2026-12-22T15:00:00.000Z', confirmedAt: null, unsubscribedAt: null,
  suppressedAt: status === 'bloqueado' ? '2026-12-22T16:00:00.000Z' : null, bounceType: status === 'bloqueado' ? 'hard' : null,
})

describe('NewsSubscribersPage', () => {
  // jsdom no implementa <dialog>: lo mínimo para que el confirm se abra.
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) { this.open = true }
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) { this.open = false }
  })

  beforeEach(() => {
    vi.clearAllMocks()
    api.getSubscriberStats.mockResolvedValue({ success: true, data: { total: 40, elegibles: 3, sinConfirmar: 35, bajas: 1, suprimidos: 1, sinDecidir: 12 } })
    api.getSubscribers.mockResolvedValue({ success: true, data: { items: [row('s1', 'activo', 'ana@x.cl'), row('s2', 'bloqueado', 'beto@x.cl')], total: 2, page: 1, pageSize: 50 } })
    api.unsubscribeSubscriber.mockResolvedValue({ success: true, data: { id: 's1', changed: true } })
  })

  test('muestra los contadores, incluido "sin decidir"', async () => {
    render(<NewsSubscribersPage />)
    expect(await screen.findByText('12')).toBeInTheDocument()
    expect(screen.getByText('Sin decidir')).toBeInTheDocument()
  })

  test('el filtro de estado consulta de nuevo desde la página 1', async () => {
    render(<NewsSubscribersPage />)
    await screen.findByText('ana@x.cl')
    fireEvent.click(screen.getByRole('button', { name: 'Bloqueados' }))
    await waitFor(() => expect(api.getSubscribers).toHaveBeenLastCalledWith({ status: 'bloqueado', q: undefined, page: 1, pageSize: 50 }))
  })

  test('solo se puede dar de baja a quien no está ya fuera, y pide confirmación', async () => {
    render(<NewsSubscribersPage />)
    await screen.findByText('ana@x.cl')
    expect(screen.queryByRole('button', { name: 'Dar de baja a beto@x.cl' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Dar de baja a ana@x.cl' }))
    const dialog = await screen.findByRole('dialog')
    expect(api.unsubscribeSubscriber).not.toHaveBeenCalled()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Dar de baja' }))
    await waitFor(() => expect(api.unsubscribeSubscriber).toHaveBeenCalledWith('s1'))
  })

  test('explica por qué alguien está bloqueado', async () => {
    render(<NewsSubscribersPage />)
    expect(await screen.findByText('el correo rebotó')).toBeInTheDocument()
  })
})
