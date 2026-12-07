import { Controller } from '../core/Controller.js';
import { HomeView } from '../views/HomeView.js';
import { SessionModel } from '../models/SessionModel.js';

/**
 * Pantalla de inicio: portada (sin sesión) o panel (con sesión y escuela).
 * El panel muestra, debajo de Compro / Vendo, las dos secciones de coincidencias.
 * Si la usuaria está logueada pero sin escuela, la manda a #/unirme;
 * si le falta la sede o el WhatsApp, a #/bienvenida.
 */
export class HomeController extends Controller {
  /** A dónde lleva cada botón Compro / Vendo del inicio. */
  static SHOP_ROUTES = Object.freeze({
    libros: { compro: '#/compro', vendo: '#/vendo' },
    uniformes: { compro: '#/uniformes/compro', vendo: '#/uniformes/vendo' },
  });

  /**
   * @param {object} deps
   * @param {SessionModel} deps.session
   * @param {import('../models/AppStatusModel.js').AppStatusModel} deps.status
   * @param {{tienen: import('../models/MatchesModel.js').MatchesModel, necesitan: import('../models/MatchesModel.js').MatchesModel}} deps.matches
   */
  constructor({ session, status, matches, conversations }) {
    super();
    this.conversations = conversations;
    this.session = session;
    this.status = status;
    this.matches = matches;
    this.loadedKey = null;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new HomeView(container);

    this.view.onAction('login', () => this.session.loginWithGoogle());
    this.view.onAction('shop', ({ category, mode }) => {
      location.hash = HomeController.SHOP_ROUTES[category]?.[mode] ?? '#/';
    });
    this.view.onAction('open-match', ({ mode, id }) => {
      this.matches[mode].requestOpen(id);
      location.hash = `#/coincidencias/${mode}`;
    });

    this.listen(this.session, 'change', () => this.#render());
    this.listen(this.status, 'change', s => this.view.updateStatus(s));
    for (const m of Object.values(this.matches)) this.listen(m, 'change', () => this.#render());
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
      status: this.status.state,
      matches: session.status === STATUS.READY ? this.#matchesData() : null,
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
    for (const m of Object.values(this.matches)) {
      m.load({ userId: user.id, schoolId: school.id, campusId: campus?.id ?? null, campuses: school.campuses });
    }
    this.conversations.load({ userId: user.id, schoolId: school.id });
  }

  #matchesData() {
    const data = {};
    for (const [mode, m] of Object.entries(this.matches)) {
      data[mode] = {
        loading: m.state.loading,
        error: m.state.error,
        myCount: m.state.myBooks.length,
        peopleCount: m.state.people.length,
        preview: m.preview(2),
      };
    }
    return data;
  }
}
