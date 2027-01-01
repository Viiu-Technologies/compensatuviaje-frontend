import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  /** Solo en el menú de fichas: qué falta para poder entrar. Mientras esté, no es un enlace. */
  locked?: string;
  /** Solo en el menú de fichas: fondo de la ficha activa. */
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
  /** Enlaces fijos al pie del menú (cuenta, configuración). */
  footerItems?: PanelNavItem[];
  activeId?: string;
  homeTo: string;
  onLogout: () => void;
  /** Clave de localStorage donde se recuerda el menú plegado. */
  storageKey: string;
  /** Ids que quedan a un toque en la barra inferior del celular; el resto va en «Más». */
  bottomIds?: string[];
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  condensed?: PanelCondensed;
  /** Fondo de página: papel cálido en vez del blanco verdoso. */
  tone?: 'paper';
  /** Menú de fichas con dibujo; `'pairs'` pone dos por fila. No se pliega. */
  tiles?: boolean | 'pairs';
  /** Dibuja el menú como una ruta con paradas; es lo que viaja hasta la sección actual. */
  traveler?: React.ReactNode;
  /** Paisaje sobre el pie del menú. */
  scenery?: (collapsed: boolean) => React.ReactNode;
  /** El contenido ocupa todo el alto y maneja su propio scroll. */
  fullBleed?: boolean;
  /** El contenido llega a los bordes y pone sus propios márgenes; la página conserva su scroll. */
  wide?: boolean;
  children: React.ReactNode;
}

const HEADER_PX = 64;

const readCollapsed = (key: string) => {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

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
  fold: 'M12 5l-5 5 5 5',
  unfold: 'M8 5l5 5-5 5',
  logout: 'M8 4H4v12h4M12 7l3 3-3 3M15 10H8',
};

/** Última parada de cada menú: las páginas montan el marco de nuevo y el viaje sigue desde ahí. */
const lastStop = new Map<string, number>();

/** Lleva al viajero hasta el enlace activo. Gira hacia donde va y, al llegar, mira la sección. */
function useTraveler(key: string, axis: 'X' | 'Y', activeId: string | undefined, enabled: boolean) {
  const trackRef = useRef<HTMLDivElement>(null);
  const travelerRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const traveler = travelerRef.current;
    if (!enabled || !track || !traveler) return;
    const at = (n: number, deg = 0) => `translate${axis}(${n}px) rotate(${deg}deg)`;

    const place = (travel: boolean) => {
      const link = track.querySelector<HTMLElement>('[aria-current="page"]');
      traveler.hidden = !link?.offsetHeight;
      if (!link?.offsetHeight) return;
      const to = axis === 'Y' ? link.offsetTop + link.offsetHeight / 2 : link.offsetLeft + link.offsetWidth / 2;
      const from = lastStop.get(key);
      lastStop.set(key, to);
      traveler.style.transform = at(to);
      if (!travel || from === undefined || from === to) return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true) return;
      const turn = axis === 'Y' ? Math.sign(to - from) * 90 : to < from ? -180 : 0;
      traveler.animate?.(
        [
          { transform: at(from) },
          { transform: at(from, turn), offset: 0.2, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
          { transform: at(to, turn), offset: 0.8 },
          { transform: at(to) },
        ],
        { duration: 750 },
      );
    };

    place(true);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(track);
    return () => ro.disconnect();
  }, [key, axis, activeId, enabled]);

  return { trackRef, travelerRef };
}

const navCls = (active: boolean, collapsed: boolean, stop = false) =>
  [
    'relative flex items-center gap-3 rounded-lg min-h-11 lg:min-h-10 text-sm no-underline border-0 cursor-pointer',
    stop ? 'ctv-stop ml-8' : 'w-full',
    collapsed ? 'justify-center px-0' : 'px-3',
    active
      ? `bg-white/10 text-white font-semibold ${stop ? '' : 'before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r before:bg-[#3ED32B]'}`
      : 'bg-transparent text-[#B4CEC8] font-medium hover:bg-white/[0.07] hover:text-white',
  ].join(' ');

