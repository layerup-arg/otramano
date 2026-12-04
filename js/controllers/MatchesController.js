import { Controller } from '../core/Controller.js';
import { MatchesView } from '../views/MatchesView.js';
import { SessionModel } from '../models/SessionModel.js';

/**
 * Pantalla completa de coincidencias:
 *   #/coincidencias/tienen     → quién tiene mis libros
 *   #/coincidencias/necesitan  → quién necesita mis libros
 * Se entra desde las secciones del inicio ("Ver más" o tocando una persona).
 */
export class MatchesController extends Controller {
  /**
   * @param {object} deps
   * @param {SessionModel} deps.session
   * @param {import('../models/MatchesModel.js').MatchesModel} deps.matches  modelo del sentido elegido
   */
  constructor({ session, matches }) {
    super();
    this.session = session;
    this.matches = matches;
    this.started = false;
    this.scrollToOpen = false;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new MatchesView(container);
    this.view.onAction('filter', ({ value }) => this.matches.setFilter(value));
    this.view.onAction('toggle', ({ id }) => { this.scrollToOpen = false; this.matches.toggle(id); });
    this.view.onAction('contact', ({ id }) => this.#contact(id));
    this.listen(this.matches, 'change', () => this.#render());
    this.listen(this.session, 'change', () => this.#start());
    this.#start();
  }

  async #start() {
    const { status, user, school, campus } = this.session.state;
    if (status === SessionModel.STATUS.LOADING || this.started) return;
    if (status !== SessionModel.STATUS.READY) { location.hash = '#/'; return; }
    this.started = true;
    const openId = this.matches.takePendingOpen();
    this.#render();
    await this.matches.load({
      userId: user.id, schoolId: school.id, campusId: campus?.id ?? null, campuses: school.campuses, openId,
    });
    if (openId) { this.scrollToOpen = true; this.#render(); this.scrollToOpen = false; }
  }

  /**
   * Abre WhatsApp en una pestaña nueva. La pestaña se abre YA (dentro del click) para que
   * el navegador no la bloquee, y se le pone la dirección cuando llega el número.
   */
  async #contact(personId) {
    const tab = window.open('', '_blank');
    const { fullName, school, campus } = this.session.state;
    const link = await this.matches.contact(personId, { myName: fullName, schoolName: school?.name, campusName: campus?.name });
    if (!link) { tab?.close(); return; }
    if (tab) tab.location.href = link;
    else location.href = link;
  }

  #render() {
    if (!this.started) return;
    const m = this.matches;
    this.view.render({
      ...m.state,
      mode: m.mode,
      visiblePeople: m.visiblePeople,
      countByCampus: m.countByCampus,
      scrollToOpen: this.scrollToOpen,
    });
  }
}
