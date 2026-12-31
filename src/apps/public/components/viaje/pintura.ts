import { cuadroEn, frena, limitar, mezcla, repartirPaneles, suave, tramo, type Marco } from './escenas';
import type { Clip, Cuadros } from './clips';

export interface Vista {
  code: string;
  clip: Clip | null;
  cuadros: Cuadros | null;
}

const caja = (c: CanvasRenderingContext2D, m: Marco, r: number) => {
  c.beginPath();
  // Safari anterior a 16 no tiene roundRect.
  if (c.roundRect) c.roundRect(m.x, m.y, m.w, m.h, Math.min(r, m.w / 2, m.h / 2));
  else c.rect(m.x, m.y, m.w, m.h);
};

let nubeLista: HTMLCanvasElement | null = null;

/** Un banco de nubes de bordes suaves, dibujado una sola vez y reutilizado a distintos tamaños. */
function nube() {
  if (nubeLista) return nubeLista;
  const cv = document.createElement('canvas');
  cv.width = 640;
  cv.height = 200;
  const c = cv.getContext('2d');
  for (let i = 0; c && i < 46; i++) {
    const lejos = ((i * 0.618034) % 1) * 2 - 1;
    const radio = 26 + 62 * (1 - Math.abs(lejos)) * (0.45 + 0.55 * ((i * 0.381966) % 1));
    const x = 320 + lejos * 250;
    const y = 132 - radio * 0.45 + 14 * ((i * 0.7548) % 1);
    const bruma = c.createRadialGradient(x, y, 0, x, y, radio);
    bruma.addColorStop(0, 'rgba(255,255,255,.3)');
    bruma.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = bruma;
    c.fillRect(x - radio, y - radio, radio * 2, radio * 2);
  }
  return (nubeLista = cv);
}

/** Cielo para los destinos sin vista propia: horizonte y bancos de nubes que avanzan con el vuelo. */
function pintarCielo(c: CanvasRenderingContext2D, m: Marco, t: number) {
  const cielo = c.createLinearGradient(0, m.y, 0, m.y + m.h);
  cielo.addColorStop(0, '#2F6F7A');
  cielo.addColorStop(0.55, '#A9CCCB');
  cielo.addColorStop(1, '#E4EEEA');
  c.fillStyle = cielo;
  c.fillRect(m.x, m.y, m.w, m.h);
  // De lejos a cerca: las de abajo son más grandes y pasan más rápido.
  for (let i = 0; i < 26; i++) {
    const cerca = i / 26;
    const ancho = Math.max(m.w, m.h * 0.6) * mezcla(0.3, 1.5, cerca);
    const recorrido = m.w + ancho * 2;
    const x = m.x - ancho + ((i * 0.381966 * recorrido + t * mezcla(0.4, 2.4, cerca)) % recorrido);
    const y = m.y + m.h * mezcla(0.5, 0.98, cerca);
    c.drawImage(nube(), x - ancho / 2, y - ancho * 0.12, ancho, ancho * 0.31);
  }
}

function pintarCuadro(c: CanvasRenderingContext2D, img: HTMLImageElement, m: Marco, z: number, foco: number) {
  // Sin acercamiento extra: la imagen crece solo lo que crece la ventana.
  const escala = Math.max(m.w / img.width, m.h / img.height);
  const w = img.width * escala;
  const h = img.height * escala;
  c.drawImage(img, m.x + (m.w - w) / 2, m.y + (m.h - h) * mezcla(0.5, foco, z), w, h);
}

interface Escena {
  ancho: number;
  alto: number;
  /** Posición de la ventanilla antes de atravesarla. */
  ventana: Marco;
  /** Avance del scroll, 0 a 1. */
  p: number;
  /** Tiempo propio del video, en cuadros. */
  fase: number;
  /** 0 abierta, 1 cerrada. */
  persiana: number;
  vista: Vista;
  /** El titular va sobre la imagen (celular): se oscurece la parte baja para que se lea. */
  sombraTitular: boolean;
  /** Las otras ciudades, en el orden de repartirPaneles(). undefined: todavía sin cargar. */
  vecinas: Array<HTMLImageElement | undefined>;
}

/** De dónde llega cada ciudad vecina: [horizontal, vertical, giro]. */
const LLEGADAS = [[-1.1, 0.25, -0.35], [0.15, -1.15, 0.28], [1.1, 0.3, 0.4]];

/** Las otras ciudades llegan volando desde los bordes y completan la fila de ventanas. */
function pintarVecinas(c: CanvasRenderingContext2D, e: Escena, paneles: Marco[]) {
  paneles.forEach((m, i) => {
    const llega = frena(tramo(e.p, 0.13 + i * 0.045, 0.36 + i * 0.045));
    if (!llega) return;
    const falta = 1 - llega;
    const [dx, dy, giro] = LLEGADAS[i];
    const img = e.vecinas[i];
    c.save();
    c.translate(m.x + m.w / 2 + dx * falta * e.ancho * 0.8, m.y + m.h / 2 + dy * falta * e.alto);
    c.rotate(giro * falta);
    const tamano = mezcla(0.55, 1, llega);
    c.scale(tamano, tamano);
    const local: Marco = { x: -m.w / 2, y: -m.h / 2, w: m.w, h: m.h };
    caja(c, local, m.w * 0.44 * falta);
    c.clip();
    c.fillStyle = '#5E8C8C';
    c.fillRect(local.x, local.y, local.w, local.h);
    if (img) {
      const escala = Math.max(m.w / img.width, m.h / img.height);
      const w = img.width * escala;
      const h = img.height * escala;
      // El paisaje pasa de lado mientras se avanza.
      c.drawImage(img, local.x + (m.w - w) * mezcla(0.15, 0.85, e.p), local.y + (m.h - h) / 2, w, h);
    }
    // Un paso atrás del destino, que es la ventana que importa.
    c.fillStyle = `rgba(0,40,40,${0.42 * llega})`;
    c.fillRect(local.x, local.y, local.w, local.h);
    c.restore();
  });
}

