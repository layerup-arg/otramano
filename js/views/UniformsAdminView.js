import { View } from '../core/View.js';
import { esc } from '../utils/html.js';
import { formatPrice } from '../utils/format.js';
import { adminNav } from './adminNav.js';

/**
 * Administrar › Uniformes: artículos de uniforme agrupados por categoría.
 *
 *   ▸ Agregar un artículo                    (arriba, colapsable)
 *   ▾ Diario                                 3 artículos   (cada categoría, colapsable)
 *   ┌──────────────────────────────────────────────┐
 *   │ Chomba                              $ 18.000 │
 *   │ [4] [6] [8] [10] [S] [M]        ✏️ 🙈 🗑️     │
 *   └──────────────────────────────────────────────┘
 *
 * Acciones que emite:
 *   'school' {value}                              cambiar de escuela (si administra más de una)
 *   'add-item' {category, name, sizes, price}     agregar un artículo
 *   'edit' {id} / 'cancel-edit'
 *   'save-item' {id, category, name, sizes, price}
 *   'toggle' {id}                                 ocultar / mostrar
 *   'delete' {id, name}
 */
export class UniformsAdminView extends View {
  /** Categorías abiertas por la persona (se recuerdan entre redibujos). */
  #openCategories = new Set();
  /** Formulario de alta abierto o cerrado; null = todavía no lo tocó (se abre solo si no hay artículos). */
  #addOpen = null;

