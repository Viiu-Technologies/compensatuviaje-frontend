import { frena, limitar, tramo } from './escenas';

/** Tope de árboles en el dibujo: más no se distinguen y cuesta moverlos en un celular. */
export const cuantosDibujar = (n: number, ancho: number) => Math.min(n, ancho < 800 ? 30 : 90);

/** Azar repetible: cada árbol conserva su forma entre cuadros. */
const azar = (semilla: number) => () => {
  semilla = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  semilla = (semilla + Math.imul(semilla ^ (semilla >>> 7), 61 | semilla)) ^ semilla;
  return ((semilla ^ (semilla >>> 14)) >>> 0) / 4294967296;
};

const TRONCOS = ['#5F8F82', '#86ADA0', '#B7D0C6'];
const HOJAS = ['#6FB07F', '#93C79A'];

interface Arbol {
  /** Un trazo por nivel de rama: las del mismo nivel comparten grosor. */
  niveles: Path2D[];
  hojas: [Path2D, Path2D];
}

function crecer(
  a: Arbol, x: number, y: number, largo: number, angulo: number, nivel: number, niveles: number,
  avance: number, viento: number, r: () => number,
) {
  // Las ramas de cada nivel salen cuando el anterior ya creció.
  const q = limitar(avance * (niveles + 1) - nivel);
  const [r1, r2, r3] = [r(), r(), r()];
  if (q <= 0) return;
  const giro = angulo + Math.sin(viento + x * 0.01 + nivel) * 0.02 * nivel;
  const x2 = x + Math.sin(giro) * largo * q;
  const y2 = y - Math.cos(giro) * largo * q;
  a.niveles[nivel].moveTo(x, y);
  a.niveles[nivel].lineTo(x2, y2);
  if (nivel === niveles - 1) {
    const hojas = a.hojas[r3 > 0.5 ? 0 : 1];
    const radio = largo * 0.62 * q;
    hojas.moveTo(x2 + radio, y2);
    hojas.arc(x2, y2, radio, 0, Math.PI * 2);
    return;
  }
  crecer(a, x2, y2, largo * (0.7 + r1 * 0.12), giro - 0.3 - r2 * 0.28, nivel + 1, niveles, avance, viento, r);
  crecer(a, x2, y2, largo * (0.7 + r2 * 0.12), giro + 0.3 + r1 * 0.28, nivel + 1, niveles, avance, viento, r);
}

/** Dibuja `n` árboles que crecen con `q` (0 a 1). El viento también sale de `q`: al detener el scroll, se detienen. */
export function dibujarArboleda(c: CanvasRenderingContext2D, n: number, ancho: number, alto: number, q: number) {
  c.clearRect(0, 0, ancho, alto);
  c.lineCap = 'round';
  const angosta = ancho < 700;
  const filas = n <= 12 ? (angosta && n > 3 ? 2 : 1) : n > 45 ? 5 : angosta ? 4 : 3;
  const porFila = Math.ceil(n / filas);
  // Cuánto sube cada fila respecto de la de adelante, como fracción del alto.
  const paso = filas === 2 ? 0.2 : 0.11;
  const suelo = 0.98;
  // Un árbol mide poco más de 4 troncos: así la fila de atrás nunca se corta arriba.
  const tronco = Math.min((alto * (suelo - (filas - 1) * paso)) / 4.4, (ancho / porFila) * (n <= 12 ? 0.52 : 0.42));
  const ramas = ancho < 800 && n > 12 ? 5 : 6;

  for (let i = 0; i < n; i++) {
    const fila = Math.floor(i / porFila);
    const enFila = Math.min(porFila, n - fila * porFila);
    const r = azar(i * 977 + 13);
    const corrida = filas === 1 ? 0 : fila % 2 ? 0.18 : -0.05;
    const x = (ancho * ((i % porFila) + 0.5 + corrida)) / Math.max(enFila, porFila * 0.7);
    const y = alto * (suelo - (filas - 1 - fila) * paso);
    const avance = frena(tramo(q, 0.12 + (i / n) * 0.4, 0.42 + (i / n) * 0.42));
    if (avance <= 0) continue;
    const arbol: Arbol = {
      niveles: Array.from({ length: ramas }, () => new Path2D()),
      hojas: [new Path2D(), new Path2D()],
    };
    const largo = tronco * (0.85 + r() * 0.3);
    crecer(arbol, x, y, largo, (r() - 0.5) * 0.12, 0, ramas, avance, q * 22, r);
    c.strokeStyle = TRONCOS[filas === 1 ? 2 : filas === 2 ? fila + 1 : Math.min(2, fila)];
    arbol.niveles.forEach((trazo, nivel) => {
      c.lineWidth = Math.max(0.7, largo * 0.21 * 0.62 ** nivel);
      c.stroke(trazo);
    });
    arbol.hojas.forEach((hojas, k) => {
      c.fillStyle = HOJAS[k];
      c.fill(hojas);
    });
  }
}
