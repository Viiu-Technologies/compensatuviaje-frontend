import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../../hooks/useGsapReveal';
import QuickFlightCalculator, { type CabinCode } from '../QuickFlightCalculator';
import { flightFromEstimate, setFlight, useFlight } from '../howItWorks/flight';
import type { EstimateResponse } from '../../services/publicApi';
import { getSmoothScroller, registerSectionScroller, scrollToY } from '../../hooks/smoothScroll';
import { HEADER_HEIGHT, setHeaderTheme } from '../../hooks/useHeaderTheme';
import Ciudad from './Ciudad';
import { cargarClip, clipDe, urlCuadro } from './clips';
import { alQuedarVisible } from './entrada';
import { limitar, mezcla, perseguir, pesoDeKg, suave, tramo, type Marco } from './escenas';
import { FIJA } from './fija';
import { CON_FUENTE, moverCiudad, pintarVentanilla, tamanoCiudad, type Vista } from './pintura';
import { useMedia } from './useMedia';
import './Ventanilla.css';

/**
 * Primera pantalla del inicio: la calculadora junto a una ventanilla de avión.
 * Al bajar, la ventanilla crece hasta la altura de la pantalla y otras tres
 * llegan desde los bordes; aparece la ciudad de destino y los kg suben mientras
 * se dibuja la ruta. Al terminar el conteo los videos se apagan y la cifra pasa
 * de la esquina al centro. Sin scroll fijado (ver fija.ts) no hay video y la cifra
 * final va en un bloque debajo.
 */

/** Avance en el que la cifra ya está en el centro, con su equivalencia: ahí termina «Volar esta ruta». */
const LLEGADA = 0.89;
const SEGUNDOS_DE_VUELO = 8;
/** Lo mínimo que dura el viaje completo, aunque el scroll salte hasta el final. */
const MS_VIAJE = 5000;
/** Cuadros por ms del video en reposo, como fracción del clip (8 s a ¾ de velocidad). */
const RITMO = 0.75 / 8000;
/** Si la calculadora no responde, el resto de los cuadros se descarga igual. */
const ESPERA_MAXIMA = 4000;

const entero = (n: number) => Math.round(n).toLocaleString('es-CL');

/** Las palabras del titular llegan de distintos lados: x e y en fracción de pantalla, giro en grados. */
const TITULAR: Array<[string, number, number, number]> = [
  ['¿Cuánto', -0.6, 0, -12],
  ['pesa', 0, -0.6, 18],
  ['tu', 0.5, -0.2, 20],
  ['próximo', -0.4, 0.5, -16],
  ['vuelo?', 0.5, 0.4, 12],
];

