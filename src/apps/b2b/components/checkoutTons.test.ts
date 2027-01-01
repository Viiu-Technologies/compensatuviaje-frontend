import { describe, expect, it } from 'vitest'
import { calculateUnitsFromTons } from '../../../utils/carbon'
import { maxTons, purchasableTons, suggestedTons } from './checkoutTons'

const project = (availableUnits: number, carbon_capture_per_unit: number | null = 20) =>
  ({ availableUnits, carbon_capture_per_unit }) as never
const debt = (tonsPending: number) => ({ totalEmitted: 100, totalCompensated: 0, tonsPending })

describe('toneladas que se pueden comprar', () => {
  it('redondea el cupo hacia abajo: con 19,68 t ofrece 19,6', () => {
    expect(purchasableTons(project(984))).toBe(19.6)
    expect(suggestedTons(project(984), debt(37.7))).toBe(19.6)
  })

  it('nunca pide más unidades de las que quedan', () => {
    for (const capture of [7, 20, 21.5, 30, 250]) {
      for (let units = 1; units <= 3000; units++) {
        const tons = purchasableTons(project(units, capture))
        expect(calculateUnitsFromTons(tons, capture)).toBeLessThanOrEqual(units)
      }
    }
  })

  it('con cupo de sobra sugiere lo pendiente', () => {
    expect(suggestedTons(project(5000), debt(37.7))).toBe(37.7)
    expect(maxTons(project(5000), debt(37.7))).toBe(37.7)
  })

  it('sin deuda sugiere 1 t, o lo que quede si es menos', () => {
    expect(suggestedTons(project(5000), null)).toBe(1)
    expect(suggestedTons(project(20), null)).toBe(0.4)
  })

  it('lo sugerido nunca supera el máximo del control', () => {
    for (const d of [null, debt(0.03), debt(0.44), debt(12.34), debt(400)]) {
      for (const units of [0, 4, 5, 26, 984, 5000]) {
        expect(suggestedTons(project(units), d)).toBeLessThanOrEqual(maxTons(project(units), d))
      }
    }
  })

  it('sin captura por unidad, el cupo ya viene en toneladas', () => {
    expect(purchasableTons(project(12.37, null))).toBe(12.3)
  })
})
