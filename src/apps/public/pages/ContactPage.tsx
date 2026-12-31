import React, { useEffect } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ContactSection from '../components/ContactSection';
import './ContactPage.css';
import { useSeo } from '../../../shared/utils/useSeo';
import { PUBLIC_SEO } from '../../../shared/config/publicSeo';

const ContactPage: React.FC = () => {
  useSeo(PUBLIC_SEO['/contacto']);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="cp-page">
      <Header />
      <main className="cp-main">
        <ContactSection titleAs="h1" showHelpLinks />
      </main>
      <Footer />
    </div>
  );
};

export default ContactPage;