const Ventanilla = () => {
  const vuelo = useFlight();
  const fija = useMedia(FIJA);
  const [pausado, setPausado] = useState(false);

  const seccion = useRef<HTMLElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const entrada = useRef<HTMLDivElement>(null);
  const pausa = useRef<HTMLButtonElement>(null);
  const ciudad = useRef<HTMLDivElement>(null);
  const lectura = useRef<HTMLDivElement>(null);
  const bloque = useRef<HTMLDivElement>(null);
  const cifra = useRef<HTMLSpanElement>(null);
  const arco = useRef<SVGPathElement>(null);
  const niebla = useRef<HTMLDivElement>(null);

  // El bucle de dibujo lee siempre lo último sin reiniciarse.
  const vueloRef = useRef(vuelo);
  vueloRef.current = vuelo;
  const pausadoRef = useRef(pausado);
  pausadoRef.current = pausado;
  const calculadoraLista = useRef<() => void>(() => {});

  const alCalcular = useCallback((data: EstimateResponse, request: { cabinCode: CabinCode }) => {
    setFlight(flightFromEstimate(data, request.cabinCode));
    calculadoraLista.current();
  }, []);
  // Vuelve al vuelo de ejemplo, que se muestra como tal.
  const alFallar = useCallback(() => setFlight(null), []);

  useEffect(
    () =>
      registerSectionScroller('calculadora', (behavior) => {
        if (seccion.current) scrollToY(seccion.current.getBoundingClientRect().top + window.scrollY, behavior);
      }),
    [],
  );

  useLayoutEffect(() => {
    if (!fija || !entrada.current) return;
    // Con una animación CSS, Chrome a veces deja dibujada la posición de salida.
    const llegada = gsap.from(entrada.current.querySelectorAll('.vt-llega'), {
      x: (i: number) => TITULAR[i][1] * window.innerWidth,
      y: (i: number) => TITULAR[i][2] * window.innerHeight,
      rotation: (i: number) => TITULAR[i][3],
      duration: 1.1,
      ease: 'expo.out',
      stagger: 0.07,
      force3D: false,
      paused: true,
    });
    const cancelar = alQuedarVisible(() => llegada.play());
    return () => {
      cancelar();
      llegada.revert();
    };
  }, [fija]);

  const volar = () => {
    const pista = seccion.current;
    if (!pista || !escena.current || !lectura.current) return;
    if (!fija) {
      const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollToY(lectura.current.getBoundingClientRect().top + window.scrollY - HEADER_HEIGHT, quieto ? 'auto' : 'smooth');
      return;
    }
    const y = pista.getBoundingClientRect().top + window.scrollY + (pista.offsetHeight - escena.current.offsetHeight) * LLEGADA;
    const lenis = getSmoothScroller();
    // Cualquier gesto de scroll de la persona interrumpe el vuelo.
    if (lenis) lenis.scrollTo(y, { duration: SEGUNDOS_DE_VUELO, easing: suave });
    else scrollToY(y);
  };

  useEffect(() => {
    const pista = seccion.current;
    const marco = escena.current;
    const cv = lienzo.current;
    const panel = entrada.current;
    if (!pista || !marco || !cv || !panel) return;
    const c = cv.getContext('2d');

    const lista = new Promise<void>((resolver) => {
      calculadoraLista.current = resolver;
      window.setTimeout(resolver, ESPERA_MAXIMA);
    });

    const abrir = (code: string) => {
      const clip = clipDe(code);
      const control = new AbortController();
      const cuadros = clip
        ? cargarClip(clip, window.innerWidth <= 800 ? 'm' : 'd', control.signal, fija ? lista : new Promise(() => {}))
        : null;
      const vista: Vista & { lista: boolean; cerrar: () => void } = {
        code, clip, cuadros, lista: !cuadros, cerrar: () => control.abort(),
      };
      void cuadros?.primero.then(() => {
        vista.lista = true;
        sucio = true;
      });
      return vista;
    };

    let sucio = true;
    let actual = abrir(vueloRef.current.to.code);
    let siguiente: typeof actual | null = null;
    cv.dataset.vista = actual.code;

    // Las otras ventanas: un cuadro de cada ciudad, solo donde caben.
    const ciudades = new Map<string, HTMLImageElement>();
    let cerrado = false;
    const cargarVecinas = () => {
      if (cerrado || !fija || window.innerWidth <= 800 || ciudades.size) return;
      CON_FUENTE.forEach((code) => {
        const clip = clipDe(code);
        if (!clip) return;
        const img = new Image();
        img.onload = () => {
          ciudades.set(code, img);
          sucio = true;
        };
        img.src = urlCuadro(clip, 'd', 0);
      });
    };
    void lista.then(cargarVecinas);
    const vecinasDe = (code: string) =>
      CON_FUENTE.filter((otra) => otra !== code).slice(0, 3).map((otra) => ciudades.get(otra));

    let ancho = 0;
    let alto = 0;
    let ventana: Marco = { x: 0, y: 0, w: 0, h: 0 };
    let p = 0;
    let fase = 0;
    let persiana = 0;
    let antes = 0;
    let frame = 0;
    let oscuro = false;
    let medida = '';

    const medir = () => {
      const densidad = Math.min(window.devicePixelRatio || 1, 2);
      ancho = marco.clientWidth;
      alto = marco.clientHeight;
      cv.width = ancho * densidad;
      cv.height = alto * densidad;
      c?.setTransform(densidad, 0, 0, densidad, 0, 0);
      if (ancho <= 800) {
        const y = HEADER_HEIGHT + 16;
        ventana = { x: 28, y, w: ancho - 56, h: Math.max(120, panel.offsetTop - y + 40) };
      } else {
        // Sin scroll fijado la escena sigue hacia abajo: la ventanilla acompaña solo al formulario.
        const disponible = (fija ? alto : panel.offsetHeight) - HEADER_HEIGHT;
        const margen = Math.max(ancho * 0.09, 60);
        const libre = ancho - margen - (panel.offsetLeft + panel.offsetWidth) - 60;
        const h = Math.min(disponible * 0.82, 720, libre / 0.68);
        const w = h * 0.68;
        ventana = { x: ancho - w - margen, y: HEADER_HEIGHT + (disponible - h) / 2, w, h };
      }
      // La bienvenida termina justo sobre esta ventana.
      cv.dataset.marco = JSON.stringify(ventana);
      medida = '';
      sucio = true;
    };

    const colocarTextos = () => {
      const f = vueloRef.current;
      const sale = tramo(p, 0.04, 0.17);
      panel.style.opacity = String(1 - sale);
      panel.style.transform = sale ? `translateY(${-60 * sale}px)` : '';
      panel.inert = sale > 0.9;
      if (pausa.current) {
        pausa.current.style.opacity = String(1 - sale);
        pausa.current.inert = sale > 0.9;
      }
      if (ciudad.current) {
        const clave = `${f.cityTo}|${ancho}x${alto}`;
        if (clave !== medida) {
          medida = clave;
          ciudad.current.style.fontSize = `${tamanoCiudad(f.cityTo, ancho, alto)}px`;
        }
        moverCiudad(ciudad.current, f.to.code, p, ancho, alto);
      }
      if (lectura.current) lectura.current.style.opacity = String(tramo(p, 0.54, 0.6));
      if (cifra.current) cifra.current.textContent = entero(f.kg * suave(tramo(p, 0.56, 0.7)));
      if (arco.current) arco.current.style.strokeDashoffset = String(1 - tramo(p, 0.56, 0.71));
      if (bloque.current && lectura.current) {
        const b = bloque.current;
        const foco = suave(tramo(p, 0.71, 0.82));
        lectura.current.style.setProperty('--foco', String(foco));
        lectura.current.style.setProperty('--dato', String(tramo(p, 0.82, 0.87)));
        if (foco) {
          const crece = Math.min((ancho * 0.88) / b.offsetWidth, (alto * 0.5) / b.offsetHeight, 2);
          const x = (ancho - b.offsetWidth * crece) / 2 - b.offsetLeft;
          const y = alto * 0.47 - (b.offsetHeight * crece) / 2 - b.offsetTop;
          b.style.transform = `translate(${x * foco}px, ${y * foco}px) scale(${mezcla(1, crece, foco)})`;
        } else b.style.transform = '';
      }
      if (niebla.current) niebla.current.style.opacity = String(suave(tramo(p, 0.92, 0.995)));
      const debeSerOscuro = p > 0.3 && p < 0.955;
      if (debeSerOscuro !== oscuro) {
        oscuro = debeSerOscuro;
        setHeaderTheme(oscuro ? 'dark' : 'light');
      }
    };

    let ultimoVuelo = vueloRef.current;
    const ciclo = (t: number) => {
      const dt = Math.min(250, t - (antes || t));
      antes = t;

      if (fija) {
        const meta = limitar(-pista.getBoundingClientRect().top / Math.max(1, pista.offsetHeight - alto));
        const previo = p;
        p = perseguir(p, p + (meta - p) * (1 - Math.exp(-dt / 110)), dt, MS_VIAJE);
        if (Math.abs(meta - p) < 0.0002) p = meta;
        if (p !== previo) sucio = true;
        if (!pausadoRef.current && p < 0.04) {
          const total = actual.cuadros?.total ?? 60;
          fase = (fase + dt * RITMO * total) % (2 * total);
          sucio = true;
        }
      }

      // Cambio de destino: la persiana baja, se cambia la vista y vuelve a subir.
      const pedido = vueloRef.current.to.code;
      if (pedido !== actual.code) {
        if (siguiente?.code !== pedido) {
          siguiente?.cerrar();
          siguiente = abrir(pedido);
        }
        persiana = fija ? Math.min(1, persiana + dt / 380) : 1;
        if (persiana === 1 && siguiente.lista) {
          actual.cerrar();
          actual = siguiente;
          siguiente = null;
          fase = 0;
          cv.dataset.vista = actual.code;
        }
        sucio = true;
      } else if (persiana > 0) {
        persiana = fija ? Math.max(0, persiana - dt / 520) : 0;
        sucio = true;
      }

      if (vueloRef.current !== ultimoVuelo) {
        ultimoVuelo = vueloRef.current;
        sucio = true;
      }
      if (sucio) {
        sucio = false;
        if (fija) colocarTextos();
        if (c) {
          pintarVentanilla(c, {
            ancho, alto, ventana, p, fase, persiana,
            vista: actual, sombraTitular: ancho <= 800, vecinas: vecinasDe(actual.code),
          });
        }
      }
      frame = requestAnimationFrame(ciclo);
    };

    const parar = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      antes = 0;
    };
    const seguir = () => {
      if (!frame) frame = requestAnimationFrame(ciclo);
    };

    medir();
    seguir();
    const tamanos = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
    tamanos?.observe(marco);
    tamanos?.observe(panel);
    // Fuera de pantalla no se dibuja nada.
    const visible =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
              // Al volver desde abajo el viaje ya está completo.
              if (pista.getBoundingClientRect().bottom <= window.innerHeight) p = 1;
              return seguir();
            }
            parar();
            if (oscuro) {
              oscuro = false;
              setHeaderTheme('light');
            }
            sucio = true;
          });
    visible?.observe(pista);

    return () => {
      cerrado = true;
      parar();
      tamanos?.disconnect();
      visible?.disconnect();
      actual.cerrar();
      siguiente?.cerrar();
      if (oscuro) setHeaderTheme('light');
      // Al pasar al modo sin scroll fijado, los textos vuelven a su estado final.
      [panel, pausa.current, lectura.current, bloque.current, ciudad.current, niebla.current].forEach((el) => el?.removeAttribute('style'));
      arco.current?.style.removeProperty('stroke-dashoffset');
      panel.inert = false;
    };
  }, [fija]);

  return (
    <section ref={seccion} id="inicio" className="vt" aria-labelledby="vt-titulo" data-escena={fija || undefined}>
      <div ref={escena} className="vt-escena">
        <canvas ref={lienzo} className="vt-lienzo" aria-hidden="true" />

        <div ref={entrada} id="calculadora" className="vt-entrada">
          <h1 id="vt-titulo" className="vt-titulo">
            {TITULAR.map(([palabra], i) => (
              <span key={palabra}>
                {i > 0 && ' '}
                {/* Corte fijo: si dependiera del ancho, el titular saltaría al cargar la letra. */}
                {palabra === 'próximo' && <br />}
                <span className="vt-llega">
                  {palabra === 'pesa' ? (
                    // El grosor de la palabra sigue los kg del vuelo.
                    <span className="vt-pesa" style={{ fontWeight: pesoDeKg(vuelo.kg) }}>pesa</span>
                  ) : palabra}
                </span>
              </span>
            ))}
          </h1>
          <QuickFlightCalculator variant="compact" onEstimate={alCalcular} onError={alFallar} onFly={volar} />
        </div>

        {fija && (
          <button ref={pausa} type="button" className="vt-pausa" onClick={() => setPausado((x) => !x)}>
            {pausado ? 'Reproducir video' : 'Pausar video'}
          </button>
        )}

        {fija && <Ciudad key={vuelo.cityTo} ref={ciudad} nombre={vuelo.cityTo} />}

        {/* Con scroll fijado repite lo que la calculadora ya anunció. */}
        <div ref={lectura} className="vt-lectura" aria-hidden={fija || undefined}>
          <svg className="vt-ruta-linea" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
            <path ref={arco} d="M0 280 Q500 -120 1000 200" pathLength={1} />
          </svg>
          <div ref={bloque} className="vt-cifra">
            <p className="vt-ruta">
              {vuelo.cityFrom} a {vuelo.cityTo}, {vuelo.roundTrip ? 'ida y vuelta' : 'solo ida'}
              {vuelo.example && ' (ejemplo)'}
            </p>
            <p className="vt-kg" style={{ '--digitos': entero(vuelo.kg).length } as React.CSSProperties}>
              {/* La clave recrea el texto al salir del modo fijado: el conteo lo escribe el ciclo, no React. */}
              <span key={String(fija)} ref={cifra}>{entero(vuelo.kg)}</span>
              {' '}
              <small>kg CO₂e</small>
            </p>
            {vuelo.carKm !== null && (
              <p className="vt-auto">Lo mismo que recorrer {entero(vuelo.carKm)} km en auto.</p>
            )}
          </div>
        </div>
        {fija && <div ref={niebla} className="vt-niebla" aria-hidden="true" />}
      </div>
    </section>
  );
};

export default Ventanilla;
