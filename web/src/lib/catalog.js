// Textos de los filtros del selector guiado.
export const WHERE = [
  { v: 'interior', label: 'Interior' },
  { v: 'exterior', label: 'Exterior' },
  { v: 'nose', label: 'No sé' },
];
export const LIGHT = [
  { v: 'sol', label: 'Sol directo' },
  { v: 'indirecta', label: 'Luz indirecta' },
  { v: 'poca', label: 'Poca luz' },
];
export const FORM = [
  { v: 'colgante', label: 'Colgante o trepadora' },
  { v: 'grandes', label: 'Hojas grandes' },
  { v: 'suculenta', label: 'Suculenta o cactus' },
  { v: 'flor', label: 'Con flor' },
  { v: 'finas', label: 'Hojas finas' },
];
export const FORM_LABEL = Object.fromEntries(FORM.map((f) => [f.v, f.label]));
