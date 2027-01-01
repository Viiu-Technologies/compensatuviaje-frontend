import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../../hooks/useGsapReveal';
import { FIJA } from './fija';
import type { Marco } from './escenas';
import { retener, soltar } from './entrada';
import './Bienvenida.css';

/**
 * Bienvenida de la primera visita: la cabina a oscuras, la persiana sube, la
 * vista llena la pantalla y se encoge hasta la ventanilla del inicio. Dura unos
 * cinco segundos y cualquier gesto la adelanta. `/?bienvenida` la repite.
 */

const CLAVE = 'ctv:bienvenida';
const FOTO = '/clips/bienvenida.webp';
/** Con una conexión lenta se entra directo: nadie espera por la bienvenida. */
const ESPERA_MAXIMA = 1800;
const PALABRA = [...'bienvenida'];
/** Desde qué lado llega cada letra: [horizontal, vertical]. */
const LADOS = [[-1, -1], [0, -1], [-1, 1], [0, 1], [1, -1], [-1, 0], [0, -1], [1, 1], [0, 1], [1, 0]];

const corresponde = () => {
  if (!window.matchMedia(FIJA).matches || window.location.hash) return false;
  if (new URLSearchParams(window.location.search).has('bienvenida')) return true;
  try {
    return !localStorage.getItem(CLAVE);
  } catch {
    // Sin almacenamiento saldría en cada visita: mejor ninguna.
    return false;
  }
};

const lista = () => {
  const foto = new Image();
  foto.src = FOTO;
  return Promise.all([foto.decode(), document.fonts?.load('600 1em Outfit')]);
};

