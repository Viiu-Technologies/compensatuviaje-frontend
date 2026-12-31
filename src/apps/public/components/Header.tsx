// Se oculta al bajar y reaparece al subir o al acercar el mouse al borde superior.
// Sobre secciones oscuras pasa a texto claro.

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { HiChevronDown } from 'react-icons/hi';
import { useAuth } from '../../auth/context/AuthContext';
import { useAuth as useB2CAuth } from '../../b2c/context/AuthContext';
import { prefetchRoute, PrefetchKey } from '../../../shared/utils/routePrefetch';
import { scrollToSection } from './DeferredSection';
import { boletoDe, useFlight } from './howItWorks/flight';
import { useHeaderTheme } from '../hooks/useHeaderTheme';
import ClipVivo, { type Clip } from './ClipVivo';
import { fetchNews, type NewsArticle } from '../services/newsService';
import './landing/boton.css';
import './Header.css';

interface NavItem {
  label: string;
  href: string;
  description?: string;
  /** Video que muestra el panel al señalar esta entrada. */
  clip?: Clip;
  prefetchKey?: PrefetchKey;
}

interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'viajeros',
    label: 'Viajeros',
    items: [
      { label: 'Calculadora de vuelos', href: '/calculadora', clip: 'calculadora', description: 'El CO₂ de tu vuelo y cuánto cuesta compensarlo.', prefetchKey: 'calculator' },
      { label: 'Proyectos', href: '/#proyectos', clip: 'proyectos', description: 'A dónde va tu compensación.' },
      { label: 'Verificar un certificado', href: '/#verificar', clip: 'metodologia', description: 'Búscalo por su número.' },
      { label: 'La app', href: '/#app', clip: 'contacto', description: 'Gratis para Android y iPhone.' },
    ],
  },
  {
    id: 'organizaciones',
    label: 'Organizaciones',
    items: [
      { label: 'Empresas', href: '/#empresas', clip: 'empresas', description: 'La huella de los viajes de tu equipo.' },
      { label: 'Aliados', href: '/aliados', clip: 'aliados', description: 'Publica tu proyecto ambiental.', prefetchKey: 'partners' },
    ],
  },
  {
    id: 'recursos',
    label: 'Recursos',
    items: [
      { label: 'Metodología', href: '/metodologia', clip: 'metodologia', description: 'Los factores DEFRA 2025 y la cuenta completa.', prefetchKey: 'methodology' },
      { label: 'Blog', href: '/blog', clip: 'blog', description: 'Regulación, emisiones y logística.', prefetchKey: 'blog' },
      { label: 'Contacto', href: '/contacto', clip: 'contacto', description: 'Escríbenos y te respondemos por correo.', prefetchKey: 'contact' },
      { label: 'Métodos de pago', href: '/pagos', clip: 'calculadora', description: 'Webpay Plus, Visa y Mastercard.', prefetchKey: 'payments' },
    ],
  },
];

const MOBILE_MAIN: NavItem[] = [
  { label: 'Proyectos', href: '/#proyectos' },
  { label: 'Empresas', href: '/#empresas' },
  { label: 'Verificar un certificado', href: '/#verificar' },
  { label: 'Metodología', href: '/metodologia' },
  { label: 'Blog', href: '/blog' },
];
const MOBILE_MORE: NavItem[] = [
  { label: 'Aliados', href: '/aliados' },
  { label: 'Contacto', href: '/contacto' },
  { label: 'Soporte', href: '/soporte' },
  { label: 'Métodos de pago', href: '/pagos' },
];

const EASE = [0.22, 1, 0.36, 1] as const;

// Por debajo de HIDE_AFTER_PX el header siempre se muestra; SCROLL_DELTA_PX
// filtra el temblor del trackpad.
const HIDE_AFTER_PX = 120;
const SCROLL_DELTA_PX = 8;

// Con el header oculto, el mouse a menos de REVEAL_ZONE_PX del borde lo muestra;
// sigue visible hasta que baje de KEEP_ZONE_PX.
const REVEAL_ZONE_PX = 56;
const KEEP_ZONE_PX = 110;

