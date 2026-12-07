import { esc } from '../utils/html.js';

/**
 * Link de las pantallas Compro / Vendo a sus coincidencias:
 *   Compro → "¿Quién tiene tus …?"   ·   Vendo → "¿Quién necesita tus …?"
 * @param {{href: string, icon: string, label: string}} link
 */
export function matchLink({ href, icon, label }) {
  return `<a class="match-link" href="${href}"><span aria-hidden="true">${icon}</span> ${esc(label)} <span aria-hidden="true">→</span></a>`;
}

/** Destinos de cada pantalla. */
export const MATCH_LINKS = Object.freeze({
  libros: {
    compro: { href: '#/coincidencias/tienen', icon: '📗', label: '¿Quién tiene tus libros?' },
    vendo: { href: '#/coincidencias/necesitan', icon: '📙', label: '¿Quién necesita tus libros?' },
  },
  uniformes: {
    compro: { href: '#/uniformes/coincidencias/tienen', icon: '👕', label: '¿Quién tiene tus uniformes?' },
    vendo: { href: '#/uniformes/coincidencias/necesitan', icon: '👕', label: '¿Quién necesita tus uniformes?' },
  },
});
