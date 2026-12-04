import { modal } from '../views/Modal.js';
import { esc } from '../utils/html.js';
import { formatArPhone } from '../utils/phone.js';
import { campusChoices, phoneField } from '../views/profileFields.js';
import { SessionModel } from '../models/SessionModel.js';

/**
 * Menú que se abre al tocar el nombre de la escuela (arriba a la derecha):
 *   · Cambiar escuela   → elegir entre mis escuelas o sumarme a otra con un código
 *   · Cambiar sede
 *   · Datos de contacto → WhatsApp
 * Todo en ventanas propias de la app (sin popups del navegador).
 */
export class SchoolMenuController {
  /** @param {{ session: SessionModel }} deps */
  constructor({ session }) {
    this.session = session;
  }

  /** Abre el menú principal. */
  open() {
    const { status, school, campus, whatsapp } = this.session.state;
    if (status !== SessionModel.STATUS.READY) return;

    const hasCampuses = school.campuses.length > 0;
    modal.open({
      title: school.name,
      body: `
        <div class="menu-summary">
          ${hasCampuses ? `<div><span>Sede</span><strong>${esc(campus?.name ?? '—')}</strong></div>` : ''}
          <div><span>WhatsApp</span><strong>${esc(whatsapp ? formatArPhone(whatsapp) : '—')}</strong></div>
        </div>
        <div class="menu-list">
          ${this.#item('school', '🏫', 'Cambiar escuela', this.session.state.schools.length > 1 ? 'Pasar a otra de tus escuelas o sumarte a una nueva' : 'Sumarte a otra escuela con un código')}
          ${hasCampuses ? this.#item('campus', '📍', 'Cambiar sede', `Hoy: ${campus?.name ?? 'sin elegir'}`) : ''}
          ${this.#item('contact', '📱', 'Datos de contacto', 'Tu WhatsApp para que te escriban')}
        </div>`,
      onAction: name => {
        if (name === 'school') this.#openSchool();
        if (name === 'campus') this.#openCampus();
        if (name === 'contact') this.#openContact();
      },
    });
  }

  #item(action, icon, title, sub) {
    return `
      <button class="menu-item" type="button" data-action="${action}">
        <span class="mi-ico" aria-hidden="true">${icon}</span>
        <span><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>
        <span class="mi-go" aria-hidden="true">›</span>
      </button>`;
  }

  #actions(saveLabel) {
    return `
      <div class="modal-actions">
        <button class="btn btn-light" type="button" data-action="back">← Volver</button>
        <button class="btn btn-primary" type="submit" data-busy-label="Guardando…">${esc(saveLabel)}</button>
      </div>`;
  }

  // ---------- Cambiar escuela ----------
  #openSchool() {
    const { schools, school } = this.session.state;
    const several = schools.length > 1;
    modal.open({
      title: 'Cambiar escuela',
      body: `
        ${several ? `
          <form data-action="save-school" class="form">
            <div class="choice-list" role="radiogroup" aria-label="Escuela">
              ${schools.map(s => `
                <label class="choice">
                  <input type="radio" name="schoolId" value="${esc(s.id)}" ${s.id === school.id ? 'checked' : ''}>
                  <span>${esc(s.name)}${s.role === 'admin' ? '<small>Sos admin</small>' : ''}</span>
                </label>`).join('')}
            </div>
            ${this.#actions('Cambiar')}
          </form>` : `
          <p class="modal-text">Hoy estás solo en <strong>${esc(school.name)}</strong>. Si tenés hijos en otra escuela, sumate con su código de invitación.</p>`}
        <button class="menu-item subtle" type="button" data-action="join">
          <span class="mi-ico" aria-hidden="true">🔑</span>
          <span><strong>Sumarme a otra escuela</strong><small>Con el código de invitación</small></span>
          <span class="mi-go" aria-hidden="true">›</span>
        </button>
        ${several ? '' : '<div class="modal-actions"><button class="btn btn-light" type="button" data-action="back">← Volver</button></div>'}`,
      onAction: (name, data) => {
        if (name === 'back') this.open();
        if (name === 'join') { modal.close(); location.hash = '#/unirme'; }
        if (name === 'save-school') {
          if (data.schoolId !== school.id) {
            this.session.selectSchool(data.schoolId);
            location.hash = '#/';
          }
          modal.close();
        }
      },
    });
  }

  // ---------- Cambiar sede ----------
  #openCampus() {
    const { school } = this.session.state;
    modal.open({
      title: 'Tu sede',
      body: `
        <form data-action="save" class="form">
          <p class="modal-text">¿En qué sede de ${esc(school.name)} están tus hijos?</p>
          ${campusChoices(school.campuses, school.campusId)}
          ${this.#actions('Guardar')}
        </form>`,
      onAction: (name, data) => {
        if (name === 'back') this.open();
        if (name === 'save') this.#save({ campusId: data.campusId ?? '' });
      },
    });
  }

  // ---------- Datos de contacto ----------
  #openContact() {
    modal.open({
      title: 'Datos de contacto',
      body: `
        <form data-action="save" class="form">
          ${phoneField(this.session.state.whatsapp, { id: 'menu-phone' })}
          ${this.#actions('Guardar')}
        </form>`,
      onAction: (name, data) => {
        if (name === 'back') this.open();
        if (name === 'save') this.#save({ phone: data.phone });
      },
    });
  }

  async #save(data) {
    modal.showError(null);
    modal.setBusy(true);
    const res = await this.session.saveProfile(data);
    if (!res.ok) {
      modal.setBusy(false);
      modal.showError(res.error);
      return;
    }
    this.open();   // vuelve al menú con los datos nuevos
  }
}