const prefetchGroup = (groupId: string) => {
  NAV_GROUPS.find((g) => g.id === groupId)?.items.forEach((item) => {
    if (item.prefetchKey) prefetchRoute(item.prefetchKey);
  });
};

interface HeaderProps {
  /** Sin fondo mientras la página está arriba del todo (la landing). */
  transparentAtTop?: boolean;
}

const Header: React.FC<HeaderProps> = ({ transparentAtTop = false }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [peek, setPeek] = useState(false);
  const theme = useHeaderTheme();
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [pointedHref, setPointedHref] = useState<string | null>(null);
  const [news, setNews] = useState<NewsArticle | null>(null);
  const vuelo = useFlight();

  const headerRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const leaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Grupo abierto por hover: el primer click sobre su trigger lo confirma en
  // vez de cerrarlo (antes hover abría y el click inmediato lo cerraba).
  const hoverOpenedRef = useRef<string | null>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  // Dos sesiones: la de empresas, partners y admin (backend) y la de personas
  // (Google/Supabase). Antes solo se miraba la primera y una persona con sesión
  // veía "Entrar" en la portada.
  const { isAuthenticated: isB2BAuth, user, logout } = useAuth();
  const { user: b2cUser, logout: logoutB2C } = useB2CAuth();
  const isAuthenticated = isB2BAuth || b2cUser !== null;
  const userName = isB2BAuth ? user?.name : b2cUser?.nombre || b2cUser?.email;
  const navigate = useNavigate();
  const location = useLocation();

  const isExpanded = activeGroup !== null;
  const currentGroupData = NAV_GROUPS.find((g) => g.id === activeGroup);

  const dashboardPath =
    !isB2BAuth && b2cUser ? '/b2c/dashboard'
    : user?.userType === 'superadmin' ? '/admin'
      : user?.userType === 'b2c' ? '/b2c/dashboard'
        : user?.userType === 'partner' ? '/partner'
          : user?.userType === 'b2b' ? '/b2b/dashboard'
            : '/dashboard';

  // La última noticia se pide la primera vez que se abre "Recursos".
  useEffect(() => {
    if (activeGroup !== 'recursos' || news) return;
    let alive = true;
    fetchNews({ limit: 1 }).then(({ articles }) => alive && articles[0] && setNews(articles[0]));
    return () => {
      alive = false;
    };
  }, [activeGroup, news]);

  /* Estado "scrolled" y ocultar al bajar / mostrar al subir. */
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      setScrolled(y > 20);

      if (y <= HIDE_AFTER_PX) {
        setHidden(false);
        lastY = y;
        return;
      }
      // lastY solo avanza al superar el umbral, así un scroll lento también acumula.
      const delta = y - lastY;
      if (Math.abs(delta) < SCROLL_DELTA_PX) return;
      setHidden(delta > 0);
      lastY = y;
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* ── Mouse cerca del borde superior: mostrar el header aunque esté oculto ──
     Solo con mouse (en táctil no hay "acercarse"). */
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let frame = 0;
    let y = Infinity;
    const update = () => {
      frame = 0;
      setPeek((was) => y <= REVEAL_ZONE_PX || (was && y <= KEEP_ZONE_PX));
    };
    const onMove = (e: MouseEvent) => {
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  /* ── Scroll a anclas (#proyectos, #metodologia…) tras navegar ──
     Se difiere con setTimeout para correr después de los scrollTo(0, 0) que
     hacen algunas páginas al montar, y reintenta porque varias secciones del
     landing se cargan en diferido. */
  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tryScroll = () => {
      const el = document.getElementById(id);
      if (el) {
        // Monta las secciones diferidas del landing y reajusta al terminar de cargar.
        scrollToSection(id);
      } else if (++tries < 20) {
        timer = setTimeout(tryScroll, 100);
      }
    };
    timer = setTimeout(tryScroll, 0);
    return () => clearTimeout(timer);
  }, [location.pathname, location.hash, location.key]);

  // Cierra el panel ante un scroll real, no al abrirlo con la página ya bajada.
  useEffect(() => {
    if (activeGroup === null) return;
    const startY = window.scrollY;
    const onScrollWhileOpen = () => {
      if (Math.abs(window.scrollY - startY) > 40) {
        setActiveGroup(null);
      }
    };
    window.addEventListener('scroll', onScrollWhileOpen, { passive: true });
    return () => window.removeEventListener('scroll', onScrollWhileOpen);
  }, [activeGroup]);

  // Click outside & Escape key listeners para cierre fluido
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setActiveGroup(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // El foco que estaba en el panel vuelve al botón que lo abrió.
        if (panelRef.current?.contains(document.activeElement)) {
          headerRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
        }
        setActiveGroup(null);
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isMenuOpen]);

  /* ── El drawer se oculta por CSS a ≥1024px: cerrarlo también en estado,
     o el body se queda con overflow: hidden y la página no scrollea ── */
  useEffect(() => {
    if (!isMenuOpen) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setIsMenuOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [isMenuOpen]);

  /* ── Foco del menú móvil: entra al botón de cerrar al abrir, Tab queda
     dentro del panel y al cerrar vuelve a la hamburguesa ── */
  useEffect(() => {
    if (!isMenuOpen) return;
    const panel = drawerPanelRef.current;
    drawerCloseRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !panel) return;
      const focusables = panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      // Solo si el foco seguía en el menú (al navegar, el foco ya cambió).
      if (panel?.contains(document.activeElement)) hamburgerRef.current?.focus();
    };
  }, [isMenuOpen]);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    setActiveGroup(null);
  }, []);

  // Cerrar todo al cambiar de ruta (incluye atrás/adelante del navegador)
  useEffect(() => {
    closeMenu();
  }, [location.pathname, closeMenu]);

  const handleLogout = () => {
    if (isB2BAuth) logout();
    if (b2cUser) logoutB2C();
    navigate('/');
    closeMenu();
  };

  // Manejo de Apertura / Cambio / Cierre de categorías
  const focusPanel = () =>
    requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>('a')?.focus());

  const toggleGroup = (groupId: string) => {
    if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
    if (activeGroup === groupId) {
      if (hoverOpenedRef.current === groupId) {
        hoverOpenedRef.current = null;
        return;
      }
      setActiveGroup(null);
    } else {
      hoverOpenedRef.current = null;
      setActiveGroup(groupId);
      prefetchGroup(groupId);
    }
  };

  // Solo mouse: en táctil el pointerenter llega justo antes del click y
  // ambos eventos competirían por el mismo toque.
  const handlePointerEnterGroup = (e: React.PointerEvent, groupId: string) => {
    if (e.pointerType !== 'mouse') return;
    if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
    if (activeGroup !== groupId) hoverOpenedRef.current = groupId;
    setActiveGroup(groupId);
    prefetchGroup(groupId);
  };

  const handleMouseLeaveHeader = () => {
    if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
    leaveTimeoutRef.current = setTimeout(() => {
      setActiveGroup(null);
    }, 240);
  };

  const isHidden = hidden && !peek && !isExpanded && !isMenuOpen;
  const isTransparent = transparentAtTop && !scrolled && !isExpanded;
  const onLanding = location.pathname === '/';

  // En la landing la calculadora está en el hero: se baja hasta ella. En el
  // resto de páginas se va a /calculadora.
  const handleCalculatorCta = (e: React.MouseEvent) => {
    setActiveGroup(null);
    if (!onLanding) return;
    e.preventDefault();
    scrollToSection('calculadora');
  };

  const surfaceClass = [
    'hd',
    scrolled && 'hd--scrolled',
    isExpanded && 'hd--expanded',
    isHidden && 'hd--hidden',
    isTransparent && 'hd--transparent',
    theme === 'dark' && !isExpanded && 'hd--dark',
  ]
    .filter(Boolean)
    .join(' ');

  const isCurrent = (href: string) => (location.pathname === href ? 'page' as const : undefined);
  const marked = activeGroup ?? hovered;
  const groupIndex = NAV_GROUPS.findIndex((g) => g.id === activeGroup);
  const previousIndex = useRef(groupIndex);
  const direction = groupIndex >= previousIndex.current ? 1 : -1;
  useEffect(() => {
    previousIndex.current = groupIndex;
  }, [groupIndex]);
  const preview = currentGroupData?.items.find((item) => item.href === pointedHref) ?? currentGroupData?.items[0];
  const calculatorHref = onLanding ? '/#calculadora' : '/calculadora';
  const boleto = boletoDe(vuelo);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`hd-velo${isExpanded ? ' hd-velo--visible' : ''}`} aria-hidden="true" />
      <header
        ref={headerRef}
        className={surfaceClass}
        onMouseLeave={handleMouseLeaveHeader}
        onFocus={() => setHidden(false)}
      >
        <div className="hd-bar">
          <Link to="/" onClick={closeMenu} className="hd-logo" aria-label="Compensatuviaje, ir al inicio">
            <span className="hd-logo__mark" aria-hidden="true" />
          </Link>

          <nav className="hd-nav" aria-label="Navegación principal" onMouseLeave={() => setHovered(null)}>
            {NAV_GROUPS.map((entry) => {
              const id = entry.id;
              const mark = marked === id && (
                <motion.span layoutId="hd-marca" className="hd-nav__marca" transition={{ duration: 0.32, ease: EASE }} />
              );
              const open = activeGroup === id;
              const here = entry.items.some((item) => location.pathname === item.href);
              return (
                <button
                  key={id}
                  type="button"
                  className={`hd-nav__item${here ? ' hd-nav__item--aqui' : ''}`}
                  onPointerEnter={(e) => {
                    setHovered(id);
                    handlePointerEnterGroup(e, id);
                  }}
                  onClick={(e) => {
                    toggleGroup(id);
                    // detail 0: se activó con el teclado.
                    if (e.detail === 0 && !open) focusPanel();
                  }}
                  aria-expanded={open}
                  aria-controls={open ? 'hd-panel' : undefined}
                >
                  {mark}
                  <span>{entry.label}</span>
                  <HiChevronDown className="hd-nav__flecha" aria-hidden="true" />
                </button>
              );
            })}
          </nav>

          <div className="hd-acciones">
            {isAuthenticated ? (
              <>
                <Link to={dashboardPath} className="hd-cuenta hd-solo-escritorio">
                  <span className="hd-cuenta__inicial" aria-hidden="true">{(userName ?? '?').charAt(0).toUpperCase()}</span>
                  Mi panel
                </Link>
                <button type="button" onClick={handleLogout} className="hd-nav__item hd-solo-escritorio">Salir</button>
              </>
            ) : (
              <Link
                to="/login"
                className="hd-nav__item hd-solo-escritorio"
                onMouseEnter={() => prefetchRoute('login')}
                onClick={() => setActiveGroup(null)}
              >
                Entrar
              </Link>
            )}
            <Link
              to={calculatorHref}
              className="hd-cta"
              onMouseEnter={() => !onLanding && prefetchRoute('calculator')}
              onClick={handleCalculatorCta}
            >
              Calcula tu huella
            </Link>
            <button
              ref={hamburgerRef}
              type="button"
              className="hd-menu"
              onClick={() => setIsMenuOpen(true)}
              aria-expanded={isMenuOpen}
              aria-haspopup="dialog"
            >
              Menú
            </button>
          </div>
        </div>

        <AnimatePresence>
          {currentGroupData && (
            <motion.div
              key="panel"
              id="hd-panel"
              ref={panelRef}
              className="hd-panel"
              initial={{ height: 0 }}
              animate={{ height: 'auto' }}
              exit={{ height: 0 }}
              transition={{ duration: 0.38, ease: EASE }}
            >
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.div
                  key={currentGroupData.id}
                  role="region"
                  aria-label={currentGroupData.label}
                  className="hd-panel__grid"
                  initial={{ opacity: 0, x: direction * 90 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -90 }}
                  transition={{ duration: 0.32, ease: EASE }}
                >
                  <ul className="hd-panel__lista">
                    {currentGroupData.items.map((item) => (
                      <li key={item.href}>
                        <Link
                          to={item.href}
                          className="hd-panel__link"
                          aria-current={isCurrent(item.href)}
                          onClick={closeMenu}
                          onFocus={() => setPointedHref(item.href)}
                          onMouseEnter={() => {
                            setPointedHref(item.href);
                            if (item.prefetchKey) prefetchRoute(item.prefetchKey);
                          }}
                        >
                          <strong>{item.label}</strong>
                          <span>{item.description}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>

                  {preview?.clip && (
                    <div className="hd-vista">
                      <AnimatePresence initial={false}>
                        <motion.div
                          key={preview.href}
                          className="hd-vista__capa"
                          initial={{ clipPath: 'inset(0 0 0 100%)' }}
                          animate={{ clipPath: 'inset(0 0 0 0%)' }}
                          exit={{ opacity: 0.99 }}
                          transition={{ duration: 0.5, ease: EASE }}
                        >
                          <ClipVivo nombre={preview.clip} unaVez />
                          {preview.href === '/calculadora' && (
                            <p className="hd-vista__texto">
                              {vuelo.example ? 'Un ejemplo' : 'Tu último cálculo'}: {vuelo.cityFrom} a {vuelo.cityTo}
                              <strong>{boleto.total} kg CO₂e</strong>
                            </p>
                          )}
                          {preview.href === '/blog' && news && (
                            <p className="hd-vista__texto">
                              La última noticia
                              <strong>{news.title}</strong>
                            </p>
                          )}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <div
        ref={drawerPanelRef}
        className={`hd-hoja${isMenuOpen ? ' hd-hoja--abierta' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menú"
        aria-hidden={!isMenuOpen}
      >
        <div className="hd-hoja__top">
          <Link to="/" onClick={closeMenu} className="hd-logo" aria-label="Compensatuviaje, ir al inicio">
            <span className="hd-logo__mark" aria-hidden="true" />
          </Link>
          <button ref={drawerCloseRef} type="button" className="hd-menu" onClick={closeMenu}>Cerrar</button>
        </div>

        <nav className="hd-hoja__nav" aria-label="Menú">
          <ul className="hd-hoja__principal">
            {MOBILE_MAIN.map((item, i) => (
              <li key={item.href} style={{ '--i': i } as React.CSSProperties}>
                <Link to={item.href} onClick={closeMenu} aria-current={isCurrent(item.href)}>{item.label}</Link>
              </li>
            ))}
          </ul>
          <ul className="hd-hoja__mas">
            {MOBILE_MORE.map((item) => (
              <li key={item.href}>
                <Link to={item.href} onClick={closeMenu} aria-current={isCurrent(item.href)}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hd-hoja__pie">
          <Link
            to={calculatorHref}
            onClick={(e) => {
              closeMenu();
              handleCalculatorCta(e);
            }}
            className="ctv-boton"
          >
            Calcula tu huella
          </Link>
          {isAuthenticated ? (
            <div className="hd-hoja__cuenta">
              <Link to={dashboardPath} onClick={closeMenu} className="ctv-boton ctv-boton--linea">Mi panel</Link>
              <button type="button" onClick={handleLogout} className="ctv-boton ctv-boton--linea">Cerrar sesión</button>
            </div>
          ) : (
            <div className="hd-hoja__cuenta">
              <Link to="/login" onClick={closeMenu} className="ctv-boton ctv-boton--linea">Iniciar sesión</Link>
              <Link to="/register" onClick={closeMenu} className="ctv-boton ctv-boton--linea">Crear cuenta</Link>
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
};

export default Header;