  constructor(root) {
    super(root);
    // <details> avisa con 'toggle' (no burbujea): se escucha en captura para recordar qué quedó abierto.
    this.root.addEventListener('toggle', this.#onToggle, true);
  }

  destroy() {
    this.root.removeEventListener('toggle', this.#onToggle, true);
    super.destroy();
  }

  /** Conserva lo que se estaba escribiendo aunque la pantalla se redibuje. */
  render(data) {
    const drafts = this.#readDrafts();
    super.render(data);
    this.#restoreDrafts(drafts);
  }

  /** Abre una categoría (por ejemplo, la del artículo recién agregado). */
  openCategory(category) {
    this.#openCategories.add(category);
    const el = [...this.root.querySelectorAll('details[data-category]')].find(d => d.dataset.category === category);
    if (el) el.open = true;
  }

  #onToggle = (event) => {
    const el = event.target;
    if (!(el instanceof HTMLDetailsElement)) return;
    if (el.dataset.category !== undefined) {
      if (el.open) this.#openCategories.add(el.dataset.category);
      else this.#openCategories.delete(el.dataset.category);
    } else if (el.classList.contains('uniform-add-box')) {
      this.#addOpen = el.open;
    }
  };

  /** Vacía el formulario de alta. La categoría queda, porque se suelen cargar varios artículos seguidos. */
  clearAddForm() {
    this.root.querySelectorAll('.uniform-add [data-draft]:not([name="category"])').forEach(el => { el.value = ''; });
    this.root.querySelector('.uniform-add [name="name"]')?.focus();
  }

  template({ schools, schoolId, groups, categories, itemCount, hiddenCount, loading, editingId, notice, error }) {
    const school = schools.find(s => s.id === schoolId);
    return `
      <a class="back" href="#/">← Inicio</a>
      <div class="page-head">
        <h1 class="page-title">Administrar</h1>
        ${schools.length > 1 ? this.#schoolSelect(schools, schoolId) : `<p class="page-sub">${esc(school?.name ?? '')}</p>`}
      </div>
      ${adminNav('uniformes')}

      ${error ? `<div class="alert" role="alert">${esc(error)}</div>` : ''}
      ${notice ? `<div class="notice" role="status">✓ ${esc(notice)}</div>` : ''}

      ${this.#addForm(categories, itemCount, loading)}

      ${loading ? '<p class="muted pad">Cargando…</p>' : this.#groups(groups, editingId, itemCount, hiddenCount)}
      <datalist id="uniform-categories">
        ${categories.map(c => `<option value="${esc(c)}"></option>`).join('')}
      </datalist>`;
  }

  afterRender({ editingId }) {
    if (editingId) this.root.querySelector('.book-edit input[name="name"]')?.focus();
  }

  // ------------------------------------------------------------------
  #schoolSelect(schools, schoolId) {
    return `
      <select class="input select" data-action="school" aria-label="Escuela">
        ${schools.map(s => `<option value="${esc(s.id)}" ${s.id === schoolId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
      </select>`;
  }

  #groups(groups, editingId, itemCount, hiddenCount) {
    if (!groups.length) {
      return `<p class="muted pad">Todavía no hay artículos de uniforme. Cargá el primero arriba
        (por ejemplo: categoría <strong>Diario</strong>, artículo <strong>Chomba</strong>, talles <strong>4, 6, 8, 10, 12, S, M, L</strong>).</p>`;
    }
    const summary = `${itemCount} ${itemCount === 1 ? 'artículo' : 'artículos'} en ${groups.length} ${groups.length === 1 ? 'categoría' : 'categorías'}`
      + (hiddenCount ? ` · ${hiddenCount} ${hiddenCount === 1 ? 'oculto' : 'ocultos'}` : '');
    return `
      <p class="muted uniform-summary">${summary}</p>
      ${groups.map(g => {
        // Abierta si la persona la abrió o si tiene el artículo que se está editando.
        const open = this.#openCategories.has(g.category) || g.items.some(i => i.id === editingId);
        const hidden = g.items.filter(i => !i.active).length;
        return `
        <details class="panel fold" data-category="${esc(g.category)}" ${open ? 'open' : ''}>
          <summary class="panel-head">
            <h2><span class="fold-arrow" aria-hidden="true">▸</span>${esc(g.category)}</h2>
            <span class="muted">${g.items.length} ${g.items.length === 1 ? 'artículo' : 'artículos'}${hidden ? ` · ${hidden} ${hidden === 1 ? 'oculto' : 'ocultos'}` : ''}</span>
          </summary>
          <ul class="book-list">
            ${g.items.map(i => i.id === editingId ? this.#editRow(i) : this.#row(i)).join('')}
          </ul>
        </details>`;
      }).join('')}`;
  }

  #row(i) {
    return `
      <li class="book-row ${i.active ? '' : 'is-hidden'}">
        <div class="book-main">
          <span class="book-info">
            <span class="book-title">👕 ${esc(i.name)}</span>
            ${i.referencePrice !== null
              ? `<span class="book-price" title="Precio de referencia">${formatPrice(i.referencePrice)}</span>`
              : '<span class="book-price none">sin precio</span>'}
            <span class="book-tags">
              ${i.sizes.length
                ? i.sizes.map(s => `<span class="size-tag">${esc(s)}</span>`).join('')
                : '<span class="muted">sin talles cargados</span>'}
              ${i.active ? '' : '<span class="tag">oculto</span>'}
            </span>
          </span>
        </div>
        <div class="row-actions">
          <button class="icon-btn" data-action="edit" data-id="${i.id}" title="Editar" aria-label="Editar ${esc(i.name)}">✏️</button>
          <button class="icon-btn" data-action="toggle" data-id="${i.id}"
                  title="${i.active ? 'Ocultar a las familias' : 'Mostrar otra vez'}"
                  aria-label="${i.active ? 'Ocultar' : 'Mostrar'} ${esc(i.name)}">${i.active ? '🙈' : '👁️'}</button>
          <button class="icon-btn" data-action="delete" data-id="${i.id}" data-name="${esc(i.name)}"
                  title="Borrar" aria-label="Borrar ${esc(i.name)}">🗑️</button>
        </div>
      </li>`;
  }

  #editRow(i) {
    return `
      <li class="book-row editing">
        <form class="book-edit" data-action="save-item" data-id="${i.id}">
          ${this.#fields({ category: i.category, name: i.name, sizes: i.sizes.join(', '), price: i.referencePrice ?? '' })}
          <div class="edit-actions">
            <button class="btn btn-primary sm" type="submit">Guardar</button>
            <button class="btn btn-light sm" type="button" data-action="cancel-edit">Cancelar</button>
          </div>
        </form>
      </li>`;
  }

  #addForm(categories, itemCount, loading) {
    // La primera vez que hay datos: abierto solo si no hay artículos. Después, como lo deje la persona.
    if (this.#addOpen === null && !loading) this.#addOpen = itemCount === 0;
    const open = this.#addOpen ?? false;
    return `
      <details class="panel fold uniform-add-box" ${open ? 'open' : ''}>
        <summary class="panel-head"><h2><span class="fold-arrow" aria-hidden="true">▸</span>+ Agregar un artículo</h2></summary>
        <form class="form pad book-edit uniform-add" data-action="add-item">
          ${this.#fields({}, { draft: true, firstCategory: categories[0] })}
          <p class="hint">Talles separados por coma, en el orden en que querés que aparezcan (ej: <strong>4, 6, 8, 10, 12, 14, S, M, L, XL</strong>).
            El precio de referencia es opcional y les sirve a las familias para orientarse.
            Si la categoría ya existe, elegila de la lista para que el artículo quede en el mismo grupo.</p>
          <button class="btn btn-primary" type="submit">Agregar</button>
        </form>
      </details>`;
  }

  /** Campos comunes del alta y de la edición. */
  #fields({ category = '', name = '', sizes = '', price = '' }, { draft = false, firstCategory = '' } = {}) {
    const d = draft ? 'data-draft' : '';
    return `
      <div class="edit-grid">
        <label class="label">Categoría
          <input class="input" name="category" ${d} value="${esc(category)}" list="uniform-categories" autocomplete="off"
                 placeholder="${esc(firstCategory || 'Ej: Diario, Educación física')}" required>
        </label>
        <label class="label">Artículo
          <input class="input" name="name" ${d} value="${esc(name)}" placeholder="Ej: Chomba manga corta" required>
        </label>
      </div>
      <div class="edit-grid">
        <label class="label">Talles disponibles
          <input class="input" name="sizes" ${d} value="${esc(sizes)}" placeholder="Ej: 4, 6, 8, 10, S, M, L">
        </label>
        <label class="label">Precio de referencia
          <input class="input" name="price" ${d} value="${esc(String(price))}" inputmode="numeric" placeholder="Ej: 18000 (opcional)">
        </label>
      </div>`;
  }

  #readDrafts() {
    const drafts = {};
    this.root.querySelectorAll('[data-draft]').forEach(el => { drafts[el.name] = el.value; });
    return drafts;
  }

  #restoreDrafts(drafts) {
    this.root.querySelectorAll('[data-draft]').forEach(el => {
      if (drafts[el.name]) el.value = drafts[el.name];
    });
  }
}
