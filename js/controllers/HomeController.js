import { Controller } from '../core/Controller.js';
import { HomeView } from '../views/HomeView.js';
import { SessionModel } from '../models/SessionModel.js';
import { CATEGORIES, categoryById } from '../categories.js';
import { HomeMatchesModel } from '../models/HomeMatchesModel.js';

/**
 * Inicio y sus 3 secciones (#/, #/publica, #/busca, #/coordina; ver HomeView).
 * Sin sesión muestra la portada. Con sesión y escuela: el inicio (3 tarjetas) o la sección pedida.
 * Si la usuaria está logueada pero sin escuela, la manda a #/unirme;
 * si le falta la sede o el WhatsApp, a #/bienvenida.
 */
export class HomeController extends Controller {
  /**
   * @param {object} deps
   * @param {string|null} [deps.section]  'publica' | 'busca' | 'coordina' (null = inicio)
   * @param {SessionModel} deps.session
   * @param {import('../models/AppStatusModel.js').AppStatusModel} deps.status
   * @param {import('../models/HomeMatchesModel.js').HomeMatchesModel} deps.homeMatches  coincidencias de todas las categorías
   * @param {import('../models/ConversationsModel.js').ConversationsModel} deps.conversations
   */
  constructor({ section = null, session, status, homeMatches, conversations }) {
    super();
    this.section = section;
    this.conversations = conversations;
    this.session = session;
    this.status = status;
    this.homeMatches = homeMatches;
    this.loadedKey = null;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new HomeView(container);

    this.view.onAction('login', () => this.session.loginWithGoogle());
    this.view.onAction('shop', ({ category, mode }) => {
      location.hash = categoryById(category)?.routes[mode] ?? '#/';
    });
    this.view.onAction('match-tab', ({ mode, category }) => this.homeMatches.select(mode, category));
    this.view.onAction('open-match', ({ category, mode, id }) => {
      this.homeMatches.requestOpen(category, mode, id);
      location.hash = `${categoryById(category).routes.matches}/${mode}`;
    });

    this.listen(this.session, 'change', () => this.#render());
    this.listen(this.status, 'change', s => this.view.updateStatus(s));
    for (const m of this.homeMatches.all) this.listen(m, 'change', () => this.#render());
    this.listen(this.homeMatches, 'change', () => this.#render());
    this.listen(this.conversations, 'change', () => this.#render());
    this.#render();
  }

  #render() {
    const session = this.session.state;
    const { STATUS } = SessionModel;
    if (session.status === STATUS.NEEDS_SCHOOL) { location.hash = '#/unirme'; return; }
    if (session.status === STATUS.NEEDS_PROFILE) { location.hash = '#/bienvenida'; return; }
    if (session.status === STATUS.READY) this.#loadMatches(session);
    this.view.render({
      session,
      section: this.section,
      status: this.status.state,
      categories: CATEGORIES,
      matches: session.status === STATUS.READY ? HomeMatchesModel.MODES.map(mode => this.homeMatches.summary(mode)) : null,
      conversations: session.status === STATUS.READY && !this.conversations.state.loading
        ? { open: this.conversations.open, closed: this.conversations.closed }
        : null,
    });
  }

  /** Carga las coincidencias una vez por visita al inicio (y de nuevo si cambia escuela o sede). */
  #loadMatches({ user, school, campus }) {
    const key = `${user.id}|${school.id}|${campus?.id ?? ''}`;
    if (this.loadedKey === key) return;
    this.loadedKey = key;
    this.homeMatches.load({ userId: user.id, schoolId: school.id, campusId: campus?.id ?? null, campuses: school.campuses });
    this.conversations.load({ userId: user.id, schoolId: school.id });
  }
}
