/**
 * Vistas de la ventanilla: secuencias de cuadros en public/ventanilla, creadas
 * con tools/cuadros-ventanilla.mjs. Son imágenes generadas con IA y solo
 * ambientan; no muestran proyectos ni vuelos reales.
 */
export type Tamano = 'm' | 'd';

export const CUADROS: Record<Tamano, number> = { m: 48, d: 72 };

export interface Clip {
  base: string;
  /** Altura de la imagen que queda al centro a pantalla completa (0 arriba, 1 abajo). */
  foco: number;
}

const CLIPS: Record<string, Clip> = {
  LIM: { base: '/ventanilla/LIM', foco: 0.52 },
  MIA: { base: '/ventanilla/MIA', foco: 0.55 },
  MAD: { base: '/ventanilla/MAD', foco: 0.55 },
  PUQ: { base: '/ventanilla/PUQ', foco: 0.55 },
};

/** null: el destino no tiene vista propia y se dibuja un cielo genérico. */
export const clipDe = (code: string): Clip | null => CLIPS[code] ?? null;

export const urlCuadro = (clip: Clip, tamano: Tamano, i: number) =>
  `${clip.base}/${tamano}/${String(i + 1).padStart(3, '0')}.webp`;

export function cuadroMasCercano<T>(cuadros: Array<T | undefined>, i: number): T | undefined {
  for (let k = 0; k < cuadros.length; k++) {
    const encontrado = cuadros[i - k] ?? cuadros[i + k];
    if (encontrado) return encontrado;
  }
  return undefined;
}

export interface Cuadros {
  total: number;
  cuadro: (i: number) => HTMLImageElement | undefined;
  /** Se cumple cuando el primer cuadro terminó de cargar (o falló). */
  primero: Promise<void>;
}

/** Orden de descarga: uno de cada ocho, luego los intermedios. El scroll responde antes de tenerlos todos. */
const ordenDeCarga = (n: number) => {
  const orden: number[] = [];
  for (const paso of [8, 4, 2, 1]) {
    for (let i = 0; i < n; i += paso) if (!orden.includes(i)) orden.push(i);
  }
  return orden.slice(1);
};

/** Descarga la vista. `resto` retrasa los demás cuadros hasta que la calculadora está lista. */
export function cargarClip(clip: Clip, tamano: Tamano, signal: AbortSignal, resto: Promise<unknown>): Cuadros {
  const total = CUADROS[tamano];
  const imagenes: Array<HTMLImageElement | undefined> = Array(total).fill(undefined);
  const cargar = (i: number) =>
    new Promise<void>((listo) => {
      if (signal.aborted) return listo();
      const img = new Image();
      if (i === 0) img.fetchPriority = 'high';
      img.onload = () => {
        imagenes[i] = img;
        listo();
      };
      img.onerror = () => listo();
      img.src = urlCuadro(clip, tamano, i);
    });

  const primero = cargar(0);
  void Promise.all([primero, resto]).then(() => {
    const cola = ordenDeCarga(total);
    const obrero = async () => {
      while (cola.length && !signal.aborted) await cargar(cola.shift() as number);
    };
    for (let k = 0; k < 4; k++) void obrero();
  });

  return { total, cuadro: (i) => cuadroMasCercano(imagenes, i), primero };
}
