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
 *   [+ Publicar una prenda]          botón; al tocarlo se abre el formulario compacto:
 *       Categoría  [select]
 *       Artículo   [select]           aparece cuando hay categoría (+ precio de referencia)
 *       Talle      [10][12][14]…      grilla, aparece cuando hay artículo
 *       Estado     [Nuevo][Muy bien][Bien]
 *       + Agregar comentario (opcional, 255)
 *       [Publicar prenda]             al publicar, se limpia y se cierra
 *   ▾ Chomba (2)                     mis publicaciones, una sección colapsable por categoría
 *
 * Acciones que emite:
 *   'open-form' / 'close-form'       abrir / cerrar el formulario
 *   'show-note'                      mostrar el campo de comentario
 *   'pick' {field, value}            elegir categoría / artículo (select) o talle / estado (botón)
 *   'publish' {note}
 *   'status' {id, status}            disponible / reservado / vendido
 *   'remove' {id}
 */
export class UniformsSellView extends View {
  #closedCategories = new Set();   // las categorías arrancan abiertas; se recuerda cuáles cerró
  #noteOpen = false;               // "+ Agregar comentario" ya se tocó
  #noteMax = 255;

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
    this.#noteMax = s.noteMax ?? this.#noteMax;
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
  /** Cerrado: un botón "Publicar una prenda". Abierto: el formulario compacto. */
  #form({ formOpen, categories, itemsInCategory, currentItem, draft, conditions, isComplete, busyId, noteMax }) {
    if (!categories.length) {
      return '<p class="muted pad">Tu escuela todavía no cargó uniformes. Cuando estén, vas a poder publicarlos acá.</p>';
    }
    if (!formOpen) {
      this.#noteOpen = false;
      return `<button class="btn btn-primary publish-open" data-action="open-form">+ Publicar una prenda</button>`;
    }
    return `
      <section class="panel sell-form">
        <div class="sell-form-head">
          <h2>Publicar una prenda</h2>
          <button class="icon-btn" type="button" data-action="close-form" title="Cerrar" aria-label="Cerrar el formulario">✕</button>
        </div>
        <form class="uniform-sell" data-action="publish">
          <label class="label">Categoría
            <select class="input select" data-action="pick" data-field="category">
              <option value="">Elegí una categoría</option>
              ${categories.map(c => `<option value="${esc(c)}" ${c === draft.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </label>

          ${draft.category ? `
            <label class="label">Artículo
              <select class="input select" data-action="pick" data-field="itemId">
                <option value="">Elegí el artículo</option>
                ${itemsInCategory.map(i => `<option value="${i.id}" ${i.id === draft.itemId ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}
              </select>
            </label>` : ''}

          ${currentItem?.referencePrice != null ? `
            <p class="ref-price">Precio de referencia: <strong>${formatPrice(currentItem.referencePrice)}</strong></p>` : ''}

          ${currentItem ? `
            <div class="field">
              <span class="label">Talle</span>
              ${currentItem.sizes.length
                ? this.#options('size', currentItem.sizes.map(z => ({ value: z, label: z })), draft.size, 'size-grid')
                : '<p class="muted">Este artículo no tiene talles cargados. Avisale a un admin.</p>'}
            </div>` : ''}

          ${draft.size ? `
            <div class="field">
              <span class="label">Estado</span>
              ${this.#options('condition', conditions, draft.condition, 'condition-grid')}
            </div>` : ''}

          ${draft.condition ? (this.#noteOpen ? `
            <label class="label"><span>Comentario <span class="muted">(opcional)</span></span>
              <textarea class="input textarea note-input" name="note" rows="2" maxlength="${noteMax}"
                placeholder="Ej: tiene el nombre bordado, se usó un año"></textarea>
              <span class="hint note-count" data-max="${noteMax}">0 / ${noteMax}</span>
            </label>` : `
            <button type="button" class="link-btn inline add-note" data-action="show-note">+ Agregar comentario (opcional)</button>`) : ''}

          <button class="btn btn-primary publish-btn" type="submit" ${isComplete && busyId !== 'new' ? '' : 'disabled'}>
            ${busyId === 'new' ? 'Publicando…' : 'Publicar prenda'}
          </button>
        </form>
      </section>`;
  }

  /** Botones de opción (talles en grilla, estados en una fila). */
  #options(field, options, selected, css) {
    return `
      <div class="${css}" role="group">
        ${options.map(o => `
          <button type="button" class="opt ${o.value === selected ? 'on' : ''}" data-action="pick"
                  data-field="${field}" data-value="${esc(o.value)}" aria-pressed="${o.value === selected}">${esc(o.label)}</button>`).join('')}
      </div>`;
  }

  /** Muestra el campo de comentario (estado solo de la vista: no cambia datos). */
  showNote() {
    this.#noteOpen = true;
    const btn = this.root.querySelector('.add-note');
    if (!btn) return;
    btn.outerHTML = `
      <label class="label"><span>Comentario <span class="muted">(opcional)</span></span>
        <textarea class="input textarea note-input" name="note" rows="2" maxlength="${this.#noteMax}"
          placeholder="Ej: tiene el nombre bordado, se usó un año"></textarea>
        <span class="hint note-count" data-max="${this.#noteMax}">0 / ${this.#noteMax}</span>
      </label>`;
    this.root.querySelector('textarea[name="note"]')?.focus();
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
