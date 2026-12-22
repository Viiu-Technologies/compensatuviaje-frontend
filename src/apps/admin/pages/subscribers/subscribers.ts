import type { StatusTone } from '../../ui'
import type { NewsSubscriberRow, SubscriberStatus } from '../../../../types/news.types'

/** Mismo orden y significado que statusOf() en el backend. */
export const STATUS: Record<SubscriberStatus, { label: string; tone: StatusTone }> = {
  activo: { label: 'Activo', tone: 'success' },
  pendiente: { label: 'Pendiente', tone: 'warning' },
  baja: { label: 'Se dio de baja', tone: 'neutral' },
  bloqueado: { label: 'Bloqueado', tone: 'danger' },
}

const SOURCES: Record<string, string> = {
  b2c_users: 'Invitación (cuenta de la app)',
  b2b_company_users: 'Invitación (empresa)',
  'formulario web /noticias': 'Formulario del blog',
  cuenta_app: 'Cuenta de la app',
}

export const sourceLabel = (source: string) => SOURCES[source] ?? source

const day = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat('es-CL', { timeZone: 'America/Santiago', day: '2-digit', month: '2-digit', year: 'numeric' })
        .format(new Date(iso))
    : ''

// Excel ejecuta celdas que empiezan con = + - @: se anteponen con un apóstrofo.
const cell = (value: string) => {
  const v = /^[=+\-@]/.test(value) ? `'${value}` : value
  return /[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

/** CSV con punto y coma (Excel en español) y BOM para que lea los acentos. */
export function toCsv(rows: NewsSubscriberRow[]): string {
  const head = ['Nombre', 'Correo', 'Estado', 'Origen', 'Alta', 'Confirmó', 'Baja', 'Bloqueo']
  const lines = rows.map((r) =>
    [r.name ?? '', r.email, STATUS[r.status].label, sourceLabel(r.source), day(r.createdAt), day(r.confirmedAt), day(r.unsubscribedAt), day(r.suppressedAt)]
      .map(cell)
      .join(';'),
  )
  return `\uFEFF${[head.join(';'), ...lines].join('\r\n')}`
}
