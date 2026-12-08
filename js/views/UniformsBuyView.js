import { esc } from '../utils/html.js';
import { UniformPickerView } from './UniformPickerView.js';
import { uniformInfo } from './uniformInfo.js';
import { MATCH_LINKS } from './matchLink.js';

/**
 * Pantalla "Compro uniformes" (#/uniformes/compro): se elige categoría → artículo → talle y, a medida que se
 * elige, se listan las prendas publicadas que coinciden, cada una con "Contactar". Con los tres pasos,
 * "Publicar búsqueda" la guarda. Abajo, lo que busco agrupado por categoría, con "Quitar".
 * Acción extra: 'contact' {id} (id de la publicación).
 */
export class UniformsBuyView extends UniformPickerView {
  get texts() {
    return {
      title: 'Compro uniformes',
      lead: 'Marcá la prenda y el talle que necesitás.',
      open: 'Buscar una prenda',
      formTitle: 'Buscar una prenda',
      submit: 'Publicar búsqueda',
      busy: 'Guardando…',
      mineTitle: 'Uniformes que busco',
      mineEmpty: 'Todavía no marcaste uniformes que necesites.',
      unit: ['prenda', 'prendas'],
      matchLink: MATCH_LINKS.uniformes.compro,
    };
  }

  /** Aclaración arriba de "Publicar búsqueda" (el botón queda debajo de los talles, pedido de Lucho). */
  beforeSubmit({ draft, isComplete }) {
    if (!draft.category) return '';
    return `<p class="muted offers-hint">${isComplete
      ? '¿No es lo que buscás? Publicá tu búsqueda: queda guardada y te mostramos quién la tiene.'
      : 'Elegí artículo y talle para publicar tu búsqueda.'}</p>`;
  }

  /** Prendas publicadas que coinciden con lo elegido (debajo del botón, porque pueden ser muchas). */
  afterSubmit({ draft, available, contactingId, conditionLabel }) {
    if (!draft.category) return '';
    const what = draft.size ? 'en ese talle' : draft.itemId ? 'de ese artículo' : 'en esa categoría';
    const list = available.length ? `
      <ul class="book-list offer-list">
        ${available.map(o => this.#offer(o, contactingId, conditionLabel)).join('')}
      </ul>` : `<p class="offer-none">No hay artículos disponibles para esta búsqueda.</p>`;
    return `
      <section class="offers-found" aria-live="polite">
        <h3 class="offers-title">Publicadas ${what} <span>${available.length}</span></h3>
        ${list}
      </section>`;
  }

  #offer(o, contactingId, conditionLabel) {
    const busy = contactingId === o.id;
    const who = `${esc(o.sellerName || 'Usuario')}${o.campus ? ` <span class="match-campus">📍 ${esc(o.campus.name)}</span>` : ''}`;
    return `
      <li class="book-row sell-row offer-row">
        <div class="book-main">
          ${uniformInfo({ ...o.item, size: o.size }, { condition: conditionLabel(o.condition) })}
          ${o.note ? `<span class="book-byline sell-note-text">“${esc(o.note)}”</span>` : ''}
          <span class="offer-who">Vende ${who}</span>
        </div>
        <div class="sell-actions">
          <button class="btn btn-wa sm" type="button" data-action="contact" data-id="${o.id}" ${contactingId ? 'disabled' : ''}>
            ${busy ? 'Abriendo…' : '💬 Contactar'}
          </button>
        </div>
      </li>`;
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
