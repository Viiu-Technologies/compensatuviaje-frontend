import type { MapRoute } from '../../../shared/components/map/RouteMap';
import { toMapPlace, type Airport } from '../services/airports';
import type { B2CCalculation } from '../services/b2cApi';
import { toDate } from '../ui/format';
import { isGroundTrip } from './tripMode';

export interface TripRoute {
  /** Par de aeropuertos sin importar el sentido: "LIM-SCL". */
  id: string;
  from: string;
  to: string;
  trips: B2CCalculation[];
  pending: B2CCalculation[];
  pendingKg: number;
}

/** Junta los vuelos por ruta; ida y regreso son la misma. Primero las más voladas. */
export function groupRoutes(trips: B2CCalculation[]): TripRoute[] {
  const routes = new Map<string, TripRoute>();
  for (const trip of trips) {
    const { originAirport: from, destinationAirport: to } = trip;
    if (isGroundTrip(trip) || !from || !to) continue;
    const id = [from, to].sort().join('-');
    const route = routes.get(id) ?? { id, from, to, trips: [], pending: [], pendingKg: 0 };
    route.trips.push(trip);
    if (!trip.isCompensated) {
      route.pending.push(trip);
      route.pendingKg += Number(trip.co2Kg) || 0;
    }
    routes.set(id, route);
  }
  return [...routes.values()].sort((a, b) => b.trips.length - a.trips.length || b.pendingKg - a.pendingKg);
}

/** Rutas que se pueden dibujar: las que tienen los dos aeropuertos ubicados. */
export function mapRoutes(routes: TripRoute[], airports: Record<string, Airport>): MapRoute[] {
  return routes.flatMap((r) => {
    const from = toMapPlace(airports[r.from]);
    const to = toMapPlace(airports[r.to]);
    return from && to ? [{ id: r.id, from, to, tone: r.pending.length ? 'pending' as const : 'done' as const }] : [];
  });
}

/** Límite de viajes por pago: los ids van en la URL de Proyectos. */
export const MAX_PER_PAYMENT = 50;

export const sumKg = (trips: B2CCalculation[]) => trips.reduce((sum, t) => sum + (Number(t.co2Kg) || 0), 0);

/**
 * A dónde ir para compensar. Un vuelo pasa por la calculadora, con sus datos;
 * un viaje terrestre ya tiene su huella y, como varios juntos, va a Proyectos.
 */
export function compensateUrl(trips: B2CCalculation[]): string {
  const batch = trips.slice(0, MAX_PER_PAYMENT);
  if (batch.length !== 1) {
    const ids = batch.map((t) => t.id).join(',');
    return `/b2c/projects?calcIds=${encodeURIComponent(ids)}&kg=${Number(sumKg(batch).toFixed(4))}`;
  }
  const [trip] = batch;
  if (isGroundTrip(trip)) return `/b2c/projects?calcId=${encodeURIComponent(trip.id)}&kg=${trip.co2Kg}`;
  const params = new URLSearchParams({
    origin: trip.originAirport,
    destination: trip.destinationAirport,
    cabin: trip.serviceClass || 'economy',
    passengers: String(trip.passengers || 1),
    roundTrip: String(trip.roundTrip || false),
    calculationId: trip.id,
  });
  return `/b2c/calculator?${params.toString()}`;
}

export interface MonthSlot {
  id: string;
  label: string;
  /** "dic" */
  short: string;
  year: number;
  trips: B2CCalculation[];
  pending: B2CCalculation[];
  kg: number;
  pendingKg: number;
}

/**
 * Meses seguidos, del más antiguo al más reciente, tengan viajes o no.
 * `back` retrocede de a `size` meses. Cada viaje cuenta en su propio mes, aunque
 * se haya compensado después.
 */
export function monthSlots(trips: B2CCalculation[], now: Date, back = 0, size = 12): MonthSlot[] {
  const byMonth = new Map(groupByMonth(trips).map((m) => [m.id, m.trips]));
  return Array.from({ length: size }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() + 1 - (back + 1) * size + i, 1);
    const id = monthId(date);
    const inMonth = byMonth.get(id) ?? [];
    const pending = inMonth.filter((t) => !t.isCompensated);
    return {
      id,
      label: monthLabel(date),
      short: date.toLocaleDateString('es-CL', { month: 'short' }).replace('.', ''),
      year: date.getFullYear(),
      trips: inMonth,
      pending,
      kg: sumKg(inMonth),
      pendingKg: sumKg(pending),
    };
  });
}

const monthId = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = (date: Date) => {
  const name = date.toLocaleDateString('es-CL', { month: 'long' });
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${date.getFullYear()}`;
};

export interface TripMonth {
  id: string;
  label: string;
  trips: B2CCalculation[];
}

/** Viajes por mes, del más reciente al más antiguo. Sin fecha válida van al final. */
export function groupByMonth(trips: B2CCalculation[]): TripMonth[] {
  const months = new Map<string, TripMonth>();
  for (const trip of trips) {
    const date = toDate(trip.date);
    const id = date ? monthId(date) : '';
    if (!months.has(id)) {
      months.set(id, { id, label: date ? monthLabel(date) : 'Sin fecha', trips: [] });
    }
    months.get(id)!.trips.push(trip);
  }
  return [...months.values()].sort((a, b) => b.id.localeCompare(a.id));
}
