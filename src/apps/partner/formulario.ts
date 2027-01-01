/** Secciones del formulario de proyecto, en el orden en que se ven. */
export const SECCIONES = [
  { id: 's-proyecto', title: 'El proyecto', fields: ['name', 'code', 'projectType', 'country', 'description'] },
  { id: 's-unidad', title: 'Qué entregas', fields: ['impact_unit_type', 'impact_unit_spec'] },
  { id: 's-capacidad', title: 'Cuánto y a qué costo', fields: ['provider_cost_unit_clp', 'monthly_stock', 'capacity_total', 'transparencyUrl'] },
  { id: 's-fotos', title: 'Fotos y documentos', fields: ['photos', 'techDocs'] },
] as const;

type Errors = Record<string, string>;

/** Cuántos campos le faltan a cada sección, según la validación del formulario. */
export const missingIn = (errors: Errors, section: (typeof SECCIONES)[number]) => section.fields.filter((f) => errors[f]).length;

/** El primer campo con error según el orden de la pantalla, no el de la validación. */
export const firstInvalid = (errors: Errors): string | undefined => SECCIONES.flatMap((s) => [...s.fields] as string[]).find((f) => errors[f]);
