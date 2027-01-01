# Rediseño de los paneles internos

Aprobado el 2026-12-31. Orden: base y B2C, luego B2B, Partner y Admin, con revisión entre cada uno.

## Para qué

Los paneles deben sentirse de la misma marca que el sitio público y leerse rápido. Cada pantalla responde primero a una pregunta: B2C, cuánto emití y qué hago ahora; B2B, cómo va la huella y qué falta; Partner, estado de verificación, proyectos y pagos; Admin, qué revisar hoy.

## Lectura de diseño

Paneles de trabajo, lenguaje sobrio de la marca, diales ENERGY 1 / RHYTHM 2 / MOTION 1 (antislop, modo during).

## Decisiones

- Navegación y colores compartidos en `src/shared/components/panel`. El kit de `b2c/ui` sigue sirviendo a B2B y Partner. Admin conserva `admin-ui.css` con los mismos colores.
- Botón principal teal sólido (#073D3D), radio 12 px. Superficies planas con borde, sin sombras ni degradados.
- Verde solo para avance y sección activa; ámbar solo para lo pendiente.
- Outfit en títulos y cifras, Inter en el resto, monoespaciada solo en códigos y hashes. Sin etiquetas en mayúsculas espaciadas.
- Íconos solo en navegación y acciones.
- Sello común: la barra de balance (emitido y compensado).
- Lateral teal oscuro, plegable; menú desplegable en móvil y barra inferior en B2C.

## Alternativas descartadas

Restyle solo de los kits (deja las navegaciones distintas). Un kit único (obliga a reescribir unas 30 páginas de Admin).

## Límites

Solo presentación: sin cambios en servicios, API, rutas, permisos ni cálculos. Sin datos inventados. Se conservan los avisos de modo demostración. Los errores de lógica se anotan y se informan.

## Verificación por panel

`npm run typecheck`, pruebas de la carpeta, revisión en escritorio y a 390 px contra la API local. Al final, suite completa con `--maxWorkers=2`. Un commit por panel, sin push.
