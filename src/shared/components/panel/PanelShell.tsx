import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useModalDialog } from '../ui/useModalDialog';
import TileNav from './TileNav';
import './panel.css';
import './motion.css';

export type PanelIcon = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;

export interface PanelNavItem {
  id: string;
  label: string;
  /** Nombre corto para la barra inferior del celular. */
  shortLabel?: string;
  icon: PanelIcon;
  to: string;
  /** Estado del destino, por ejemplo «Pronto». */
  tag?: string;
  /** Qué falta para poder entrar. Mientras esté, no es un enlace. */
  locked?: string;
  /** Fondo de la ficha activa. */
  tint?: string;
}

export interface PanelNavGroup {
  label?: string;
  items: PanelNavItem[];
}

/** Lo que queda a la vista en el encabezado cuando el bloque principal ya subió. */
export interface PanelCondensed {
  /** Cifra o respuesta principal, en una línea. */
  summary: React.ReactNode;
  action?: React.ReactNode;
  /** Bloque que la muestra en grande. Sin él, aparece al bajar 200 px. */
  anchorRef?: React.RefObject<HTMLElement | null>;
}

export interface PanelShellProps {
  groups: PanelNavGroup[];
  activeId?: string;
  homeTo: string;
  onLogout: () => void;
  /** Ids que quedan a un toque en la barra inferior del celular; el resto va en «Más». */
  bottomIds?: string[];
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  condensed?: PanelCondensed;
  /** Fondo de página: papel cálido en vez del blanco verdoso. */
  tone?: 'paper';
  /** Dos fichas por fila, para paneles de más opciones. */
  pairs?: boolean;
  /** El contenido ocupa todo el alto y maneja su propio scroll. */
  fullBleed?: boolean;
  /** El contenido llega a los bordes y pone sus propios márgenes; la página conserva su scroll. */
  wide?: boolean;
  children: React.ReactNode;
}

const HEADER_PX = 64;

/** true cuando el bloque principal salió por arriba de la pantalla. */
const useCondensed = (condensed: PanelCondensed | undefined, sentinel: React.RefObject<HTMLElement | null>) => {
  const [past, setPast] = useState(false);
  const enabled = Boolean(condensed);
  const anchorRef = condensed?.anchorRef;

  useEffect(() => {
    const target = anchorRef?.current ?? sentinel.current;
    if (!enabled || !target || typeof IntersectionObserver === 'undefined') {
      setPast(false);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.bottom < HEADER_PX),
      { rootMargin: `-${HEADER_PX}px 0px 0px 0px` },
    );
    io.observe(target);
    return () => io.disconnect();
  }, [enabled, anchorRef, sentinel]);

  return past;
};

const Glyph: React.FC<{ d: string }> = ({ d }) => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
    <path d={d} />
  </svg>
);

const ICONS = {
  menu: 'M3 5h14M3 10h14M3 15h14',
  close: 'M5 5l10 10M15 5L5 15',
};

