import { esc } from '../utils/html.js';
import { UniformPickerView } from './UniformPickerView.js';
import { MATCH_LINKS } from './matchLink.js';

/**
 * Pantalla "Compro uniformes" (#/uniformes/compro): igual que Vendo uniformes pero sin estado ni comentario.
 * Se elige categoría → artículo → talle; abajo, lo que busco agrupado por categoría, con "Quitar".
 */
export class UniformsBuyView extends UniformPickerView {
  get texts() {
    return {
      title: 'Compro uniformes',
      lead: 'Marcá la prenda y el talle que necesitás.',
      open: 'Buscar una prenda',
      formTitle: 'Buscar una prenda',
      submit: 'Lo busco',
      busy: 'Guardando…',
      mineTitle: 'Uniformes que busco',
      mineEmpty: 'Todavía no marcaste uniformes que necesites.',
      unit: ['prenda', 'prendas'],
      matchLink: MATCH_LINKS.uniformes.compro,
    };
  }

  row(w, { busyId }) {
    return `
      <li class="book-row sell-row is-mine">
        <div class="book-main">
          <span class="book-info">
            <span class="book-title">👕 ${esc(w.item.name)}</span>
            <span class="book-tags"><span class="size-tag">Talle ${esc(w.size)}</span></span>
          </span>
        </div>
        <div class="sell-actions">${this.removeButton(w, busyId === w.id)}</div>
      </li>`;
  }
}
