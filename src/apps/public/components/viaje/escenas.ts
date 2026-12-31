/** Cálculos puros de las escenas del inicio. `p` es el avance del scroll, de 0 a 1. */

export const limitar = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
/** Avance de una escena que ocurre entre `a` y `b`. */
export const tramo = (p: number, a: number, b: number) => limitar((p - a) / (b - a));
export const suave = (t: number) => t * t * (3 - 2 * t);
export const frena = (t: number) => 1 - (1 - t) ** 3;

const KG_LIVIANO = 250;
const KG_PESADO = 2600;

/** Grosor de letra (200 a 900) para una huella. Logarítmico: un vuelo corto y uno largo difieren en 10 veces. */
export const pesoDeKg = (kg: number) =>
  Math.round(mezcla(200, 900, limitar(Math.log(Math.max(kg, 1) / KG_LIVIANO) / Math.log(KG_PESADO / KG_LIVIANO))));

/** Índice de cuadro en vaivén: 0…n-1 y de vuelta, para que el clip no salte al repetirse. */
export const cuadroEn = (t: number, n: number) => {
  const x = Math.floor(((t % (2 * n)) + 2 * n) % (2 * n));
  return x < n ? x : 2 * n - 1 - x;
};