const SideNav: React.FC<{
  props: PanelShellProps;
  collapsed: boolean;
  /** Distingue el menú fijo del que se abre en celular. */
  place: 'side' | 'drawer';
  onNavigate?: () => void;
}> = ({ props, collapsed, place, onNavigate }) => {
  const route = Boolean(props.traveler) && !collapsed;
  const { trackRef, travelerRef } = useTraveler(`${props.storageKey}:${place}`, 'Y', props.activeId, route);

  const renderItem = (item: PanelNavItem, stop: boolean) => {
    const active = item.id === props.activeId;
    const Icon = item.icon;
    return (
      <Link
        key={item.id}
        to={item.to}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        aria-label={collapsed ? item.label : undefined}
        title={collapsed ? item.label : undefined}
        className={navCls(active, collapsed, stop)}
      >
        <Icon className="h-[18px] w-[18px] flex-shrink-0" aria-hidden="true" />
        {!collapsed && <span className="truncate">{item.label}</span>}
        {!collapsed && item.tag && <span className="ml-auto flex-shrink-0 text-xs font-medium text-[#8FB0AA]">{item.tag}</span>}
      </Link>
    );
  };

  return (
    <>
      <nav className={`flex-1 overflow-y-auto px-3 py-4 ${props.scenery ? 'ctv-nav-scenic' : ''}`} aria-label="Menú principal">
        <div ref={trackRef} className="relative flex flex-col gap-4" data-route={route || undefined}>
          {route && <span ref={travelerRef} className="ctv-traveler" aria-hidden="true">{props.traveler}</span>}
          {props.groups.map((group, i) => (
            <div key={group.label ?? i} className={`flex flex-col gap-0.5 ${group.label ? '' : 'ctv-nav-top'}`}>
              {group.label && !collapsed && (
                <p className={`ctv-nav-title m-0 px-3 pb-1 text-xs font-medium text-[#8FB0AA] ${route ? 'ml-8' : ''}`}>{group.label}</p>
              )}
              {group.label && collapsed && <hr className="mx-2 mb-2 border-0 border-t border-white/15" />}
              {group.items.map((item) => renderItem(item, route))}
            </div>
          ))}
        </div>
      </nav>
      {props.scenery?.(collapsed)}
      <div className={`relative flex-shrink-0 px-3 py-3 flex flex-col gap-0.5 ${props.scenery ? 'ctv-ground' : 'border-t border-white/10'}`}>
        {props.footerItems?.map((item) => renderItem(item, false))}
        <button
          type="button"
          onClick={props.onLogout}
          aria-label={collapsed ? 'Cerrar sesión' : undefined}
          title={collapsed ? 'Cerrar sesión' : undefined}
          className={navCls(false, collapsed)}
        >
          <Glyph d={ICONS.logout} />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </>
  );
};

