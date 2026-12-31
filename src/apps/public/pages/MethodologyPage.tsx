import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import ClipVivo from '../components/ClipVivo';
import { useDarkHeaderOver } from '../hooks/useHeaderTheme';
import Footer from '../components/Footer';
import {
  DEFAULT_METHODOLOGY,
  getMethodology,
  getMethodologyPdfUrl,
  type MethodologyData,
} from '../services/publicApi';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';
import { useSeo } from '../../../shared/utils/useSeo';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';
import { boletoDe, useFlight } from '../components/howItWorks/flight';
import { gsap, sectionTimeline, useGsapReveal } from '../hooks/useGsapReveal';
import { enterFrom } from '../hooks/motion';
import { tituloVivo } from '../hooks/vida';
import '../components/landing/boton.css';
import './MethodologyPage.css';

// Anillos de distancia con los asientos de cabina: por qué cambia el factor.
const FactorRings = lazy(() => import('../components/factorRings/FactorRings'));

const factor = (valor: number) =>
  valor.toLocaleString('es-CL', { minimumFractionDigits: 5, maximumFractionDigits: 5 });

/** El backend escribe "3699 km" sin separador de miles. */
const conMiles = (texto: string) => texto.replace(/\b(\d)(\d{3})\b/g, '$1.$2');

