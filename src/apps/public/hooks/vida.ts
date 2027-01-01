import { SplitText } from 'gsap/SplitText';
import { gsap } from './useGsapReveal';

// ── Movimientos de las secciones del inicio ─────────────────────────────────
// Como los de motion.ts, se llaman dentro de useGsapReveal: no corren con
// movimiento reducido y se deshacen al desmontar.

gsap.registerPlugin(SplitText);

const conPuntero = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * El título se arma letra por letra desde detrás de cada palabra. Para la línea
 * de tiempo de la sección, que lo completa de inmediato si ya se pasó de largo.
 */
export function tituloVivo(root: Element, selector: string) {
  const corte = SplitText.create(root.querySelectorAll(selector), { type: 'words,chars', mask: 'words' });
  return gsap.from(corte.chars, {
    yPercent: 125,
    rotation: 16,
    duration: 0.85,
    ease: 'back.out(1.7)',
    stagger: { amount: 0.55 },
    // Devuelve el texto original: la máscara recorta las letras con cola.
    onComplete: () => corte.revert(),
  });
}

export { SplitText };

/** Letras que el puntero empuja; con `peso`, además engordan. Devuelve la limpieza. */
export function letrasVivas(el: HTMLElement, letras: HTMLElement[], peso: boolean) {
  if (!conPuntero()) return () => {};
  const base = Number(getComputedStyle(el).fontWeight) || 400;
  const estado = letras.map(() => ({ x: 0, y: 0, f: 0 }));
  let puntos: Array<{ x: number; y: number }> = [];
  let radio = 0;
  let raton = { x: -9999, y: -9999 };
  let activo = false;

  const medir = () => {
    const caja = el.getBoundingClientRect();
    radio = Math.max(140, parseFloat(getComputedStyle(el).fontSize) * 1.3);
    puntos = letras.map((letra) => {
      letra.style.transform = '';
      const r = letra.getBoundingClientRect();
      return { x: r.left + r.width / 2 - caja.left, y: r.top + r.height / 2 - caja.top };
    });
  };
  const cuadro = () => {
    const caja = el.getBoundingClientRect();
    let quietas = true;
    letras.forEach((letra, i) => {
      const s = estado[i];
      const dx = puntos[i].x - (raton.x - caja.left);
      const dy = puntos[i].y - (raton.y - caja.top);
      const d = Math.hypot(dx, dy) || 1;
      const f = Math.max(0, 1 - d / radio) ** 1.6;
      s.x += ((dx / d) * f * radio * 0.2 - s.x) * 0.16;
      s.y += ((dy / d) * f * radio * 0.2 - s.y) * 0.16;
      s.f += (f - s.f) * 0.16;
      if (s.f < 0.004 && Math.abs(s.x) + Math.abs(s.y) < 0.2) {
        letra.style.transform = '';
        if (peso) letra.style.fontWeight = '';
        return;
      }
      quietas = false;
      letra.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.x * 0.25}deg) scaleY(${1 + s.f * 0.3})`;
      if (peso) letra.style.fontWeight = String(Math.round(base + (900 - base) * s.f));
    });
    if (quietas) {
      activo = false;
      gsap.ticker.remove(cuadro);
    }
  };
  const mover = (e: PointerEvent) => {
    raton = { x: e.clientX, y: e.clientY };
    if (activo) return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left - 120 || e.clientX > r.right + 120 || e.clientY < r.top - 120 || e.clientY > r.bottom + 120) return;
    activo = true;
    medir();
    gsap.ticker.add(cuadro);
  };
  window.addEventListener('pointermove', mover, { passive: true });
  return () => {
    window.removeEventListener('pointermove', mover);
    gsap.ticker.remove(cuadro);
    letras.forEach((letra) => {
      letra.style.transform = '';
      if (peso) letra.style.fontWeight = '';
    });
  };
}

/** Las cifras de un número ruedan hasta su valor. Al terminar vuelve el texto original. */
export function rodarCifras(el: HTMLElement) {
  const texto = el.textContent ?? '';
  const original = [...el.childNodes];
  const columnas: HTMLElement[] = [];
  const piezas = [...texto].map((letra) => {
    const pieza = document.createElement('span');
    if (!/\d/.test(letra)) {
      pieza.textContent = letra;
      return pieza;
    }
    pieza.style.cssText = 'display:inline-block;height:1.1em;overflow:hidden;vertical-align:bottom';
    const columna = document.createElement('span');
    columna.style.display = 'block';
    columna.dataset.cifra = letra;
    for (let i = 0; i < 20; i++) {
      const cifra = document.createElement('span');
      cifra.style.cssText = 'display:block;height:1.1em;line-height:1.1';
      cifra.textContent = String(i % 10);
      columna.append(cifra);
    }
    pieza.append(columna);
    columnas.push(columna);
    return pieza;
  });
  el.replaceChildren(...piezas);
  const devolver = () => el.replaceChildren(...original);
  const giro = gsap.to(columnas, {
    yPercent: (_: number, c: HTMLElement) => -(10 + Number(c.dataset.cifra)) * 5,
    duration: 1.5,
    ease: 'power3.out',
    stagger: 0.09,
    onComplete: devolver,
  });
  return { giro, devolver };
}

/** La imagen se arma con piezas que llegan de todos lados. */
export function armarPorPiezas(img: HTMLImageElement, lado = 6) {
  const marco = img.parentElement;
  const caja = document.createElement('span');
  caja.setAttribute('aria-hidden', 'true');
  caja.style.cssText = `position:absolute;left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${img.offsetWidth}px;height:${img.offsetHeight}px;display:grid;grid-template-columns:repeat(${lado},1fr);pointer-events:none`;
  for (let i = 0; i < lado * lado; i++) {
    const pieza = document.createElement('span');
    const x = ((i % lado) / (lado - 1)) * 100;
    const y = (Math.floor(i / lado) / (lado - 1)) * 100;
    pieza.style.background = `url("${img.src}") ${x}% ${y}% / ${lado * 100}% ${lado * 100}%`;
    caja.append(pieza);
  }
  marco?.append(caja);
  img.style.visibility = 'hidden';
  const terminar = () => {
    img.style.visibility = '';
    caja.remove();
  };
  const giro = gsap.from([...caja.children], {
    x: (i: number) => [-1, 1, 0, 0][i % 4] * 420 + ((i * 37) % 60),
    y: (i: number) => [0, 0, -1, 1][i % 4] * 260 + ((i * 53) % 60),
    rotation: (i: number) => ((i * 47) % 240) - 120,
    autoAlpha: 0,
    duration: 1.1,
    ease: 'power3.out',
    stagger: { amount: 0.7, from: 'random' },
    onComplete: terminar,
  });
  return { giro, terminar };
}
