import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NewsletterPrompt, NewsletterSetting } from './NewsletterPreference'
import { getNewsletterPreference, setNewsletterPreference } from '../services/b2cApi'

vi.mock('../services/b2cApi', () => ({ getNewsletterPreference: vi.fn(), setNewsletterPreference: vi.fn() }))

const pref = (over = {}) => ({ status: null, subscribed: false, prompted: false, canSubscribe: true, ...over })
const get = vi.mocked(getNewsletterPreference)
const set = vi.mocked(setNewsletterPreference)

beforeEach(() => {
  vi.clearAllMocks()
  get.mockResolvedValue(pref())
  set.mockImplementation(async (subscribe: boolean) => pref({ subscribed: subscribe, status: subscribe ? 'activo' : null, prompted: true }))
})

describe('NewsletterPrompt (panel)', () => {
  test('la casilla parte sin marcar', async () => {
    render(<NewsletterPrompt />)
    expect(await screen.findByRole('checkbox', { name: /Quiero recibir el boletín semanal/ })).not.toBeChecked()
  })

  test('guardar sin marcar no suscribe, y la tarjeta se va', async () => {
    render(<NewsletterPrompt />)
    fireEvent.click(await screen.findByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(set).toHaveBeenCalledWith(false))
    await waitFor(() => expect(screen.queryByRole('checkbox')).toBeNull())
  })

  test('marcar y guardar suscribe y lo confirma', async () => {
    render(<NewsletterPrompt />)
    fireEvent.click(await screen.findByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(set).toHaveBeenCalledWith(true))
    expect(await screen.findByRole('status')).toHaveTextContent('Listo')
  })

  test('"Ahora no" registra la respuesta sin suscribir', async () => {
    render(<NewsletterPrompt />)
    fireEvent.click(await screen.findByRole('button', { name: 'Ahora no' }))
    await waitFor(() => expect(set).toHaveBeenCalledWith(false))
  })

  test('no aparece si ya respondió, ni si su correo está bloqueado', async () => {
    get.mockResolvedValueOnce(pref({ prompted: true }))
    const { container, unmount } = render(<NewsletterPrompt />)
    await waitFor(() => expect(get).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
    unmount()
    get.mockResolvedValueOnce(pref({ canSubscribe: false }))
    const second = render(<NewsletterPrompt />)
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
    expect(second.container).toBeEmptyDOMElement()
  })

  test('si la consulta falla no molesta con nada', async () => {
    get.mockRejectedValueOnce(new Error('red'))
    const { container } = render(<NewsletterPrompt />)
    await waitFor(() => expect(get).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })
})

describe('NewsletterSetting (Mi cuenta)', () => {
  test('el interruptor refleja el estado y lo cambia', async () => {
    get.mockResolvedValue(pref({ subscribed: true, status: 'activo', prompted: true }))
    render(<NewsletterSetting />)
    const sw = await screen.findByRole('switch', { name: 'Recibir el boletín' })
    await waitFor(() => expect(sw).toBeChecked())
    fireEvent.click(sw)
    await waitFor(() => expect(set).toHaveBeenCalledWith(false))
    await waitFor(() => expect(sw).not.toBeChecked())
  })

  test('si está bloqueado, explica por qué y no deja activarlo', async () => {
    get.mockResolvedValue(pref({ status: 'bloqueado', canSubscribe: false, prompted: true }))
    render(<NewsletterSetting />)
    expect(await screen.findByRole('switch')).toBeDisabled()
    expect(screen.getByText(/rebotaron/)).toBeInTheDocument()
  })

  test('muestra el error del servidor y vuelve al estado anterior', async () => {
    set.mockRejectedValueOnce(new Error('No se pudo guardar tu preferencia. Intenta de nuevo.'))
    render(<NewsletterSetting />)
    const sw = await screen.findByRole('switch')
    fireEvent.click(sw)
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo guardar')
    expect(sw).not.toBeChecked()
  })
})
