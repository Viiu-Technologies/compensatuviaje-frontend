import { factorOf, haversine, type Cabin } from '../factorBench/model';
import type { Flight } from '../howItWorks/flight';
import { POPULAR_AIRPORTS } from '../../services/publicApi';

// La cuenta de un equipo que viaja junto, con la misma tabla DEFRA que usa el backend.

export const FILAS = 4;
export const COLUMNAS = 10;
export const ASIENTOS = FILAS * COLUMNAS;

/** Las personas que se ven en el video de Empresas: el panel parte con ellas. */
export const EQUIPO_DEL_VIDEO = 3;

export interface Destino {
  clave: string;
  nombre: string;
  ruta: string;
  km: number;
}

const DESDE_SANTIAGO = [
  ['PUQ', 'Punta Arenas'],
  ['LIM', 'Lima'],
  ['MIA', 'Miami'],
  ['MAD', 'Madrid'],
] as const;

const punto = (code: string) => {
  const a = POPULAR_AIRPORTS.find((x) => x.code === code);
  return [a?.lat ?? NaN, a?.lon ?? NaN];
};

/** El vuelo de la calculadora va primero, con la distancia que devolvió el backend. */
export function destinosDe(vuelo: Flight): Destino[] {
  const propio = {
    clave: 'vuelo',
    nombre: vuelo.cityTo,
    ruta: `${vuelo.cityFrom} a ${vuelo.cityTo}`,
    km: vuelo.km,
  };
  const otros = DESDE_SANTIAGO
    .filter(([code]) => vuelo.from.code !== 'SCL' || code !== vuelo.to.code)
    .map(([code, nombre]) => ({ clave: code, nombre, ruta: `Santiago a ${nombre}`, km: haversine(punto('SCL'), punto(code)) }))
    .filter((d) => Number.isFinite(d.km));
  return [propio, ...otros];
}

export const equipoInicial = (vuelo: Flight) =>
  vuelo.pax > 1 ? Math.min(ASIENTOS, vuelo.pax) : EQUIPO_DEL_VIDEO;

export function cuentaDe(km: number, cabina: Cabin, personas: number, idaYVuelta: boolean) {
  const factor = factorOf(km, cabina);
  const recorrido = km * (idaYVuelta ? 2 : 1);
  return { recorrido, factor, kg: recorrido * factor * personas };
}

/** Número de asiento (1 a 40) bajo el puntero; se llenan por columnas, desde la nariz del avión. */
export const asientoEn = (x: number, y: number, ancho: number, alto: number) => {
  const col = Math.min(COLUMNAS - 1, Math.max(0, Math.floor((x / ancho) * COLUMNAS)));
  const fila = Math.min(FILAS - 1, Math.max(0, Math.floor((y / alto) * FILAS)));
  return col * FILAS + fila + 1;
};
