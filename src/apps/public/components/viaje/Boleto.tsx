import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { boletoDe, compensationUrl, flightKey, fmt, useFlight } from '../howItWorks/flight';
import { frena, mezcla, pesoDeKg, suave, tramo } from './escenas';
import { FIJA } from './fija';
import { useAnclaDeEscena, useAvance } from './useAvance';
import { useMedia } from './useMedia';
import './Boleto.css';

interface Props {
  /** `scroll`: escena fijada del inicio, las piezas llegan de los cuatro lados.
   *  `cifra`: solo se anima el total al cambiar el vuelo. */
  animado?: 'scroll' | 'cifra' | false;
  id?: string;
}

/** De dónde llega cada pieza: [ancho de pantalla, alto de pantalla, giro]. */
const ORIGEN = [[-1.1, 0.1, -24], [0, -1.2, 14], [1.1, -0.1, 22], [1.1, 0.2, -16], [0, 1.2, -10]];
const MS_CIFRA = 700;

/**
 * La cuenta de la huella como un boleto de avión: distancia × factor ×
 * pasajeros = total. Cada pieza es un término, en el orden en que se multiplica.
 */
const Boleto = ({ animado = false, id }: Props) => {
  const vuelo = useFlight();
  const quieto = !useMedia('(prefers-reduced-motion: no-preference)');
  const fija = useMedia(FIJA) && animado === 'scroll';
  const seccion = useRef<HTMLElement>(null);
  const cifra = useRef<HTMLSpanElement>(null);
  const kgMostrado = useRef(vuelo.kg);
  const b = boletoDe(vuelo);

  const ponerCifra = (kg: number) => {
    kgMostrado.current = kg;
    if (cifra.current) cifra.current.textContent = fmt.kgNumber(kg);
  };

  useAnclaDeEscena(seccion, fija, id);
  useAvance(seccion, fija, flightKey(vuelo), (q) => {
    const el = seccion.current;
    if (!el || animado !== 'scroll') return;
    const piezas = el.querySelectorAll<HTMLElement>('.bol-pieza');
    piezas.forEach((pieza, i) => {
      const esTotal = i === piezas.length - 1;
      const [x, y, giro] = ORIGEN[esTotal ? 4 : i];
      const falta = 1 - frena(tramo(q, 0.06 + i * 0.1, 0.32 + i * 0.1));
      pieza.style.transform = falta
        ? `translate(${x * falta * window.innerWidth}px, ${y * falta * window.innerHeight}px) rotate(${giro * falta}deg)`
        : '';
    });
    el.querySelectorAll<HTMLElement>('.bol-titulo span').forEach((linea, i) => {
      linea.style.transform = `translateX(${(i ? 60 : -60) * (1 - frena(tramo(q, 0, 0.2)))}vw)`;
    });
    const cuenta = suave(tramo(q, 0.58, 0.8));
    ponerCifra(vuelo.kg * cuenta);
    if (cifra.current) cifra.current.style.fontWeight = String(Math.round(mezcla(200, pesoDeKg(vuelo.kg), cuenta)));
  });

  useEffect(() => {
    if (animado === 'scroll') return;
    const desde = kgMostrado.current;
    if (animado !== 'cifra' || quieto || desde === vuelo.kg) {
      ponerCifra(vuelo.kg);
      return;
    }
    let frame = 0;
    const inicio = performance.now();
    const paso = (t: number) => {
      const avance = Math.min(1, Math.max(0, (t - inicio) / MS_CIFRA));
      ponerCifra(mezcla(desde, vuelo.kg, frena(avance)));
      if (avance < 1) frame = requestAnimationFrame(paso);
    };
    frame = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(frame);
  }, [animado, quieto, vuelo.kg]);

  return (
    <section ref={seccion} id={id} className={`bol${animado === 'scroll' ? ' bol--escena' : ''}`} aria-label="Cuenta de tu huella" data-escena={fija || undefined}>
      <div className="bol-fija">
        {animado === 'scroll' && (
          <h2 className="bol-titulo">
            <span>De la ruta</span> <span>a los kilos</span>
          </h2>
        )}
        <div className="bol-talon">
          <dl className="bol-piezas" data-piezas={b.pasajeros ? 4 : 3}>
            <div className="bol-pieza">
              <dt>{vuelo.example ? 'Vuelo de ejemplo' : 'Tu ruta'}</dt>
              <dd>{b.ruta}</dd>
            </div>
            <div className="bol-pieza">
              <dt>{vuelo.roundTrip ? 'Distancia, ida y vuelta' : 'Distancia'}</dt>
              <dd>{b.km}</dd>
            </div>
            <div className="bol-pieza">
              <dt>kg CO₂e por km, {vuelo.methodology}</dt>
              <dd>{b.factor}</dd>
            </div>
            {b.pasajeros && (
              <div className="bol-pieza">
                <dt>Pasajeros</dt>
                <dd>{b.pasajeros}</dd>
              </div>
            )}
            <div className="bol-pieza bol-total">
              <dt>Huella del vuelo</dt>
              <dd>
                {/* La cifra visible se anima; los lectores de pantalla reciben la final. */}
                <span ref={cifra} aria-hidden="true" style={{ fontWeight: pesoDeKg(vuelo.kg) }} />
                <span className="bol-oculto">{b.total}</span>
                {' '}
                <small>kg CO₂e</small>
              </dd>
            </div>
          </dl>
          <div className="bol-accion">
            {vuelo.example ? (
              <p>Calcula tu vuelo y esta cuenta se hace con tus datos.</p>
            ) : (
              <>
                {vuelo.priceCLP !== null && <p>Compensarla cuesta desde {fmt.clp(vuelo.priceCLP)}.</p>}
                <Link className="bol-boton" to={compensationUrl(vuelo)}>Compensar huella</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Boleto;
