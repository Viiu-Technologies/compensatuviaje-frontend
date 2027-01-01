import React, { useEffect, useRef } from 'react';
import Header from '../components/Header';
import ClipVivo from '../components/ClipVivo';
import { useDarkHeaderOver } from '../hooks/useHeaderTheme';
import Footer from '../components/Footer';
import ContactSection from '../components/ContactSection';
import './ContactPage.css';
import { useSeo } from '../../../shared/utils/useSeo';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';

const ContactPage: React.FC = () => {
  useSeo(PUBLIC_SEO['/contacto']);
  const mainRef = useRef<HTMLElement>(null);
  useDarkHeaderOver(mainRef);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="cp-page">
      <Header transparentAtTop />
      <main ref={mainRef} className="cp-main">
        <ClipVivo nombre="contacto" className="clip--fondo cp-clip" portada />
        <ContactSection titleAs="h1" showHelpLinks />
      </main>
      <Footer />
    </div>
  );
};

export default ContactPage;
