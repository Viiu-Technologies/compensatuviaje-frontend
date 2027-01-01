import { forwardRef } from 'react';

/** Nombre del destino, letra por letra. La mueve moverCiudad() con el scroll; para lectores de pantalla es adorno. */
const Ciudad = forwardRef<HTMLDivElement, { nombre: string }>(({ nombre }, ref) => (
  <div ref={ref} className="vt-ciudad" aria-hidden="true">
    {nombre.split(' ').map((palabra, i) => (
      <span key={`${palabra}-${i}`} className="vt-palabra">
        {[...palabra].map((letra, j) => (
          <span key={j} className="vt-letra">{letra}</span>
        ))}
      </span>
    ))}
  </div>
));
Ciudad.displayName = 'Ciudad';

export default Ciudad;
