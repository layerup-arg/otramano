import { Controller } from '../core/Controller.js';
import { MatchesView } from '../views/MatchesView.js';
import { SessionModel } from '../models/SessionModel.js';
import { prepareWhatsapp } from '../utils/whatsapp.js';

/**
 * Pantalla completa de coincidencias, para cualquier categoría:
 *   #/coincidencias/tienen               → quién tiene mis libros
 *   #/coincidencias/necesitan            → quién necesita mis libros
 *   #/uniformes/coincidencias/tienen     → quién tiene mis uniformes (con UniformMatchesView)
 *   #/uniformes/coincidencias/necesitan  → quién necesita mis uniformes
 * Se entra desde el inicio ("Ver más" o tocando una persona) o desde los links de Compro / Vendo.
 */
export class MatchesController extends Controller {
  /**
   * @param {object} deps
   * @param {SessionModel} deps.session
   * @param {import('../models/BaseMatchesModel.js').BaseMatchesModel} deps.matches  modelo del sentido elegido
   * @param {typeof MatchesView} [deps.ViewClass]  vista de la categoría (por defecto, la de libros)
   */
  constructor({ session, matches, ViewClass = MatchesView }) {
    super();
    this.ViewClass = ViewClass;
    this.session = session;
    this.matches = matches;
    this.started = false;
    this.scrollToOpen = false;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new this.ViewClass(container);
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

  /** Pide el número y abre el chat (ver utils/whatsapp.js: en celular no abre pestañas en blanco). */
  async #contact(personId) {
    const wa = prepareWhatsapp();   // dentro del click
    const { fullName, school, campus } = this.session.state;
    const chat = await this.matches.contact(personId, { myName: fullName, schoolName: school?.name, campusName: campus?.name });
    if (!chat) { wa.cancel(); return; }
    wa.go(chat.phone, chat.text, { name: chat.name });
  }

  #render() {
    if (!this.started) return;
    const m = this.matches;
    this.view.render({
      ...m.state,
      mode: m.mode,
      visiblePeople: m.visiblePeople,
      countByCampus: m.countByCampus,
      conditionLabel: v => m.conditionLabel?.(v) ?? v,
      scrollToOpen: this.scrollToOpen,
    });
  }
}
