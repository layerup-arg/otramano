import { esc } from '../utils/html.js';
import { UniformPickerView } from './UniformPickerView.js';
import { MATCH_LINKS } from './matchLink.js';

const STATUS_OPTIONS = [
  { value: 'available', label: 'Disponible' },
  { value: 'reserved', label: 'Reservado' },
  { value: 'sold', label: 'Vendido' },
];

/**
 * Pantalla "Vendo uniformes" (#/uniformes/vendo). El formulario y la lista vienen de UniformPickerView;
 * acá se suman el estado (Nuevo / Muy bien / Bien), el comentario opcional y Disponible / Reservado / Vendido.
 *
 * Acciones extra: 'show-note', 'status' {id, status}. ('submit' trae {note}.)
 */
export class UniformsSellView extends UniformPickerView {
  #noteOpen = false;   // "+ Agregar comentario" ya se tocó
  #noteMax = 255;

  constructor(root) {
    super(root);
    this.root.addEventListener('input', this.#onInput);
  }

  destroy() {
    this.root.removeEventListener('input', this.#onInput);
    super.destroy();
  }

  get texts() {
    return {
      title: 'Vendo uniformes',
      lead: 'Elegí la prenda, el talle y cómo está. Cada publicación es una prenda de un talle.',
      open: 'Publicar una prenda',
      formTitle: 'Publicar una prenda',
      submit: 'Publicar prenda',
      busy: 'Publicando…',
      mineTitle: 'Mis uniformes publicados',
      mineEmpty: 'Todavía no publicaste uniformes.',
      unit: ['prenda', 'prendas'],
      matchLink: MATCH_LINKS.uniformes.vendo,
    };
  }

  /** Conserva el comentario aunque la pantalla se redibuje al elegir otro paso. */
  render(data) {
    const note = this.root.querySelector('textarea[name="note"]')?.value ?? '';
    super.render(data);
    const area = this.root.querySelector('textarea[name="note"]');
    if (area && note) { area.value = note; this.#updateCounter(area); }
  }

  template(s) {
    this.#noteMax = s.noteMax ?? this.#noteMax;
    if (!s.formOpen) this.#noteOpen = false;
    return super.template(s);
  }

  extraFields({ draft, conditions }) {
    return `
      ${draft.size ? `
        <div class="field">
          <span class="label">Estado</span>
          ${this.options('condition', conditions, draft.condition, 'condition-grid')}
        </div>` : ''}
      ${draft.condition ? (this.#noteOpen ? this.#noteField() : `
        <button type="button" class="link-btn inline add-note" data-action="show-note">+ Agregar comentario (opcional)</button>`) : ''}`;
  }

  /** Muestra el campo de comentario (estado solo de la vista: no cambia datos). */
  showNote() {
    this.#noteOpen = true;
    const btn = this.root.querySelector('.add-note');
    if (!btn) return;
    btn.outerHTML = this.#noteField();
    this.root.querySelector('textarea[name="note"]')?.focus();
  }

  #noteField() {
    return `
      <label class="label"><span>Comentario <span class="muted">(opcional)</span></span>
        <textarea class="input textarea note-input" name="note" rows="2" maxlength="${this.#noteMax}"
          placeholder="Ej: tiene el nombre bordado, se usó un año"></textarea>
        <span class="hint note-count" data-max="${this.#noteMax}">0 / ${this.#noteMax}</span>
      </label>`;
  }

  mineSummary({ openCount }) {
    return `<p class="muted uniform-summary">${openCount} ${openCount === 1 ? 'prenda disponible o reservada' : 'prendas disponibles o reservadas'}</p>`;
  }

  row(o, { busyId, conditionLabel }) {
    const busy = busyId === o.id;
    return `
      <li class="book-row sell-row ${o.status === 'sold' ? '' : 'is-mine'}">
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
          ${this.removeButton(o, busy)}
        </div>
      </li>`;
  }

  #onInput = (event) => {
    if (event.target.name === 'note') this.#updateCounter(event.target);
  };

  #updateCounter(area) {
    const counter = this.root.querySelector('.note-count');
    if (counter) counter.textContent = `${area.value.length} / ${counter.dataset.max}`;
  }
}