/** Marco de los paneles: lateral plegable, encabezado y, en celular, menú y barra inferior. */
const PanelShell: React.FC<PanelShellProps> = (props) => {
  const { homeTo, storageKey, bottomIds, title, subtitle, actions, condensed, fullBleed = false, wide = false, children, activeId, tone, traveler, tiles = false } = props;
  const [collapsed, setCollapsed] = useState(() => !tiles && readCollapsed(storageKey));
  const pairs = tiles === 'pairs';
  const [menuOpen, setMenuOpen] = useState(false);
  const modal = useModalDialog({ open: menuOpen, onClose: () => setMenuOpen(false) });
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const isCondensed = useCondensed(condensed, sentinelRef);

  useEffect(() => {
    setMenuOpen(false);
  }, [activeId]);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(storageKey, next ? '1' : '0');
    } catch {
      /* sin almacenamiento, el menú solo no se recuerda */
    }
  };

  const allItems = [...props.groups.flatMap((g) => g.items), ...(props.footerItems ?? [])];
  const bottomItems = (bottomIds ?? []).flatMap((id) => allItems.filter((item) => item.id === id));
  const activeInMore = !bottomItems.some((item) => item.id === activeId);
  const tabs = useTraveler(`${storageKey}:tabs`, 'X', activeId, Boolean(traveler));

  const logo = (folded: boolean) => (
    <Link
      to={homeTo}
      aria-label="Ir al resumen"
      className={`flex h-16 flex-shrink-0 items-center border-b ${tiles ? 'border-[var(--ctv-rule)]' : 'border-white/10'} ${folded ? 'justify-center' : tiles ? 'px-3' : 'px-5'}`}
    >
      <img
        src={folded ? '/images/brand/logo-icon.svg' : tiles ? '/images/brand/logo-horizontal-clean.svg' : '/images/brand/logo-horizontal-white.svg'}
        alt="CompensaTuViaje"
        className={folded ? 'h-7 w-auto' : tiles ? 'h-auto w-32' : 'h-8 w-auto'}
      />
    </Link>
  );

  const tabCls = (active: boolean) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs no-underline border-0 bg-transparent cursor-pointer ${
      active ? `text-brand-900 font-semibold ${traveler ? '' : 'shadow-[inset_0_2px_0_#046302]'}` : 'text-gray-600 font-medium'
    }`;

  return (
    <div className="ctv-panel min-h-screen w-full font-sans" data-tone={tone}>
      {tiles ? (
        <aside className={`ctv-panel-side ctv-tiles fixed inset-y-0 left-0 z-50 hidden flex-col lg:flex ${pairs ? 'w-52' : 'w-[9.5rem]'}`}>
          {logo(false)}
          <TileNav groups={props.groups} pairs={pairs} activeId={activeId} onLogout={props.onLogout} />
        </aside>
      ) : (
        <aside
          className={`ctv-panel-side hidden lg:flex fixed inset-y-0 left-0 z-50 flex-col bg-[#012120] ${collapsed ? 'w-[72px]' : 'w-60'}`}
        >
          {logo(collapsed)}
          <SideNav props={props} collapsed={collapsed} place="side" />
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expandir menú' : 'Plegar menú'}
            className={`flex min-h-11 flex-shrink-0 items-center gap-3 border-0 border-t border-white/10 text-sm text-[#8FB0AA] hover:text-white cursor-pointer ${props.scenery ? 'ctv-ground' : 'bg-transparent'} ${
              collapsed ? 'justify-center' : 'px-6'
            }`}
          >
            <Glyph d={collapsed ? ICONS.unfold : ICONS.fold} />
            {!collapsed && <span>Plegar menú</span>}
          </button>
        </aside>
      )}

      <dialog {...modal} aria-label="Menú" className={`ctv-panel-drawer ctv-panel-side lg:hidden ${tiles ? 'ctv-tiles' : 'bg-[#012120]'}`}>
        {menuOpen && (
          <div className="flex h-full flex-col">
            <div className="relative">
              {logo(false)}
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú"
                className={`absolute right-2 top-2.5 flex h-11 w-11 items-center justify-center rounded-lg border-0 bg-transparent cursor-pointer ${tiles ? 'text-gray-700 hover:bg-gray-100' : 'text-[#B4CEC8] hover:bg-white/10'}`}
              >
                <Glyph d={ICONS.close} />
              </button>
            </div>
            {tiles ? (
              <TileNav groups={props.groups} pairs={pairs} activeId={activeId} onLogout={props.onLogout} onNavigate={() => setMenuOpen(false)} />
            ) : (
              <SideNav props={props} collapsed={false} place="drawer" onNavigate={() => setMenuOpen(false)} />
            )}
          </div>
        )}
      </dialog>

      <main
        className={`relative min-w-0 ${pairs ? 'lg:pl-52' : tiles ? 'lg:pl-[9.5rem]' : collapsed ? 'lg:pl-[72px]' : 'lg:pl-60'} ${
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
          ref={tabs.trackRef}
          aria-label="Accesos rápidos"
          data-route={Boolean(traveler) || undefined}
          className="ctv-panel-bottomnav lg:hidden fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-200 bg-white"
        >
          {traveler && <span ref={tabs.travelerRef} className="ctv-traveler" aria-hidden="true">{traveler}</span>}
          {bottomItems.map((item) => {
            const active = item.id === activeId;
            const Icon = item.icon;
            return (
              <Link key={item.id} to={item.to} aria-current={active ? 'page' : undefined} className={tabCls(active)}>
                <Icon className={tiles ? 'h-7 w-7' : 'h-[18px] w-[18px]'} aria-hidden="true" />
                <span>{item.shortLabel ?? item.label}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setMenuOpen(true)} aria-current={traveler && activeInMore ? 'page' : undefined} className={tabCls(activeInMore)}>
            <Glyph d={ICONS.menu} />
            <span>Más</span>
          </button>
        </nav>
      )}
    </div>
  );
};

export default PanelShell;
