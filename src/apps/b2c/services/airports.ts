import { useEffect, useMemo, useState } from 'react';
import type { MapPlace } from '../../../shared/components/map/mapMath';

const API_URL = import.meta.env.VITE_APP_API_URL || import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface Airport {
  code: string;
  name: string;
  city: string;
  country: string;
  lat?: number;
  lon?: number;
}

export async function searchAirports(query: string): Promise<Airport[]> {
  const res = await fetch(`${API_URL}/public/airports/search?q=${encodeURIComponent(query)}`);
  const data = await res.json();
  // El backend responde { success: true, data: airports[] }
  return (data.success ? data.data : data.airports) || [];
}

/** Busca un aeropuerto por código IATA; si no hay coincidencia exacta, el primero que devuelva la búsqueda. */
export async function findAirport(code: string): Promise<Airport | null> {
  const list = await searchAirports(code);
  return list.find((a) => a.code === code) || list[0] || null;
}

/** Punto para el mapa, o null si el aeropuerto no trae coordenadas. */
export const toMapPlace = (a: Airport | null | undefined): MapPlace | null =>
  a && Number.isFinite(a.lat) && Number.isFinite(a.lon)
    ? { code: a.code, lat: a.lat as number, lon: a.lon as number, name: a.city || a.code }
    : null;

const known = new Map<string, Airport | null>();
/** Consultas a la vez: cada aeropuerto es una petición. */
const BATCH = 6;

async function loadAirports(codes: string[], isActive: () => boolean) {
  const missing = codes.filter((c) => !known.has(c));
  for (let i = 0; i < missing.length && isActive(); i += BATCH) {
    await Promise.all(missing.slice(i, i + BATCH).map(async (code) => {
      try {
        // Solo coincidencia exacta: otro aeropuerto dibujaría una ruta falsa.
        known.set(code, (await searchAirports(code)).find((a) => a.code === code) ?? null);
      } catch {
        // Sin respuesta no se guarda: se vuelve a pedir en la próxima visita.
      }
    }));
  }
}

/** Aeropuertos de una lista de códigos IATA. `ready` pasa a true al terminar, aunque falte alguno. */
export function useAirports(codes: string[]) {
  const key = useMemo(() => [...new Set(codes)].sort().join(), [codes]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    loadAirports(key ? key.split(',') : [], () => active).then(() => {
      if (active) setLoadedKey(key);
    });
    return () => { active = false; };
  }, [key]);
  const ready = loadedKey === key;
  const airports = useMemo(() => {
    const entries = (key ? key.split(',') : []).flatMap((c) => {
      const a = known.get(c);
      return a ? [[c, a] as const] : [];
    });
    return Object.fromEntries(entries) as Record<string, Airport>;
    // `ready` cambia cuando `known` ya tiene los códigos nuevos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);
  return { airports, ready };
}
