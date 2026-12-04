import { esc } from '../utils/html.js';

/**
 * Ventana modal propia de la app (reemplaza confirm/alert/prompt del navegador).
 *
 * Uso:
 *   import { modal } from '../views/Modal.js';
 *
 *   // Confirmación:
 *   if (await modal.confirm({ title: '¿Borrar?', message: '…', confirmLabel: 'Borrar', danger: true })) { … }
 *
 *   // Ventana con contenido propio:
 *   modal.open({
 *     title: 'Tu sede',
 *     body: '<form data-action="save">…</form>',     // HTML; los data-action llegan a onAction
 *     onAction: (name, data) => { … },                 // data = {...dataset, ...campos del form}
 *   });
 *   modal.close();
 *
 * Se cierra con la ✕, con Escape o tocando afuera.
 */
class Modal {
  #root = null;
  #onAction = null;
  #onClose = null;
  #lastFocus = null;

  get isOpen() {
    return Boolean(this.#root?.classList.contains('open'));
  }

  /**
   * @param {object} opts
   * @param {string} opts.title
   * @param {string} opts.body        HTML del contenido
   * @param {string} [opts.size]      'sm' | 'md' (por defecto md)
   * @param {(name: string, data: object) => void} [opts.onAction]
   * @param {() => void} [opts.onClose]   se llama al cerrar por ✕ / Escape / afuera
   */
  open({ title, body, size = 'md', onAction = null, onClose = null }) {
    this.#ensureRoot();
    if (!this.isOpen) this.#lastFocus = document.activeElement;
    this.#onAction = onAction;
    this.#onClose = onClose;
    this.#root.innerHTML = `
      <div class="modal-backdrop" data-modal-close></div>
      <div class="modal-box ${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-head">
          <h2 id="modal-title">${esc(title)}</h2>
          <button class="modal-x" type="button" data-modal-close aria-label="Cerrar">✕</button>
        </div>
        <div class="modal-body">${body}</div>
      </div>`;
    this.#root.classList.add('open');
    document.body.classList.add('modal-open');
    const first = this.#root.querySelector('.modal-body [autofocus], .modal-body input:not([type=hidden]):not([type=radio]), .modal-body button');
    (first ?? this.#root.querySelector('.modal-x')).focus({ preventScroll: true });
  }

  /** Reemplaza solo el contenido (para mostrar "Guardando…" o un error sin parpadeo). */
  update(body) {
    const el = this.#root?.querySelector('.modal-body');
    if (el) el.innerHTML = body;
  }

  /** Muestra un error arriba del contenido. */
  showError(message) {
    const body = this.#root?.querySelector('.modal-body');
    if (!body) return;
    body.querySelector('.modal-error')?.remove();
    if (message) body.insertAdjacentHTML('afterbegin', `<div class="alert modal-error" role="alert">${esc(message)}</div>`);
  }

  /** Bloquea/desbloquea los botones mientras se guarda. */
  setBusy(busy, label) {
    this.#root?.querySelectorAll('.modal-body button, .modal-body input, .modal-body select').forEach(el => { el.disabled = busy; });
    const main = this.#root?.querySelector('.modal-body [data-busy-label]');
    if (main) {
      main.dataset.idleLabel ??= main.textContent;
      main.textContent = busy ? (label ?? main.dataset.busyLabel) : main.dataset.idleLabel;
    }
  }

  close() {
    if (!this.#root) return;
    this.#root.classList.remove('open');
    this.#root.innerHTML = '';
    document.body.classList.remove('modal-open');
    this.#onAction = null;
    this.#onClose = null;
    this.#lastFocus?.focus?.({ preventScroll: true });
  }

  /**
   * Confirmación con dos botones. Devuelve true si confirma.
   * @param {{title: string, message?: string, confirmLabel?: string, cancelLabel?: string, danger?: boolean}} opts
   * @returns {Promise<boolean>}
   */
  confirm({ title, message = '', confirmLabel = 'Aceptar', cancelLabel = 'Cancelar', danger = false }) {
    return new Promise(resolve => {
      let done = false;
      const finish = value => { if (done) return; done = true; this.close(); resolve(value); };
      this.open({
        title,
        size: 'sm',
        body: `
          ${message ? `<p class="modal-text">${esc(message).replace(/\n/g, '<br>')}</p>` : ''}
          <div class="modal-actions">
            <button class="btn btn-light" type="button" data-action="no">${esc(cancelLabel)}</button>
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-action="yes" autofocus>${esc(confirmLabel)}</button>
          </div>`,
        onAction: name => finish(name === 'yes'),
        onClose: () => finish(false),
      });
    });
  }

  // ---------- interno ----------
  #ensureRoot() {
    if (this.#root) return;
    this.#root = document.createElement('div');
    this.#root.className = 'modal-root';
    document.body.appendChild(this.#root);

    this.#root.addEventListener('click', e => {
      if (e.target.closest('[data-modal-close]')) { this.#dismiss(); return; }
      const el = e.target.closest('[data-action]');
      if (!el || el.tagName === 'FORM' || el.disabled) return;
      e.preventDefault();
      this.#onAction?.(el.dataset.action, { ...el.dataset });
    });
    this.#root.addEventListener('submit', e => {
      const form = e.target.closest('form[data-action]');
      if (!form) return;
      e.preventDefault();
      this.#onAction?.(form.dataset.action, { ...form.dataset, ...Object.fromEntries(new FormData(form)) });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && this.isOpen) this.#dismiss();
    });
  }

  #dismiss() {
    const onClose = this.#onClose;
    this.close();
    onClose?.();
  }
}

/** Una sola ventana para toda la app. */
export const modal = new Modal();
