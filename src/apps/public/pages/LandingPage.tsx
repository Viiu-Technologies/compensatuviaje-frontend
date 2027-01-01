import React, { lazy } from 'react';
import Header from '../components/Header';
import Bienvenida from '../components/viaje/Bienvenida';
import Ventanilla from '../components/viaje/Ventanilla';
import Boleto from '../components/viaje/Boleto';
import Arboleda from '../components/viaje/Arboleda';
import DeferredSection from '../components/DeferredSection';
import CintaDestinos from '../components/landing/CintaDestinos';
import SectionRail from '../components/landing/SectionRail';
import { useForceLightTheme } from '../../../shared/utils/useForceLightTheme';
import { useSeo } from '../../../shared/utils/useSeo';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';
import { useSmoothScroll } from '../hooks/useSmoothScroll';
import { useScrollTriggerAutoRefresh } from '../hooks/useGsapReveal';
import { usePointerEffects } from '../hooks/usePointerEffects';

// Below-fold sections: lazy loaded for optimal Core Web Vitals (FCP / LCP)
const ProjectsBento = lazy(() => import('../components/ProjectsBento'));
const CertificateSearch = lazy(() => import('../components/CertificateSearch'));
const EnterpriseSuite = lazy(() => import('../components/EnterpriseSuite'));
const AppDownload = lazy(() => import('../components/AppDownload'));
const FAQ = lazy(() => import('../components/FAQ'));
const Footer = lazy(() => import('../components/Footer'));

const LandingPage: React.FC = () => {
  useSeo(PUBLIC_SEO['/']);

  // Force light theme for brand consistency on public landing
  useForceLightTheme();

  // Lenis solo en la landing: el resto del sitio mantiene el scroll nativo.
  useSmoothScroll();
  // Las secciones diferidas y las imágenes cambian el alto de la página: los
  // disparos de las entradas se recalculan para no llegar tarde.
  useScrollTriggerAutoRefresh();
  // Botones magnéticos y foco de luz en tarjetas (solo con mouse).
  usePointerEffects();

  return (
    <>
      {/* Primer elemento tabulable: permite saltar la navegación y llegar
          directo al contenido. Solo es visible al recibir foco. */}
      <a href="#contenido-principal" className="skip-to-content">
        Saltar al contenido
      </a>
      <Bienvenida />
      <Header transparentAtTop />
      <main id="contenido-principal">
        {/* Las tres primeras escenas cuentan el mismo vuelo, el de la
            calculadora: el viaje, la cuenta y lo que cuesta absorberlo. */}
        <Ventanilla />
        <Boleto id="como-funciona" animado="scroll" />
        <Arboleda />
        <CintaDestinos />
        {/* Lo demás se monta al acercarse (DeferredSection). Altos reservados
            medidos en móvil (390), tablet (768) y escritorio (1440). */}
        <DeferredSection id="proyectos" heights={[2240, 2120, 1840]}>
          <ProjectsBento />
        </DeferredSection>
        <DeferredSection id="verificar" heights={[680, 1090, 625]}>
          <CertificateSearch />
        </DeferredSection>
        <DeferredSection id="empresas" heights={[2605, 2465, 2638]}>
          <EnterpriseSuite />
        </DeferredSection>
        <DeferredSection id="app" heights={[520, 440, 400]}>
          <AppDownload />
        </DeferredSection>
        <DeferredSection id="faq" heights={[1304, 1200, 1356]}>
          <FAQ />
        </DeferredSection>
      </main>
      <SectionRail />
      <DeferredSection heights={[2039, 1615, 1385]}>
        <Footer curtain />
      </DeferredSection>
    </>
  );
};

export default LandingPage;
