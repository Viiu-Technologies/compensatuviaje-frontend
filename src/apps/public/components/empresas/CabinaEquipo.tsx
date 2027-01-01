import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { gsap } from '../../hooks/useGsapReveal';
import { CABIN_LABEL, type Cabin } from '../factorBench/model';
import type { Flight } from '../howItWorks/flight';
import { pesoDeKg } from '../viaje/escenas';
import { useMedia } from '../viaje/useMedia';
import { ASIENTOS, asientoEn, COLUMNAS, cuentaDe, destinosDe, equipoInicial, FILAS } from './equipo';
import './CabinaEquipo.css';

const nf = (valor: number, decimales = 0) =>
  valor.toLocaleString('es-CL', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

const NOMBRE: Record<Cabin, string> = { ...CABIN_LABEL, economy: 'Económica', premium_economy: 'Premium', business: 'Ejecutiva', first: 'Primera' };

type Dato = 'km' | 'factor' | 'personas';
const EXPLICA: Record<Dato, string> = {
  km: 'Distancia en línea recta entre los dos aeropuertos.',
  factor: 'Kilos de CO₂e por persona y kilómetro, según DEFRA 2025. Cambia con la distancia y la cabina.',
  personas: 'Cada asiento ocupado suma la misma huella. Elige cuántos viajan en la cabina de arriba.',
};

/** Panel de Empresas: se eligen asientos, destino y cabina, y la huella del equipo cambia al instante. */
const CabinaEquipo = ({ vuelo }: { vuelo: Flight }) => {
  const id = useId();
  const destinos = destinosDe(vuelo);
  const cabinas = [...new Set<Cabin>(['economy', 'business', vuelo.cabin])];
  const [destino, setDestino] = useState(destinos[0]);
  const [cabina, setCabina] = useState<Cabin>(vuelo.cabin);
  const [idaYVuelta, setIdaYVuelta] = useState(vuelo.roundTrip);
  const [equipo, setEquipo] = useState(() => equipoInicial(vuelo));
  const [previa, setPrevia] = useState<number | null>(null);
  const [dato, setDato] = useState<Dato>('factor');
  const conMovimiento = useMedia('(prefers-reduced-motion: no-preference)');
  const conMouse = useMedia('(hover: hover) and (pointer: fine)');

  const personas = previa ?? equipo;
  const { recorrido, factor, kg } = cuentaDe(destino.km, cabina, personas, idaYVuelta);

  const caja = useRef<HTMLDivElement>(null);
  const total = useRef<HTMLSpanElement>(null);
  const mostrado = useRef({ kg });
  const demo = useRef<gsap.core.Tween | undefined>(undefined);

  // El total corre hasta su valor y su letra engorda con los kilos.
  useEffect(() => {
    const el = total.current;
    if (!el) return;
    const pintar = () => {
      el.textContent = nf(mostrado.current.kg);
      el.style.fontWeight = String(pesoDeKg(mostrado.current.kg));
    };
    if (!conMovimiento) {
      mostrado.current.kg = kg;
      pintar();
      return;
    }
    const giro = gsap.to(mostrado.current, { kg, duration: 0.45, ease: 'power2.out', onUpdate: pintar, onComplete: pintar });
    pintar();
    return () => {
      giro.kill();
    };
  }, [kg, conMovimiento]);

  // Los asientos se llenan solos la primera vez que el avión llega a la pantalla.
  const avion = useRef<HTMLDivElement>(null);
  const inicial = useRef(equipo);
  useEffect(() => {
    const el = avion.current;
    if (!el || !conMovimiento || typeof IntersectionObserver === 'undefined') return;
    const cuenta = { n: 0 };
    let giro: gsap.core.Tween | undefined;
    const io = new IntersectionObserver(
      ([aviso]) => {
        if (!aviso.isIntersecting) return;
        io.disconnect();
        giro = gsap.to(cuenta, {
          n: inicial.current,
          duration: 1.4,
          ease: 'power1.inOut',
          onUpdate: () => setPrevia(Math.max(1, Math.round(cuenta.n))),
          onComplete: () => setPrevia(null),
        });
        demo.current = giro;
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      giro?.kill();
      setPrevia(null);
    };
  }, [conMovimiento]);

  // El panel se inclina hacia el puntero.
  const inclinar = (e: PointerEvent) => {
    const el = caja.current;
    if (!el || !conMovimiento || !conMouse) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(el, { rotationY: x * 7, rotationX: -y * 5, '--ce-x': x, '--ce-y': y, transformPerspective: 1100, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
  };
  const soltar = () => {
    if (caja.current && conMovimiento && conMouse) {
      gsap.to(caja.current, { rotationY: 0, rotationX: 0, '--ce-x': 0, '--ce-y': 0, duration: 0.9, ease: 'elastic.out(1, 0.6)', overwrite: 'auto' });
    }
  };

  const asiento = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return asientoEn(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
  };

  const terminos: Array<{ clave: Dato; texto: string; nombre: string }> = [
    { clave: 'km', texto: `${nf(recorrido)} km`, nombre: idaYVuelta ? 'Ida y vuelta' : 'Distancia' },
    { clave: 'factor', texto: nf(factor, 5), nombre: 'Factor por km' },
    { clave: 'personas', texto: nf(personas), nombre: personas === 1 ? 'Persona' : 'Personas' },
  ];

  return (
    <div ref={caja} className="ce" onPointerMove={inclinar} onPointerLeave={soltar}>
      <h3 className="ce-titulo">Así se calcula cada viaje de tu equipo</h3>
      <p className="ce-guia">
        {conMouse ? 'Pasa el mouse por los asientos y haz clic para fijar cuántos viajan.' : 'Toca un asiento para elegir cuántos viajan.'}
      </p>

      <div ref={avion} className="ce-avion">
        <div
          className="ce-asientos"
          aria-hidden="true"
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return;
            demo.current?.kill();
            setPrevia(asiento(e));
          }}
          onPointerLeave={() => setPrevia(null)}
          onClick={(e) => {
            demo.current?.kill();
            if (!conMouse) setPrevia(null);
            const r = e.currentTarget.getBoundingClientRect();
            setEquipo(asientoEn(e.clientX - r.left, e.clientY - r.top, r.width, r.height));
          }}
        >
          {Array.from({ length: ASIENTOS }, (_, i) => (
            <span
              key={i}
              className={`ce-asiento${i < personas ? ' ce-asiento--lleno' : ''}${i >= equipo && i < personas ? ' ce-asiento--previa' : ''}`}
              style={{ gridColumn: Math.floor(i / FILAS) + 1, gridRow: (i % FILAS) + (i % FILAS >= FILAS / 2 ? 2 : 1), transitionDelay: `${(i % COLUMNAS) * 8}ms` }}
            />
          ))}
        </div>
      </div>

      <p className="ce-total" aria-hidden="true">
        <span ref={total} className="ce-total__cifra">{nf(kg)}</span> kg CO₂e
      </p>

      <label className="ce-equipo" htmlFor={`${id}-equipo`}>
        <span>Personas que viajan</span>
        <input
          id={`${id}-equipo`}
          type="range"
          min={1}
          max={ASIENTOS}
          value={equipo}
          onChange={(e) => {
            demo.current?.kill();
            setPrevia(null);
            setEquipo(Number(e.target.value));
          }}
        />
      </label>

      <div className="ce-opciones">
        <fieldset>
          <legend>Destino</legend>
          {destinos.map((d) => (
            <label key={d.clave} className="ce-opcion">
              <input type="radio" name={`${id}-destino`} checked={destino.clave === d.clave} onChange={() => setDestino(d)} />
              <span>{d.nombre}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Cabina</legend>
          {cabinas.map((c) => (
            <label key={c} className="ce-opcion">
              <input type="radio" name={`${id}-cabina`} checked={cabina === c} onChange={() => setCabina(c)} />
              <span>{NOMBRE[c]}</span>
            </label>
          ))}
          <label className="ce-opcion">
            <input type="checkbox" checked={idaYVuelta} onChange={(e) => setIdaYVuelta(e.target.checked)} />
            <span>Ida y vuelta</span>
          </label>
        </fieldset>
      </div>

      <div className="ce-cuenta">
        <p className="ce-ruta">{vuelo.example && destino.clave === 'vuelo' ? 'Vuelo de ejemplo' : destino.clave === 'vuelo' ? 'Tu vuelo de la calculadora' : 'Otro destino'}, {destino.ruta}</p>
        <div className="ce-terminos">
          {terminos.map(({ clave, texto, nombre }) => (
            <button
              key={clave}
              type="button"
              className="ce-termino"
              aria-pressed={dato === clave}
              onPointerEnter={() => setDato(clave)}
              onFocus={() => setDato(clave)}
              onClick={() => setDato(clave)}
            >
              <span className="ce-termino__cifra">{texto}</span>
              <span className="ce-termino__nombre">{nombre}</span>
            </button>
          ))}
        </div>
        <p className="ce-explica">{EXPLICA[dato]}</p>
        <p className="sr-only" aria-live="polite">
          {`${nf(cuentaDe(destino.km, cabina, equipo, idaYVuelta).kg)} kg de CO₂e para ${equipo} ${equipo === 1 ? 'persona' : 'personas'}`}
        </p>
        <p className="ce-alcance">Se informa en Scope 3, Categoría 6: viajes de negocio.</p>
      </div>
    </div>
  );
};

export default CabinaEquipo;