const Bienvenida = () => {
  const [visible, setVisible] = useState(corresponde);
  const raiz = useRef<HTMLDivElement>(null);
  const adelantar = useRef<() => void>(() => {});

  // Antes del primer dibujo, para que el titular del inicio sepa que debe esperar.
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!visible || !el) return;
    const q = gsap.utils.selector(el);
    const [cabina] = q('.bv-cabina');
    const [vista] = q('.bv-vista');
    const [marco] = q('.bv-marco');
    const [persiana] = q('.bv-persiana');
    retener();

    // Sin la barra de desplazamiento, igual que la escena del inicio.
    const ancho = el.clientWidth;
    const alto = el.clientHeight;
    const pantalla = `${window.innerWidth}x${window.innerHeight}`;
    const h = Math.min(alto * 0.66, (ancho * 0.72) / 0.68);
    const w = h * 0.68;
    // La ventana se recorta, no se amplía: la foto conserva su nitidez.
    const v = { x: (ancho - w) / 2, y: (alto - h) / 2, w, h, r: w * 0.44, borde: 20 };
    const colocar = () => {
      const { x, y, r, borde } = v;
      const caja = `inset(${y}px ${ancho - x - v.w}px ${alto - y - v.h}px ${x}px round ${r}px)`;
      vista.style.clipPath = caja;
      gsap.set(marco, { x: x - borde, y: y - borde, width: v.w + borde * 2, height: v.h + borde * 2, borderRadius: r + borde });
    };
    colocar();
    gsap.set(persiana, { left: v.x, top: v.y, width: w, height: h });

    let cerrada = false;
    const terminar = () => {
      if (cerrada) return;
      cerrada = true;
      soltar();
      setVisible(false);
    };
    const destino = () => {
      const dato = document.querySelector<HTMLElement>('.vt-lienzo')?.dataset.marco;
      const m: Marco = dato ? JSON.parse(dato) : { x: 0, y: 0, w: ancho, h: alto };
      // Mismo grosor que el marco que dibuja pintura.ts.
      return { ...m, r: m.w * 0.44, borde: ancho <= 800 ? 14 : 26 };
    };

    const tl = gsap.timeline({ paused: true, onComplete: terminar });
    tl.from(q('.bv-letra'), {
      x: (i: number) => LADOS[i][0] * ancho * 0.6,
      y: (i: number) => LADOS[i][1] * alto * 0.7,
      rotation: (i: number) => (LADOS[i][0] || LADOS[i][1]) * 50,
      duration: 1.15,
      ease: 'expo.out',
      stagger: 0.035,
    }, 0)
      .set(q('.bv-texto'), { visibility: 'visible' }, 0)
      .from(q('.bv-linea'), { yPercent: 120, duration: 0.7, ease: 'power3.out', stagger: 0.12 }, 0.55)
      // Amanece en la cabina mientras sube la persiana.
      .to(persiana, { yPercent: -101, duration: 1.15, ease: 'power2.inOut' }, 1.15)
      .to(q('.bv-luz'), { opacity: 1, duration: 1.2, ease: 'power1.out' }, 1.25)
      .fromTo(q('.bv-letra'), { fontWeight: 300 }, { fontWeight: 800, duration: 0.7, ease: 'power2.out', stagger: 0.05 }, 1.25)
      // La ventana crece hasta ser toda la pantalla.
      .set(persiana, { visibility: 'hidden' }, 2.4)
      .to(v, { x: 0, y: 0, w: ancho, h: alto, r: 0, borde: 60, duration: 1.05, ease: 'power3.inOut', onUpdate: colocar }, 2.45)
      .to(q('.bv-letra'), {
        x: (i: number) => LADOS[9 - i][0] * ancho * 1.15,
        y: (i: number) => LADOS[9 - i][1] * alto * 1.1,
        duration: 0.75,
        ease: 'power3.in',
        stagger: 0.02,
      }, 3.15)
      .to(q('.bv-linea'), { yPercent: -120, duration: 0.4, ease: 'power2.in' }, 3.2)
      .to(q('.bv-sombra'), { opacity: 0, duration: 0.5 }, 3.5)
      // Detrás ya está la página: la vista se encoge hasta su ventanilla.
      .add(() => {
        cabina.style.visibility = 'hidden';
        soltar();
        gsap.to(v, { ...destino(), duration: 1.05 / tl.timeScale(), ease: 'power3.inOut', onUpdate: colocar });
      }, 4)
      .to(marco, { backgroundColor: '#F8FAF9', borderColor: '#F8FAF9', duration: 0.5, ease: 'none' }, 4)
      .to(q('.bv-saltar'), { opacity: 0, duration: 0.3 }, 4)
      .to([vista, marco], { opacity: 0, duration: 0.4, ease: 'none' }, 5.05);

    adelantar.current = () => {
      // Antes de empezar (foto sin cargar) se entra directo.
      if (tl.paused()) terminar();
      else tl.timeScale(4);
    };

    let montada = true;
    const limite = window.setTimeout(() => montada && terminar(), ESPERA_MAXIMA);
    lista().then(
      () => {
        if (!montada || cerrada) return;
        window.clearTimeout(limite);
        try {
          localStorage.setItem(CLAVE, '1');
        } catch {
          // Solo pasa al pedirla con ?bienvenida.
        }
        tl.play();
      },
      () => montada && terminar(),
    );

    const gesto = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      adelantar.current();
    };
    const tecla = () => adelantar.current();
    // El navegador también avisa sin que el tamaño haya cambiado.
    const redimension = () => {
      if (`${window.innerWidth}x${window.innerHeight}` !== pantalla) terminar();
    };
    el.addEventListener('wheel', gesto, { passive: false });
    el.addEventListener('touchmove', gesto, { passive: false });
    window.addEventListener('keydown', tecla);
    window.addEventListener('resize', redimension);
    return () => {
      montada = false;
      window.clearTimeout(limite);
      tl.revert();
      gsap.killTweensOf(v);
      soltar();
      el.removeEventListener('wheel', gesto);
      el.removeEventListener('touchmove', gesto);
      window.removeEventListener('keydown', tecla);
      window.removeEventListener('resize', redimension);
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <div ref={raiz} className="bv" onClick={() => adelantar.current()}>
      <div className="bv-cabina" aria-hidden="true">
        <div className="bv-luz" />
      </div>
      <div className="bv-marco" aria-hidden="true" />
      <div className="bv-vista" aria-hidden="true">
        <img src={FOTO} alt="" width={1440} height={810} fetchPriority="high" />
        <div className="bv-sombra" />
        <div className="bv-persiana" />
      </div>
      <p className="bv-texto" aria-hidden="true">
        <span className="bv-renglon"><span className="bv-linea">Te damos la</span></span>
        <span className="bv-palabra">
          {PALABRA.map((letra, i) => <span key={i} className="bv-letra">{letra}</span>)}
        </span>
        <span className="bv-renglon bv-renglon--fin"><span className="bv-linea">a bordo</span></span>
      </p>
      <button type="button" className="bv-saltar">Saltar bienvenida</button>
    </div>
  );
};

export default Bienvenida;
