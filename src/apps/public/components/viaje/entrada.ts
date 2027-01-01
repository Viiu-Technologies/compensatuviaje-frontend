/** El titular del inicio espera a que la bienvenida deje ver la página. */
const FIN = 'ctv:bienvenida-fin';
let retenida = false;

export const retener = () => {
  retenida = true;
};

export const soltar = () => {
  if (!retenida) return;
  retenida = false;
  window.dispatchEvent(new Event(FIN));
};

/** Llama a `entrar` cuando la página queda a la vista. Devuelve cómo cancelarlo. */
export const alQuedarVisible = (entrar: () => void) => {
  if (!retenida) {
    entrar();
    return () => {};
  }
  window.addEventListener(FIN, entrar, { once: true });
  return () => window.removeEventListener(FIN, entrar);
};
