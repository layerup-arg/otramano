import { esc } from '../utils/html.js';
import { formatArPhone } from '../utils/phone.js';

/**
 * Campos que se usan en la bienvenida y en el menú de la escuela,
 * para que se vean y se comporten igual en los dos lugares.
 */

/** Lista de sedes para elegir una. */
export function campusChoices(campuses, selectedId) {
  return `
    <div class="choice-list" role="radiogroup" aria-label="Sede">
      ${campuses.map(c => `
        <label class="choice">
          <input type="radio" name="campusId" value="${c.id}" ${c.id === selectedId ? 'checked' : ''} required>
          <span>${esc(c.name)}</span>
        </label>`).join('')}
    </div>`;
}

/** Campo de WhatsApp. */
export function phoneField(whatsapp, { id = 'phone' } = {}) {
  return `
    <label class="label" for="${id}">Tu WhatsApp</label>
    <input class="input" id="${id}" name="phone" type="tel" inputmode="tel" autocomplete="tel"
           placeholder="Ej: 11 2345 6789" value="${esc(whatsapp ? formatArPhone(whatsapp) : '')}" required>
    <small class="hint">Solo lo ve quien te contacta por un libro o una prenda. No se muestra en ningún listado.</small>`;
}
