import { useRef } from 'react';
import { flightKey, useFlight } from '../howItWorks/flight';
import { useDarkHeaderOver } from '../../hooks/useHeaderTheme';
import { cuantosDibujar, dibujarArboleda } from './arbol';
import { frena, tramo } from './escenas';
import { FIJA } from './fija';
import { useAnclaDeEscena, useAvance } from './useAvance';
import { useMedia } from './useMedia';
import './Arboleda.css';

/** Los árboles que absorben la huella del vuelo en un año, dibujados uno por uno. */
const Arboleda = () => {
  const vuelo = useFlight();
  // Sin equivalencia no se inventa una cifra. El ancla queda para los enlaces del menú.
  if (vuelo.trees === null || vuelo.trees < 1) return <div id="entorno-verde" />;
  return <Escena arboles={vuelo.trees} clave={flightKey(vuelo)} />;
};

const Escena = ({ arboles, clave }: { arboles: number; clave: string }) => {
  const fija = useMedia(FIJA);
  const chica = useMedia('(max-width: 799.98px)');
  const seccion = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const primera = useRef<HTMLSpanElement>(null);
  const segunda = useRef<HTMLSpanElement>(null);
  useDarkHeaderOver(seccion);

  const dibujados = cuantosDibujar(arboles, chica ? 390 : 1440);

  useAnclaDeEscena(seccion, fija, 'entorno-verde');
  useAvance(seccion, fija, `${clave}|${dibujados}`, (q) => {
    const llega = (a: number, b: number) => 100 * (1 - frena(tramo(q, a, b)));
    if (primera.current) primera.current.style.transform = `translateX(${-llega(0, 0.22)}vw)`;
    if (segunda.current) segunda.current.style.transform = `translateX(${llega(0.08, 0.32)}vw)`;
    const cv = lienzo.current;
    const c = cv?.getContext('2d');
    if (!cv || !c) return;
    const densidad = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(cv.clientWidth * densidad);
    const h = Math.round(cv.clientHeight * densidad);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    c.setTransform(densidad, 0, 0, densidad, 0, 0);
    dibujarArboleda(c, dibujados, cv.clientWidth, cv.clientHeight, q);
  });

  return (
    <section ref={seccion} id="entorno-verde" className="arb" data-escena={fija || undefined}>
      <div className="arb-fija">
        <h2 className="arb-frase">
          <span ref={primera}>{arboles === 1 ? 'En un año, eso lo absorbe' : 'En un año, eso lo absorben unos'}</span>{' '}
          <span ref={segunda} className="arb-cifra">
            <span className="arb-n">{arboles.toLocaleString('es-CL')}</span>{' '}
            {arboles === 1 ? 'árbol urbano' : 'árboles urbanos'}
          </span>
        </h2>
        <p className="arb-fuente">
          Equivalencia de la EPA de Estados Unidos.
          {dibujados < arboles && ` En este dibujo entran ${dibujados}.`}
        </p>
        <canvas ref={lienzo} className="arb-lienzo" aria-hidden="true" />
      </div>
    </section>
  );
};

export default Arboleda;
