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
    const id = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}` : '';
    if (!months.has(id)) {
      const name = date?.toLocaleDateString('es-CL', { month: 'long' }) ?? '';
      const label = date ? `${name.charAt(0).toUpperCase()}${name.slice(1)} ${date.getFullYear()}` : 'Sin fecha';
      months.set(id, { id, label, trips: [] });
    }
    months.get(id)!.trips.push(trip);
  }
  return [...months.values()].sort((a, b) => b.id.localeCompare(a.id));
}
