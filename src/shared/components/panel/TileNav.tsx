import React from 'react';
import { Link } from 'react-router-dom';
import type { PanelNavGroup } from './PanelShell';
import './TileNav.css';

interface TileNavProps {
  groups: PanelNavGroup[];
  /** Dos fichas por fila, para paneles de más opciones. */
  pairs?: boolean;
  activeId?: string;
  onLogout: () => void;
  onNavigate?: () => void;
}

/** Menú de fichas con dibujo. Lo bloqueado se ve, dice qué falta y no es un enlace. */
const TileNav: React.FC<TileNavProps> = ({ groups, pairs, activeId, onLogout, onNavigate }) => (
  <>
    <nav aria-label="Menú principal" className="ctv-tiles-scroll" data-pairs={pairs || undefined}>
      {groups.map((group, i) => (
        <ul key={group.label ?? i} className="ctv-tiles-list" aria-label={group.label}>
          {group.items.map(({ id, label, icon: Icon, to, tag, locked, tint }) => {
            const note = locked ?? tag;
            const content = (
              <>
                <Icon aria-hidden="true" />
                <span>
                  {label}
                  {note && <small className="block">{note}</small>}
                </span>
              </>
            );
            return (
              <li key={id}>
                {locked ? (
                  <div className="ctv-tile" data-locked="">{content}</div>
                ) : (
                  <Link
                    to={to}
                    onClick={onNavigate}
                    aria-current={id === activeId ? 'page' : undefined}
                    className="ctv-tile"
                    style={{ '--ficha': tint } as React.CSSProperties}
                  >
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ))}
    </nav>
    <button type="button" onClick={onLogout} className="ctv-tile-exit">Cerrar sesión</button>
  </>
);

export default TileNav;
