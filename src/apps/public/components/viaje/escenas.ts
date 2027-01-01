/** Cálculos puros de las escenas del inicio. `p` es el avance del scroll, de 0 a 1. */

export const limitar = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
/** Avance de una escena que ocurre entre `a` y `b`. */
export const tramo = (p: number, a: number, b: number) => limitar((p - a) / (b - a));
/**
 * Acerca el avance mostrado a la meta del scroll sin pasar de un ritmo que se alcance
 * a ver: la escena completa dura al menos `ms` hacia adelante y un tercio hacia atrás.
 */
export const perseguir = (q: number, meta: number, dt: number, ms: number) =>
  q + limitar(meta - q, (-3 * dt) / ms, dt / ms);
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

export interface Marco {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Tamaño de los cuadros de escritorio. Los clips son verticales. */
export const CUADRO = { ancho: 950, alto: 1536 };
const SEPARACION = 10;

/**
 * Dónde termina cada ventana al atravesar la escena. En pantallas anchas un
 * solo clip vertical tendría que ampliarse para llenarla y se vería borroso:
 * el destino crece hasta la altura de la pantalla y otras tres ciudades llenan
 * el resto. En el celular la pantalla ya es vertical y basta con el destino.
 */
export function repartirPaneles(ancho: number, alto: number): { destino: Marco; vecinas: Marco[] } {
  if (ancho <= 800) return { destino: { x: 0, y: 0, w: ancho, h: alto }, vecinas: [] };
  const w = Math.min((alto * CUADRO.ancho) / CUADRO.alto, ancho * 0.46);
  const resto = (ancho - w - SEPARACION * 3) / 3;
  const vecina = (x: number): Marco => ({ x, y: 0, w: resto, h: alto });
  const x = resto + SEPARACION;
  return {
    destino: { x, y: 0, w, h: alto },
    vecinas: [vecina(0), vecina(x + w + SEPARACION), vecina(ancho - resto)],
  };
}
