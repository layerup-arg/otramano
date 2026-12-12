import { esc } from '../utils/html.js';

/**
 * Bloque de artículos de una coincidencia ("Tiene de tu lista", "De tu lista no tiene", "También vende").
 * Lo que coincide se ve siempre; el resto va plegado (un <details>) y se abre con un toque.
 *
 * @param {object} o
 * @param {'yes'|'no'|'other'} o.cls   estilo del bloque
 * @param {string} o.title             título
 * @param {string[]} o.rows            HTML de cada renglón (contenido de .book-main)
 * @param {string} o.icon              ✓ ✗ •
 * @param {string} [o.id]              id del <details>, para que siga abierto al redibujar (ver View.render)
 */
export function matchBox({ cls, title, rows, icon, id = null }) {
  const list = `
    <ul class="match-books">
      ${rows.map(html => `
        <li class="book-row">
          <span class="mb-ico" aria-hidden="true">${icon}</span>
          <div class="book-main">${html}</div>
        </li>`).join('')}
    </ul>`;
  if (cls === 'yes') {
    return `
      <section class="match-box yes">
        <h3 class="match-sec">${title} <span>${rows.length}</span></h3>
        ${list}
      </section>`;
  }
  return `
    <details class="match-box ${cls}"${id ? ` id="${esc(id)}"` : ''}>
      <summary class="match-sec">${title} <span>${rows.length}</span><i class="match-fold" aria-hidden="true">▾</i></summary>
      ${list}
    </details>`;
}
