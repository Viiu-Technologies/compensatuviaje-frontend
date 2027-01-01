import { useCallback, useSyncExternalStore } from 'react';

/** true mientras se cumpla la media query. Sin matchMedia, false. */
export function useMedia(query: string): boolean {
  const suscribir = useCallback(
    (avisar: () => void) => {
      const lista = window.matchMedia?.(query);
      lista?.addEventListener('change', avisar);
      return () => lista?.removeEventListener('change', avisar);
    },
    [query],
  );
  return useSyncExternalStore(suscribir, () => window.matchMedia?.(query).matches ?? false, () => false);
}
