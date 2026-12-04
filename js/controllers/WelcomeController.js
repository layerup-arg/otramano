import { Controller } from '../core/Controller.js';
import { WelcomeView } from '../views/WelcomeView.js';
import { SessionModel } from '../models/SessionModel.js';

/**
 * #/bienvenida: pide sede y WhatsApp la primera vez que se entra a una escuela.
 * Si ya están completos, vuelve al inicio.
 */
export class WelcomeController extends Controller {
  /** @param {{ session: SessionModel }} deps */
  constructor({ session }) {
    super();
    this.session = session;
    this.busy = false;
    this.error = null;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new WelcomeView(container);
    this.view.onAction('save', data => this.#save(data));
    this.listen(this.session, 'change', () => this.#show());
    this.#show();
  }

  #show() {
    const { STATUS } = SessionModel;
    const s = this.session.state;
    if (s.status === STATUS.LOADING) return;
    if (s.status !== STATUS.NEEDS_PROFILE) { location.hash = '#/'; return; }
    this.view.render({ ...s, busy: this.busy, error: this.error });
  }

  async #save({ campusId, phone }) {
    const hasCampuses = this.session.state.school.campuses.length > 0;
    this.busy = true;
    this.error = null;
    this.#show();
    const res = await this.session.saveProfile({ campusId: hasCampuses ? (campusId ?? '') : undefined, phone });
    this.busy = false;
    this.error = res.ok ? null : res.error;
    if (res.ok) location.hash = '#/';
    else this.#show();
  }
}
