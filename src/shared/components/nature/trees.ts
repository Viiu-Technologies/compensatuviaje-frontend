/** Siluetas con la base del tronco en (0, 0) y unas 30 unidades de alto. */
export type TreeKind = 'araucaria' | 'cipres' | 'coihue';

/** Rama de araucaria: un arco con las puntas hacia arriba. */
const bough = (y: number, w: number, h: number) =>
  `M${-w} ${y - h * 0.55}Q${-w * 0.45} ${y + h * 0.35} 0 ${y + h * 0.3}Q${w * 0.45} ${y + h * 0.35} ${w} ${y - h * 0.55}Q${w * 0.5} ${y - h * 1.1} 0 ${y - h * 1.15}Q${-w * 0.5} ${y - h * 1.1} ${-w} ${y - h * 0.55}Z`;

const tier = (top: number, base: number, w: number) =>
  `M0 ${top}Q${w * 0.25} ${base - 3} ${w} ${base}Q0 ${base + 1.8} ${-w} ${base}Q${-w * 0.25} ${base - 3} 0 ${top}Z`;

const blob = (left: number, y: number, rx: number, ry: number) =>
  `M${left} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

/** Mismo sentido que las ramas: al cruzarse no se recortan. */
const trunk = (w: number, h: number) => `M${w} 0L${w * 0.55} ${-h}H${-w * 0.55}L${-w} 0Z`;

export const TREES: Record<TreeKind, string> = {
  araucaria: trunk(0.95, 27) + bough(-18.2, 5.6, 2.2) + bough(-20.8, 9, 2.7) + bough(-23.8, 10.4, 3) + bough(-26.8, 7.6, 2.8) + bough(-29, 4, 2.2),
  cipres: 'M-0.8 0V-5H0.8V0Z' + tier(-15, -3.5, 6) + tier(-22, -9.5, 4.8) + tier(-30, -16, 3.5),
  coihue: trunk(1.05, 22) + blob(-7.6, -13, 4.4, 2.6) + blob(-1.4, -15.5, 5.2, 2.8) + blob(-6.4, -19, 5, 3) + blob(-3.9, -23, 4.6, 3) + blob(-2.2, -26.2, 3, 2.4),
};
