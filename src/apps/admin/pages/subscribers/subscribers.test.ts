import { describe, expect, it } from 'vitest'
import { STATUS, sourceLabel, toCsv } from './subscribers'
import type { NewsSubscriberRow } from '../../../../types/news.types'

const row = (over: Partial<NewsSubscriberRow> = {}): NewsSubscriberRow => ({
  id: 's1', email: 'ana@x.cl', name: 'Ana', status: 'activo', source: 'b2c_users', lawfulBasis: 'legitimate_interest',
  createdAt: '2026-12-22T15:00:00.000Z', confirmedAt: '2026-12-22T18:30:00.000Z', unsubscribedAt: null, suppressedAt: null, bounceType: null,
  ...over,
})

describe('etiquetas', () => {
  it('cada estado tiene nombre y tono', () => {
    expect(Object.keys(STATUS)).toEqual(['activo', 'pendiente', 'baja', 'bloqueado'])
    expect(STATUS.bloqueado).toEqual({ label: 'Bloqueado', tone: 'danger' })
  })

  it('traduce los orígenes conocidos y deja pasar los nuevos', () => {
    expect(sourceLabel('b2c_users')).toBe('Invitación (cuenta de la app)')
    expect(sourceLabel('formulario web /noticias')).toBe('Formulario del blog')
    expect(sourceLabel('cuenta_app')).toBe('Cuenta de la app')
    expect(sourceLabel('algo_nuevo')).toBe('algo_nuevo')
  })
})

describe('toCsv', () => {
  it('encabezado en español, fechas legibles y BOM para que Excel lea los acentos', () => {
    const csv = toCsv([row()])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    const [head, line] = csv.slice(1).split('\r\n')
    expect(head).toBe('Nombre;Correo;Estado;Origen;Alta;Confirmó;Baja;Bloqueo')
    expect(line).toBe('Ana;ana@x.cl;Activo;Invitación (cuenta de la app);22-12-2026;22-12-2026;;')
  })

  it('escapa comillas, punto y coma y saltos; neutraliza fórmulas', () => {
    const line = toCsv([row({ name: '=HYPERLINK("x");a\nb' })]).slice(1).split('\r\n')[1]
    expect(line.startsWith(`"'=HYPERLINK(""x"");a\nb";`)).toBe(true)
  })
})
