import { View } from '../core/View.js';
import { esc } from '../utils/html.js';

/**
 * Esqueleto fijo de la página: header, zona central (#view) y footer.
 * Las pantallas se dibujan dentro de #view.
 * Acciones que emite: 'logout', 'school-menu'.
 * Con testBanner muestra un cartel arriba para no confundir el entorno de prueba con producción.
 */
export class LayoutView extends View {
  template({ appName, testBanner = false }) {
    return `
      ${testBanner ? '<div class="test-banner" role="note">🧪 Entorno de PRUEBA · copia de la app real: lo que hagas acá no afecta a las familias</div>' : ''}
      <header class="top">
        <a class="brand" href="#/" aria-label="${esc(appName)} inicio">
          <div class="brand-mark"><img src="img/logo.svg" alt=""></div>
          <div class="brand-name">Otra<span>Mano</span></div>
        </a>
        <div class="top-right">
          <a class="admin-btn" id="admin-btn" href="#/admin" title="Administrar grados, libros y miembros" aria-label="Administrar" hidden>🛠️</a>
          <div id="school-area"></div>
          <div id="user-area"></div>
        </div>
      </header>

      <main id="view"></main>

      <footer>
        ${esc(appName)} · hecho con 💛 por
        <a href="https://layerup-arg.myshopify.com/" target="_blank" rel="noopener">LayerUp</a>
        · <a href="privacidad.html">Privacidad</a>
        · <a href="terminos.html">Términos</a>
      </footer>`;
  }

  /** Zona donde el Router monta cada pantalla. */
  get outlet() {
    return this.root.querySelector('#view');
  }

  /**
   * Nombre de la escuela (y sede). Si clickable, es un botón que abre el menú de la escuela.
   * @param {{name?: string, campus?: string, clickable?: boolean}} info
   */
  setSchool({ name, campus, clickable = false }) {
    const area = this.root.querySelector('#school-area');
    if (!name) { area.innerHTML = ''; return; }   // sin escuela todavía (portada, código de invitación)
    const label = `${esc(name)}${campus ? ` <span class="chip-campus">· ${esc(campus)}</span>` : ''}`;
    area.innerHTML = clickable
      ? `<button class="school-chip" type="button" data-action="school-menu" aria-haspopup="dialog"
                 title="Cambiar escuela, sede y datos de contacto">${label} <span aria-hidden="true">▾</span></button>`
      : `<div class="school-chip">${label}</div>`;
  }

  /** Muestra el ícono de Administrar solo a los admins. */
  setAdmin(isAdmin) {
    this.root.querySelector('#admin-btn').hidden = !isAdmin;
  }

  /** @param {{fullName: string}|null} user */
  setUser(user) {
    const area = this.root.querySelector('#user-area');
    if (!user) { area.innerHTML = ''; return; }
    const initial = esc((user.fullName || '?').trim().charAt(0).toUpperCase());
    area.innerHTML = `
      <button class="avatar" data-action="logout" title="Salir (${esc(user.fullName)})" aria-label="Cerrar sesión">
        ${initial}
      </button>`;
  }
}
