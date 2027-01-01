import React, { createContext, useContext, useEffect } from 'react';
import type { PanelCondensed } from '../../../shared/components/panel/PanelShell';

export interface ViewHeader {
  actions?: React.ReactNode;
  condensed?: PanelCondensed;
}

export const ViewHeaderContext = createContext<(header: ViewHeader | null) => void>(() => {});

/** La vista activa pone su cifra y su acción en el encabezado del panel. Pasar un valor memorizado. */
export const useViewHeader = (header: ViewHeader | null) => {
  const setHeader = useContext(ViewHeaderContext);
  useEffect(() => {
    setHeader(header);
    return () => setHeader(null);
  }, [header, setHeader]);
};
