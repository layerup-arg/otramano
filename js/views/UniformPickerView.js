import { View } from '../core/View.js';
import { esc } from '../utils/html.js';
import { formatPrice } from '../utils/format.js';
import { priceNote } from './priceNote.js';
import { matchLink } from './matchLink.js';

/**
 * Base de las pantallas "Vendo uniformes" y "Compro uniformes".
 *
 *   [+ Publicar una prenda]          botón; al tocarlo se abre el formulario compacto:
 *       Categoría  [select]
 *       Artículo   [select]           aparece cuando hay categoría (+ precio de referencia)
 *       Talle      [10][12][14]…      grilla, aparece cuando hay artículo
 *       … campos extra de cada pantalla (Vendo: estado y comentario)
 *       [Guardar]                     al guardar, el formulario se limpia y se cierra
 *   ▾ Chomba (2)                     mis prendas, una sección colapsable por categoría
 *
 * Acciones que emite: 'open-form', 'close-form', 'pick' {field, value}, 'submit' {…campos del form}, 'remove' {id}.
 * Cada hija define `texts` y puede sumar campos con extraFields(s), contenido antes y después del botón con beforeSubmit(s) / afterSubmit(s)
 * y armar cada fila con row(entry, s).
 */
export class UniformPickerView extends View {
  /** Las categorías de "mis prendas" arrancan abiertas; se recuerda cuáles cerró la persona. */
  #closedCategories = new Set();

  constructor(root) {
    super(root);
    this.root.addEventListener('toggle', this.#onToggle, true);
  }

  destroy() {
    this.root.removeEventListener('toggle', this.#onToggle, true);
    super.destroy();
  }

  /**
   * Textos de cada pantalla.
   * @returns {{title: string, lead: string, open: string, formTitle: string, submit: string, busy: string,
   *            mineTitle: string, mineEmpty: string, unit: [string, string],
   *            matchLink?: {href, icon, label}}}  matchLink: link a sus coincidencias, al lado del título de la lista (ver matchLink.js)
   */
  get texts() {
    throw new Error(`${this.constructor.name}: faltan los textos`);
  }

  /** HTML de campos extra después del talle (por defecto, ninguno). */
  extraFields(_s) {
    return '';
  }

  /** HTML entre los campos y el botón de guardar (por defecto, nada). */
  beforeSubmit(_s) {
    return '';
  }

  /** HTML debajo del botón de guardar (por defecto, nada). */
  afterSubmit(_s) {
    return '';
  }

  /** Resumen debajo de "Mis …" (por defecto, nada). */
  mineSummary(_s) {
    return '';
  }

  /** @abstract Fila de una de mis prendas. */
  row(_entry, _s) {
    return '';
  }

  template(s) {
    const t = this.texts;
    return `
      <a class="back" href="#/">← Inicio</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">${t.title}</h1>
          <p class="page-lead">${t.lead}</p>
        </div>
      </div>
      ${s.error ? `<div class="alert" role="alert">${esc(s.error)}</div>` : ''}
      ${s.notice ? `<div class="notice" role="status">✓ ${esc(s.notice)}</div>` : ''}

      ${s.loading ? `<p class="muted pad">Cargando…</p>${priceNote()}` : `
        ${this.#form(s)}
        ${priceNote()}
        ${this.#mine(s)}`}`;
  }

  // ---------- Formulario ----------
  #form(s) {
    const { formOpen, categories, itemsInCategory, currentItem, draft, isComplete, busyId } = s;
    const t = this.texts;
    if (!categories.length) {
      return '<p class="muted pad">Tu escuela todavía no cargó uniformes. Cuando estén, los vas a ver acá.</p>';
    }
    if (!formOpen) {
      return `<button class="btn btn-primary publish-open" data-action="open-form">+ ${t.open}</button>`;
    }
    return `
      <section class="panel sell-form">
        <div class="sell-form-head">
          <h2>${t.formTitle}</h2>
          <button class="icon-btn" type="button" data-action="close-form" title="Cerrar" aria-label="Cerrar el formulario">✕</button>
        </div>
        <form class="uniform-sell" data-action="submit">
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
                ? this.options('size', currentItem.sizes.map(z => ({ value: z, label: z })), draft.size, 'size-grid')
                : '<p class="muted">Este artículo no tiene talles cargados. Avisale a un admin.</p>'}
            </div>` : ''}

          ${this.extraFields(s)}
          ${this.beforeSubmit(s)}

          <button class="btn btn-primary publish-btn" type="submit" ${isComplete && busyId !== 'new' ? '' : 'disabled'}>
            ${busyId === 'new' ? t.busy : t.submit}
          </button>
          ${this.afterSubmit(s)}
        </form>
      </section>`;
  }

  /** Botones de opción (talles en grilla, estados en una fila). */
  options(field, options, selected, css) {
    return `
      <div class="${css}" role="group">
        ${options.map(o => `
          <button type="button" class="opt ${o.value === selected ? 'on' : ''}" data-action="pick"
                  data-field="${field}" data-value="${esc(o.value)}" aria-pressed="${o.value === selected}">${esc(o.label)}</button>`).join('')}
      </div>`;
  }

  // ---------- Mis prendas ----------
  #mine(s) {
    const t = this.texts;
    if (!s.myGroups.length) return `<p class="muted pad">${t.mineEmpty}</p>`;
    const [one, many] = t.unit;
    return `
      <div class="mine-head">
        <h2 class="section-title">${t.mineTitle}</h2>
        ${t.matchLink ? matchLink(t.matchLink) : ''}
      </div>
      ${this.mineSummary(s)}
      ${s.myGroups.map(g => `
        <details class="panel fold" data-category="${esc(g.category)}" ${this.#closedCategories.has(g.category) ? '' : 'open'}>
          <summary class="panel-head">
            <h2><span class="fold-arrow" aria-hidden="true">▸</span>${esc(g.category)}</h2>
            <span class="muted">${g.entries.length} ${g.entries.length === 1 ? one : many}</span>
          </summary>
          <ul class="book-list">${g.entries.map(e => this.row(e, s)).join('')}</ul>
        </details>`).join('')}`;
  }

  /** Botón "Quitar" común a las filas. */
  removeButton(e, busy) {
    return `
      <button class="link-btn inline small" data-action="remove" data-id="${e.id}" ${busy ? 'disabled' : ''}
              aria-label="Quitar ${esc(e.item.name)} talle ${esc(e.size)}">Quitar</button>`;
  }

  #onToggle = (event) => {
    const el = event.target;
    if (!(el instanceof HTMLDetailsElement) || el.dataset.category === undefined) return;
    if (el.open) this.#closedCategories.delete(el.dataset.category);
    else this.#closedCategories.add(el.dataset.category);
  };
}
