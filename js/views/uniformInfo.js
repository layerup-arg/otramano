import { esc } from '../utils/html.js';
import { formatPrice } from '../utils/format.js';

/**
 * Bloque de información de una prenda de uniforme, con el mismo formato que bookInfo:
 *
 *   👕 Chomba Celeste ..................... $ 15.000
 *   Diario
 *   [Talle 8] [Muy bien] [etiquetas extra]
 *
 * @param {{name: string, category?: string, size: string, referencePrice?: number|null}} item
 * @param {object} [opts]
 * @param {string} [opts.condition]  texto del estado (Nuevo / Muy bien / Bien), si es una publicación
 * @param {string} [opts.tags]       HTML de etiquetas extra (ya escapado)
 */
export function uniformInfo(item, { condition = '', tags = '' } = {}) {
  const price = item.referencePrice != null
    ? `<span class="book-price" title="Precio de referencia">${formatPrice(item.referencePrice)}</span>` : '';
  return `
    <span class="book-info">
      <span class="book-title">👕 ${esc(item.name)}</span>
      ${price}
      ${item.category ? `<span class="book-byline">${esc(item.category)}</span>` : ''}
      <span class="book-tags">
        <span class="size-tag">Talle ${esc(item.size)}</span>
        ${condition ? `<span class="tag ok">${esc(condition)}</span>` : ''}
        ${tags}
      </span>
    </span>`;
}
