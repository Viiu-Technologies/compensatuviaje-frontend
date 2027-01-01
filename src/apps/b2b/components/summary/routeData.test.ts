import { describe, expect, it } from 'vitest'
import type { FlightRoute } from '../../services/batchService'
import { commonHub, fromHub, leader, routeMonths, routeName, routesIn, routeWidth } from './routeData'

const place = (code: string) => ({ code, name: code, lat: 0, lon: 0 })
const route = (from: string, to: string, months: [string, number][]): FlightRoute => ({
  id: `${from}-${to}`,
  from: place(from),
  to: place(to),
  flights: months.length,
  passengers: months.length,
  kg: months.reduce((sum, [, kg]) => sum + kg, 0),
  months: months.map(([month, kg]) => ({ month, kg, flights: 1, passengers: 1 })),
})
const routes = [
  route('ANF', 'SCL', [['2026-10', 1000], ['2026-12', 3000]]),
  route('LIM', 'SCL', [['2026-10', 2000]]),
]

describe('datos del mapa de rutas', () => {
  it('pone primero el aeropuerto base', () => {
    expect(fromHub(routes).map(routeName)).toEqual(['SCL – ANF', 'SCL – LIM'])
  })

  it('un solo tramo conserva su orden', () => {
    expect(routeName(fromHub([routes[0]])[0])).toBe('ANF – SCL')
  })

  it('reconoce cuando todos los tramos salen de la misma ciudad', () => {
    expect(commonHub(fromHub(routes))).toBe('SCL')
    expect(commonHub([...fromHub(routes), route('LIM', 'MIA', [])])).toBeNull()
    expect(commonHub([routes[0]])).toBeNull()
  })

  it('filtra por mes con las cifras de ese mes y reordena', () => {
    expect(routesIn(routes, null).map((r) => r.kg)).toEqual([4000, 2000])
    expect(routesIn(routes, '2026-10').map((r) => [r.id, r.kg, r.flights])).toEqual([['LIM-SCL', 2000, 1], ['ANF-SCL', 1000, 1]])
    expect(routesIn(routes, '2026-11')).toEqual([])
  })

  it('suma los tramos por mes y deja en cero el que falta', () => {
    expect(routeMonths(routes).map((m) => [m.key, m.tons])).toEqual([['2026-10', 3], ['2026-11', 0], ['2026-12', 3]])
  })

  it('con empate no hay líder', () => {
    expect(leader(routeMonths(routes), (m) => m.tons)).toBeNull()
    expect(leader(routes, (r) => r.kg)?.id).toBe('ANF-SCL')
    expect(leader([], () => 1)).toBeNull()
  })

  it('el grosor crece con la emisión y nunca baja de 2 px', () => {
    expect(routeWidth(0, 100)).toBe(2)
    expect(routeWidth(100, 100)).toBe(9)
    expect(routeWidth(5, 0)).toBe(2)
  })
})