export function pintarVentanilla(c: CanvasRenderingContext2D, e: Escena) {
  const { ancho, alto, ventana: v, p, vista } = e;
  c.clearRect(0, 0, ancho, alto);
  const z = suave(tramo(p, 0.05, 0.42));
  const { destino: d, vecinas } = repartirPaneles(ancho, alto);
  const m: Marco = { x: mezcla(v.x, d.x, z), y: mezcla(v.y, d.y, z), w: mezcla(v.w, d.w, z), h: mezcla(v.h, d.h, z) };
  const radio = mezcla(v.w * 0.44, 0, z);
  c.imageSmoothingQuality = 'high';
  pintarVecinas(c, e, vecinas);

  if (z < 1) {
    // Con vecinas el marco se afina hasta la separación entre ventanas; sola, sale de la pantalla.
    const borde = vecinas.length ? mezcla(26, 5, z) : mezcla(14, 90, z);
    c.save();
    c.shadowColor = 'rgba(7,61,61,.22)';
    c.shadowBlur = 40;
    c.shadowOffsetY = 14;
    c.fillStyle = '#F8FAF9';
    caja(c, { x: m.x - borde, y: m.y - borde, w: m.w + borde * 2, h: m.h + borde * 2 }, radio + borde);
    c.fill();
    c.restore();
    c.fillStyle = '#CBD6D1';
    caja(c, { x: m.x - 6, y: m.y - 6, w: m.w + 12, h: m.h + 12 }, radio + 6);
    c.fill();
  }

  c.save();
  caja(c, m, radio);
  c.clip();
  if (!vista.cuadros || !vista.clip) {
    pintarCielo(c, m, e.fase * 6 + p * 900);
  } else {
    const { total, cuadro } = vista.cuadros;
    const t = e.fase + p * 1.25 * total;
    const actual = cuadro(cuadroEn(t, total));
    const siguiente = cuadro(cuadroEn(t + 1, total));
    if (actual) {
      pintarCuadro(c, actual, m, z, vista.clip.foco);
      // Son pocos cuadros por segundo: fundir con el siguiente evita los saltos.
      if (siguiente && siguiente !== actual) {
        c.globalAlpha = t - Math.floor(t);
        pintarCuadro(c, siguiente, m, z, vista.clip.foco);
        c.globalAlpha = 1;
      }
    } else {
      c.fillStyle = '#B9CBC5';
      c.fillRect(m.x, m.y, m.w, m.h);
    }
  }
  if (e.sombraTitular && z < 1) {
    const sombra = c.createLinearGradient(0, m.y + m.h * 0.25, 0, m.y + m.h * 0.75);
    sombra.addColorStop(0, 'rgba(0,40,40,0)');
    sombra.addColorStop(1, `rgba(0,40,40,${0.68 * (1 - z)})`);
    c.fillStyle = sombra;
    c.fillRect(m.x, m.y, m.w, m.h);
  }
  if (e.persiana > 0) {
    const baja = m.h * suave(limitar(e.persiana));
    c.fillStyle = '#EEF2F0';
    c.fillRect(m.x, m.y, m.w, baja);
    c.fillStyle = '#CBD6D1';
    c.fillRect(m.x, m.y + baja - 10, m.w, 10);
  }
  c.restore();
}

// ── Ciudad ──

/** Desde qué borde llega cada letra: [horizontal, vertical]. */
const LADOS = [[-1, 0], [0, -1], [1, 0], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]];
/** Ciudades con fuente propia (clases vt-letra--XXX en Ventanilla.css). */
export const CON_FUENTE = ['LIM', 'MIA', 'MAD', 'PUQ'];

export const tamanoCiudad = (ciudad: string, ancho: number, alto: number) => {
  const palabras = ciudad.split(' ');
  const larga = Math.max(4, ...palabras.map((x) => x.length));
  return Math.min((ancho * 1.2) / larga, alto * 0.44, (alto * 0.8) / palabras.length);
};

export function moverCiudad(caja: HTMLElement, code: string, p: number, ancho: number, alto: number) {
  const visible = tramo(p, 0.24, 0.34) * (1 - tramo(p, 0.5, 0.57));
  caja.style.opacity = String(visible);
  caja.style.visibility = visible ? 'visible' : 'hidden';
  if (!visible) return;
  const letras = caja.querySelectorAll<HTMLElement>('.vt-letra');
  letras.forEach((letra, i) => {
    const k = (i / letras.length) * 0.05;
    const falta = 1 - frena(tramo(p, 0.25 + k, 0.38 + k));
    const sale = suave(tramo(p, 0.49 + k * 0.6, 0.57));
    const [dx, dy] = LADOS[i % 8];
    const [ex, ey] = LADOS[(i + 3) % 8];
    const x = (dx * falta + ex * sale) * ancho * 0.6;
    const y = (dy * falta + ey * sale) * alto * 0.7;
    letra.style.transform = `translate(${x}px, ${y}px) rotate(${(dx || dy) * (falta * 70 + sale * 40)}deg)`;
    // Cada letra pasa por las otras tipografías y se detiene en la de su ciudad.
    const paso = Math.floor(tramo(p, 0.27 + k, 0.42 + k) * 6);
    const fuente = paso >= 6 ? code : CON_FUENTE[(i + paso) % 4];
    if (letra.dataset.fuente !== fuente) letra.dataset.fuente = fuente;
  });
}