/** Marco de los paneles: menú de fichas, encabezado y, en celular, menú y barra inferior. */
const PanelShell: React.FC<PanelShellProps> = ({
  groups, activeId, homeTo, onLogout, bottomIds, title, subtitle, actions, condensed, tone,
  pairs = false, fullBleed = false, wide = false, children,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const modal = useModalDialog({ open: menuOpen, onClose: () => setMenuOpen(false) });
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const isCondensed = useCondensed(condensed, sentinelRef);

  useEffect(() => {
    setMenuOpen(false);
  }, [activeId]);

  const allItems = groups.flatMap((g) => g.items);
  const bottomItems = (bottomIds ?? []).flatMap((id) => allItems.filter((item) => item.id === id));
  const activeInMore = !bottomItems.some((item) => item.id === activeId);

  const logo = (
    <Link to={homeTo} aria-label="Ir al resumen" className="flex h-16 flex-shrink-0 items-center border-b border-[var(--ctv-rule)] px-3">
      <img src="/images/brand/logo-horizontal-clean.svg" alt="CompensaTuViaje" className="h-auto w-32" />
    </Link>
  );

  const tabCls = (active: boolean) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs no-underline border-0 bg-transparent cursor-pointer ${
      active ? 'text-brand-900 font-semibold shadow-[inset_0_2px_0_#046302]' : 'text-gray-600 font-medium'
    }`;

  return (
    <div className="ctv-panel min-h-screen w-full font-sans" data-tone={tone}>
      <aside className={`ctv-panel-side ctv-tiles fixed inset-y-0 left-0 z-50 hidden flex-col lg:flex ${pairs ? 'w-56' : 'w-[9.5rem]'}`}>
        {logo}
        <TileNav groups={groups} pairs={pairs} activeId={activeId} onLogout={onLogout} />
      </aside>

      <dialog {...modal} aria-label="Menú" className="ctv-panel-drawer ctv-panel-side ctv-tiles lg:hidden">
        {menuOpen && (
          <div className="flex h-full flex-col">
            <div className="relative">
              {logo}
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú"
                className="absolute right-2 top-2.5 flex h-11 w-11 items-center justify-center rounded-lg border-0 bg-transparent text-gray-700 hover:bg-gray-100 cursor-pointer"
              >
                <Glyph d={ICONS.close} />
              </button>
            </div>
            <TileNav groups={groups} pairs={pairs} activeId={activeId} onLogout={onLogout} onNavigate={() => setMenuOpen(false)} />
          </div>
        )}
      </dialog>

      <main
        className={`relative min-w-0 ${pairs ? 'lg:pl-56' : 'lg:pl-[9.5rem]'} ${
          fullBleed
            ? `flex h-dvh flex-col ${bottomItems.length ? 'pb-14 lg:pb-0' : ''}`
            : `min-h-screen ${bottomItems.length ? 'pb-20 lg:pb-0' : ''}`
        }`}
      >
        {condensed && <span ref={sentinelRef} className="pointer-events-none absolute top-[200px] h-px w-px" aria-hidden="true" />}
        <header className="ctv-panel-header sticky top-0 z-40 border-b border-gray-200 bg-white">
          <div className={`mx-auto flex min-h-16 items-center gap-3 px-4 py-2 sm:px-6 lg:px-8 ${wide ? '' : 'max-w-6xl'}`}>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú"
              className="lg:hidden flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-800 cursor-pointer"
            >
              <Glyph d={ICONS.menu} />
            </button>
            <div className="relative min-w-0 flex-1">
              <div className="ctv-swap" data-off={isCondensed}>
                <h1 className="m-0 truncate text-lg font-semibold leading-tight text-gray-900">{title}</h1>
                {subtitle && <p className="m-0 mt-0.5 hidden truncate text-sm text-gray-500 sm:block">{subtitle}</p>}
              </div>
              {condensed && (
                <div
                  className="ctv-swap absolute inset-0 flex items-center text-base font-semibold leading-tight text-gray-900 tabular-nums"
                  data-off={!isCondensed}
                  data-below=""
                  aria-hidden="true"
                >
                  <span className="line-clamp-2 sm:truncate">{condensed.summary}</span>
                </div>
              )}
            </div>
            {condensed?.action && isCondensed && <div className="ctv-pop flex-shrink-0">{condensed.action}</div>}
            {actions && (
              <div className={`flex-shrink-0 items-center gap-2 ${condensed?.action && isCondensed ? 'hidden sm:flex' : 'flex'}`}>{actions}</div>
            )}
          </div>
        </header>

        {fullBleed ? (
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        ) : wide ? (
          children
        ) : (
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</div>
        )}
      </main>

      {bottomItems.length > 0 && (
        <nav
          aria-label="Accesos rápidos"
          className="ctv-panel-bottomnav lg:hidden fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-200 bg-white"
        >
          {bottomItems.map((item) => {
            const active = item.id === activeId;
            const Icon = item.icon;
            return (
              <Link key={item.id} to={item.to} aria-current={active ? 'page' : undefined} className={tabCls(active)}>
                <Icon className="h-7 w-7" aria-hidden="true" />
                <span>{item.shortLabel ?? item.label}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setMenuOpen(true)} className={tabCls(activeInMore)}>
            <Glyph d={ICONS.menu} />
            <span>Más</span>
          </button>
        </nav>
      )}
    </div>
  );
};

export default PanelShell;
