import { View } from '../core/View.js';
import { esc } from '../utils/html.js';
import { campusChoices, phoneField } from './profileFields.js';

/**
 * Bienvenida a la escuela: se completa una sola vez (sede + WhatsApp).
 * Después se cambia desde el menú de la escuela.
 * Acciones que emite: 'save' {campusId, phone}
 */
export class WelcomeView extends View {
  template({ fullName, school, whatsapp, busy = false, error = null }) {
    const firstName = esc(String(fullName || '').split(' ')[0]);
    const hasCampuses = school.campuses.length > 0;
    return `
      <section class="card narrow welcome">
        <div class="step-ico i1 big">👋</div>
        <h1 class="card-title">¡Hola, ${firstName}!</h1>
        <p class="card-text">Antes de empezar en <strong>${esc(school.name)}</strong> necesitamos dos datos. Te los pedimos una sola vez.</p>

        <form data-action="save" class="form" autocomplete="on">
          ${error ? `<div class="alert" role="alert">${esc(error)}</div>` : ''}
          ${hasCampuses ? `
            <fieldset class="fieldset">
              <legend class="label">¿Cuál es tu sede?</legend>
              ${campusChoices(school.campuses, school.campusId)}
            </fieldset>` : ''}
          <div class="fieldset">
            ${phoneField(whatsapp, { id: 'welcome-phone' })}
          </div>
          <button class="btn btn-primary block" type="submit" ${busy ? 'disabled' : ''}>
            ${busy ? 'Guardando…' : 'Listo, empezar'}
          </button>
        </form>
        <p class="muted small center">Podés cambiarlos cuando quieras tocando el nombre de la escuela, arriba a la derecha.</p>
      </section>`;
  }
}
