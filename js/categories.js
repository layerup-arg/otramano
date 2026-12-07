/**
 * Categorías de artículos de la comunidad (hoy: libros y uniformes).
 * Para sumar una categoría: agregarla acá, crear su modelo de coincidencias (hijo de BaseMatchesModel)
 * en App.js y sus textos en views/matchTexts.js (MATCH_TEXTS_BY_CATEGORY).
 *
 *   id       clave de la categoría (la usan App, el inicio y los textos)
 *   icon     emoji · css: color del ícono en el inicio · label: nombre en la UI
 *   routes   a dónde llevan Compro / Vendo y las pantallas de coincidencias de esa categoría
 */
export const CATEGORIES = Object.freeze([
  {
    id: 'libros', icon: '📚', css: 'i2', label: 'Libros',
    routes: { compro: '#/compro', vendo: '#/vendo', matches: '#/coincidencias' },
  },
  {
    id: 'uniformes', icon: '👕', css: 'i1', label: 'Uniformes',
    routes: { compro: '#/uniformes/compro', vendo: '#/uniformes/vendo', matches: '#/uniformes/coincidencias' },
  },
]);

export const categoryById = id => CATEGORIES.find(c => c.id === id) ?? null;
