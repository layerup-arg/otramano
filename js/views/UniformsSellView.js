import { View } from '../core/View.js';
import { esc } from '../utils/html.js';
import { formatPrice } from '../utils/format.js';
import { priceNote } from './priceNote.js';

const STATUS_OPTIONS = [
  { value: 'available', label: 'Disponible' },
  { value: 'reserved', label: 'Reservado' },
  { value: 'sold', label: 'Vendido' },
];

/**
 * Pantalla "Vendo uniformes" (#/uniformes/vendo).
 *
 *   ▾ Publicar una prenda            (arriba, colapsable)
 *       1. Categoría  [select]
 *       2. Artículo   [select]        aparece cuando hay categoría
 *       3. Talle      [4][6][8]…      aparece cuando hay artículo
 *       4. Estado     [Nuevo][Muy bien][Bien]
 *       Nota (opcional, 255)          [Publicar]
 *   ▾ Chomba (2)                     mis publicaciones, una sección colapsable por categoría
 *
 * Acciones que emite:
 *   'pick' {field, value}            elegir categoría / artículo (select) o talle / estado (botón)
 *   'publish' {note}
 *   'status' {id, status}            disponible / reservado / vendido
 *   'remove' {id}
 */
export class UniformsSellView extends View {
  #closedCategories = new Set();   // las categorías arrancan abiertas; se recuerda cuáles cerró
  #formOpen = true;

