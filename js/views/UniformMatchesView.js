import { esc } from '../utils/html.js';
import { formatPrice } from '../utils/format.js';
import { MatchesView } from './MatchesView.js';
import { UNIFORM_MATCH_TEXTS } from './matchTexts.js';

/**
 * "Quién tiene tus uniformes" / "Quién necesita tus uniformes"
 * (#/uniformes/coincidencias/tienen y …/necesitan). Igual que la de libros; cambian los textos
 * y cada renglón muestra la prenda, el talle y, si es una publicación, cómo está.
 */
export class UniformMatchesView extends MatchesView {
  texts(mode) {
    return UNIFORM_MATCH_TEXTS[mode];
  }

  itemInfo(e, s) {
    const price = e.referencePrice != null
      ? `<span class="book-price" title="Precio de referencia">${formatPrice(e.referencePrice)}</span>` : '';
    return `
      <span class="book-info">
        <span class="book-title">👕 ${esc(e.name)}</span>
        ${price}
        <span class="book-byline">${esc(e.category)}</span>
        <span class="book-tags">
          <span class="size-tag">Talle ${esc(e.size)}</span>
          ${e.condition ? `<span class="tag ok">${esc(s.conditionLabel(e.condition))}</span>` : ''}
        </span>
      </span>`;
  }
}
