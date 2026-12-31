/**
 * Condición para fijar las escenas al scroll. Debe coincidir con las media
 * queries de Ventanilla.css, Boleto.css y Arboleda.css. Fuera de ella
 * (movimiento reducido, pantallas muy bajas) cada escena muestra su estado final.
 */
export const FIJA = '(prefers-reduced-motion: no-preference) and (min-height: 540px)';