  constructor(root) {
    super(root);
    this.root.addEventListener('toggle', this.#onToggle, true);
    this.root.addEventListener('input', this.#onInput);
  }

  destroy() {
    this.root.removeEventListener('toggle', this.#onToggle, true);
    this.root.removeEventListener('input', this.#onInput);
    super.destroy();
  }

  /** Conserva la nota aunque la pantalla se redibuje al elegir otro paso. */
  render(data) {
    const note = this.root.querySelector('textarea[name="note"]')?.value ?? '';
    super.render(data);
    const area = this.root.querySelector('textarea[name="note"]');
    if (area && note) { area.value = note; this.#updateCounter(area); }
  }

  clearNote() {
    const area = this.root.querySelector('textarea[name="note"]');
    if (area) { area.value = ''; this.#updateCounter(area); }
  }

  template(s) {
    return `
      <a class="back" href="#/">← Inicio</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">Vendo uniformes</h1>
          <p class="page-lead">Elegí la prenda, el talle y cómo está. Cada publicación es una prenda de un talle.</p>
        </div>
      </div>
      ${priceNote()}

      ${s.error ? `<div class="alert" role="alert">${esc(s.error)}</div>` : ''}
      ${s.notice ? `<div class="notice" role="status">✓ ${esc(s.notice)}</div>` : ''}

      ${s.loading ? '<p class="muted pad">Cargando…</p>' : `
        ${this.#form(s)}
        ${this.#mine(s)}`}`;
  }

  // ---------- Formulario ----------
  #form({ categories, itemsInCategory, currentItem, draft, conditions, isComplete, busyId, noteMax }) {
    if (!categories.length) {
      return '<p class="muted pad">Tu escuela todavía no cargó uniformes. Cuando estén, vas a poder publicarlos acá.</p>';
    }
    return `
      <details class="panel fold sell-form-box" ${this.#formOpen ? 'open' : ''}>
        <summary class="panel-head"><h2><span class="fold-arrow" aria-hidden="true">▸</span>Publicar una prenda</h2></summary>
        <form class="form pad uniform-sell" data-action="publish">
          ${this.#step(1, 'Categoría', `
            <select class="input select" data-action="pick" data-field="category" aria-label="Categoría">
              <option value="">Elegí una categoría</option>
              ${categories.map(c => `<option value="${esc(c)}" ${c === draft.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>`)}

          ${draft.category ? this.#step(2, 'Artículo', `
            <select class="input select" data-action="pick" data-field="itemId" aria-label="Artículo">
              <option value="">Elegí el artículo</option>
              ${itemsInCategory.map(i => `<option value="${i.id}" ${i.id === draft.itemId ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}
            </select>
            ${currentItem?.referencePrice != null ? `<span class="hint">Precio de referencia: <strong>${formatPrice(currentItem.referencePrice)}</strong></span>` : ''}`) : ''}

          ${currentItem ? this.#step(3, 'Talle', currentItem.sizes.length
            ? this.#chips('size', currentItem.sizes.map(z => ({ value: z, label: z })), draft.size, 'Talle')
            : '<p class="muted">Este artículo no tiene talles cargados. Avisale a un admin.</p>') : ''}

          ${draft.size ? this.#step(4, 'Estado', this.#chips('condition', conditions, draft.condition, 'Estado')) : ''}

          ${draft.condition ? `
            <label class="label sell-note"><span>Nota <span class="muted">(opcional, hasta ${noteMax} caracteres)</span></span>
              <textarea class="input textarea" name="note" rows="2" maxlength="${noteMax}"
                placeholder="Ej: tiene el nombre bordado, se usó un año"></textarea>
              <span class="hint note-count" data-max="${noteMax}">0 / ${noteMax}</span>
            </label>` : ''}

          <button class="btn btn-primary" type="submit" ${isComplete && busyId !== 'new' ? '' : 'disabled'}>
            ${busyId === 'new' ? 'Publicando…' : 'Publicar'}
          </button>
        </form>
      </details>`;
  }

  #step(n, label, body) {
    return `
      <div class="sell-step">
        <span class="sell-step-n" aria-hidden="true">${n}</span>
        <div class="step-body"><span class="label">${label}</span>${body}</div>
      </div>`;
  }

  #chips(field, options, selected, label) {
    return `
      <div class="pick-chips" role="group" aria-label="${label}">
        ${options.map(o => `
          <button type="button" class="filter-chip ${o.value === selected ? 'active' : ''}" data-action="pick"
                  data-field="${field}" data-value="${esc(o.value)}" aria-pressed="${o.value === selected}">${esc(o.label)}</button>`).join('')}
      </div>`;
  }

  // ---------- Mis publicaciones ----------
  #mine({ myGroups, openCount, busyId, conditionLabel }) {
    if (!myGroups.length) {
      return '<p class="muted pad">Todavía no publicaste uniformes.</p>';
    }
    return `
      <h2 class="section-title">Mis uniformes publicados</h2>
      <p class="muted uniform-summary">${openCount} ${openCount === 1 ? 'prenda disponible o reservada' : 'prendas disponibles o reservadas'}</p>
      ${myGroups.map(g => `
        <details class="panel fold" data-category="${esc(g.category)}" ${this.#closedCategories.has(g.category) ? '' : 'open'}>
          <summary class="panel-head">
            <h2><span class="fold-arrow" aria-hidden="true">▸</span>${esc(g.category)}</h2>
            <span class="muted">${g.offers.length} ${g.offers.length === 1 ? 'prenda' : 'prendas'}</span>
          </summary>
          <ul class="book-list">${g.offers.map(o => this.#row(o, busyId === o.id, conditionLabel)).join('')}</ul>
        </details>`).join('')}`;
  }

  #row(o, busy, conditionLabel) {
    const sold = o.status === 'sold';
    return `
      <li class="book-row sell-row ${sold ? '' : 'is-mine'}">
        <div class="book-main">
          <span class="book-info">
            <span class="book-title">👕 ${esc(o.item.name)}</span>
            <span class="book-tags">
              <span class="size-tag">Talle ${esc(o.size)}</span>
              <span class="tag ok">${esc(conditionLabel(o.condition))}</span>
            </span>
            ${o.note ? `<span class="book-byline sell-note-text">“${esc(o.note)}”</span>` : ''}
          </span>
        </div>
        <div class="sell-actions">
          <div class="segmented" role="group" aria-label="Estado de ${esc(o.item.name)} talle ${esc(o.size)}">
            ${STATUS_OPTIONS.map(s => `
              <button class="seg ${o.status === s.value ? 'on' : ''} ${s.value}" data-action="status"
                      data-id="${o.id}" data-status="${s.value}" ${busy ? 'disabled' : ''}>${s.label}</button>`).join('')}
          </div>
          <button class="link-btn inline small" data-action="remove" data-id="${o.id}" ${busy ? 'disabled' : ''}
                  aria-label="Quitar ${esc(o.item.name)} talle ${esc(o.size)}">Quitar</button>
        </div>
      </li>`;
  }

  // ---------- Eventos propios de la vista ----------
  #onToggle = (event) => {
    const el = event.target;
    if (!(el instanceof HTMLDetailsElement)) return;
    if (el.dataset.category !== undefined) {
      if (el.open) this.#closedCategories.delete(el.dataset.category);
      else this.#closedCategories.add(el.dataset.category);
    } else if (el.classList.contains('sell-form-box')) {
      this.#formOpen = el.open;
    }
  };

  #onInput = (event) => {
    if (event.target.name === 'note') this.#updateCounter(event.target);
  };

  #updateCounter(area) {
    const counter = this.root.querySelector('.note-count');
    if (counter) counter.textContent = `${area.value.length} / ${counter.dataset.max}`;
  }
}