/** Los factores llegan del backend, así la página coincide con lo que cobra la calculadora. */
const MethodologyPage: React.FC = () => {
  const [data, setData] = useState<MethodologyData>(DEFAULT_METHODOLOGY);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const vuelo = useFlight();
  const { ruta, km, factor: factorVuelo, pasajeros, total } = boletoDe(vuelo);

  useSeo(PUBLIC_SEO['/metodologia']);
  useForceLightTheme();

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    getMethodology(controller.signal).then((res) => {
      if (res.data) setData(res.data);
    });
    return () => controller.abort();
  }, []);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const response = await fetch(getMethodologyPdfUrl());
      if (!response.ok) throw new Error('PDF no disponible');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'metodologia-calculo-compensatuviaje.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      // Sin servicio de PDF, se imprime esta misma página.
      window.print();
    } finally {
      setDownloadingPdf(false);
    }
  };

  const heroRef = useGsapReveal<HTMLElement>((root) => {
    sectionTimeline(root, { scrollTrigger: undefined, delay: 0.1 })
      .add(tituloVivo(root, '.mtp-title'), 0)
      .add(enterFrom('.mtp-lead', 'left', { x: -60 }), 0.3)
      .add(enterFrom('.mtp-actions', 'left', { x: -60 }), 0.4)
      .from('.mtp-termino', { x: (i: number) => (i % 2 ? 90 : -90), opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.12 }, 0.5);
  }, []);

  useDarkHeaderOver(heroRef);

  const tramosRef = useGsapReveal<HTMLElement>((root) => {
    gsap.fromTo('.mtp-tramo__barra', { scaleX: 0 }, {
      scaleX: 1, ease: 'none', stagger: 0.5,
      scrollTrigger: { trigger: root.querySelector('.mtp-tramos'), start: 'top 90%', end: 'top 45%', scrub: 0.4 },
    });
  }, []);

  return (
    <div className="mtp-page">
      <Header transparentAtTop />

      <main className="mtp-main">
        <section ref={heroRef} className="mtp-hero">
          <ClipVivo nombre="metodologia" className="clip--fondo mtp-hero__clip" portada />
          <div className="mtp-container">
            <h1 className="mtp-title">Así calculamos la huella de tu vuelo.</h1>
            <p className="mtp-lead">
              Usamos los factores oficiales {data.methodology} del Reino Unido ({data.source.organization}).
              Esta página y su ficha en PDF leen los mismos números que la calculadora.
            </p>
            <div className="mtp-actions">
              <Link to="/calculadora" className="ctv-boton ctv-boton--claro">Calcular un vuelo</Link>
              <button type="button" onClick={handleDownloadPdf} disabled={downloadingPdf} className="ctv-boton ctv-boton--linea-clara">
                {downloadingPdf ? 'Generando PDF…' : 'Descargar la ficha en PDF'}
              </button>
            </div>

            <div className="mtp-cuenta">
              <p className="mtp-cuenta__titulo">
                {vuelo.example ? 'Un vuelo de ejemplo' : 'El último vuelo que calculaste'}: {ruta}
              </p>
              <dl className="mtp-cuenta__terminos">
                <div className="mtp-termino">
                  <dt>Distancia{vuelo.roundTrip ? ', ida y vuelta' : ''}</dt>
                  <dd>{km}</dd>
                </div>
                <div className="mtp-termino">
                  <dt>kg CO₂e por km y pasajero</dt>
                  <dd>{factorVuelo}</dd>
                </div>
                {pasajeros && (
                  <div className="mtp-termino">
                    <dt>Pasajeros</dt>
                    <dd>{pasajeros}</dd>
                  </div>
                )}
                <div className="mtp-termino mtp-termino--total">
                  <dt>Huella del viaje</dt>
                  <dd>= {total} kg CO₂e</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section ref={tramosRef} className="mtp-section">
          <div className="mtp-container mtp-dos">
            <h2 className="mtp-section-title">Primero, la distancia</h2>
            <div className="mtp-texto">
              <p>
                {data.distance.method}, con un radio terrestre de {data.distance.earthRadiusKm.toLocaleString('es-CL')} km.{' '}
                {data.formula.roundTripNote}
              </p>
              <p>{data.distance.routeUpliftNote}</p>
            </div>
          </div>
          <div className="mtp-container">
            <p className="mtp-tramos__intro">Según los kilómetros de cada tramo, el vuelo usa una de estas tres tablas:</p>
            <ol className="mtp-tramos">
              {data.hauls.map((haul) => (
                <li key={haul.code} className="mtp-tramo">
                  <div className="mtp-tramo__barra" aria-hidden="true" />
                  <h3>{haul.label}</h3>
                  <p>{conMiles(haul.rule)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mtp-section mtp-section--tinted">
          <div className="mtp-container">
            <div className="mtp-dos">
              <h2 className="mtp-section-title">Después, el factor de tu cabina</h2>
              <div className="mtp-texto">
                <p>{data.radiativeForcing.summary}</p>
              </div>
            </div>

            <table className="mtp-table">
              <caption>
                Factores {data.factorsVersion}, en kg CO₂e por pasajero y kilómetro. RF es el forzamiento radiativo.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Cabina</th>
                  <th scope="col" className="mtp-num">Con RF, el que usamos</th>
                  <th scope="col" className="mtp-num">Sin RF</th>
                </tr>
              </thead>
              {data.hauls.map((haul) => (
                <tbody key={haul.code}>
                  <tr>
                    <th scope="rowgroup" colSpan={3} className="mtp-table__tramo">
                      {haul.label} <span>{conMiles(haul.rule)}</span>
                    </th>
                  </tr>
                  {haul.cabins.map((cabin) => (
                    <tr key={cabin.code}>
                      <td>{cabin.label}</td>
                      <td className="mtp-num mtp-num--usado">{factor(cabin.withRf)}</td>
                      <td className="mtp-num">{factor(cabin.withoutRf)}</td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>

            <p className="mtp-fuente">
              Fuente:{' '}
              <a href={data.source.url} target="_blank" rel="noopener noreferrer" className="ctv-enlace">
                {data.source.documentTitle}
              </a>
              . Seguimos el {data.standard.replace(' — ', ', ')}.
            </p>

            <h3 className="mtp-simulador">Compruébalo volando</h3>
            <Suspense fallback={<p className="mtp-cargando">Cargando el simulador…</p>}>
              <FactorRings />
            </Suspense>
          </div>
        </section>

        <section className="mtp-section">
          <div className="mtp-container">
            <h2 className="mtp-section-title">Cuánto es una tonelada de CO₂e</h2>
            <div className="mtp-equivale">
              <div>
                <p className="mtp-equivale__cifra">{data.equivalencies.trees.treesPerTonYear} árboles</p>
                <p>
                  Los árboles urbanos que la absorben en un año, a {data.equivalencies.trees.kgPerTreeYear} kg de CO₂
                  por árbol en promedio durante sus primeros 10 años.
                </p>
                <a href={data.equivalencies.trees.url} target="_blank" rel="noopener noreferrer" className="ctv-enlace">
                  {data.equivalencies.trees.source}
                </a>
              </div>
              <div>
                <p className="mtp-equivale__cifra">{data.equivalencies.car.kmPerTon.toLocaleString('es-CL')} km</p>
                <p>
                  Lo que recorre un auto promedio hasta emitirla, a {factor(data.equivalencies.car.kgCo2ePerKm)} kg
                  de CO₂e por kilómetro.
                </p>
                <a href={data.equivalencies.car.url} target="_blank" rel="noopener noreferrer" className="ctv-enlace">
                  {data.equivalencies.car.source}
                </a>
              </div>
            </div>
            <p className="mtp-note">{data.note}</p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default MethodologyPage;
