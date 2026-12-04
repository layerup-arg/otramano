import { Controller } from '../core/Controller.js';
import { JoinView } from '../views/JoinView.js';
import { SessionModel } from '../models/SessionModel.js';

/**
 * Ingreso del código de invitación: para entrar a la primera escuela
 * o para sumarse a otra (desde el menú de la escuela → "Cambiar escuela").
 */
export class JoinController extends Controller {
  /** @param {{ session: SessionModel }} deps */
  constructor({ session }) {
    super();
    this.session = session;
    this.busy = false;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new JoinView(container);

    this.view.onAction('join', ({ code }) => this.#join(code));
    this.view.onAction('logout', () => this.session.logout());

    this.listen(this.session, 'change', () => this.#show());
    this.#show();
  }

  #show() {
    if (this.busy) return;
    const { status, fullName } = this.session.state;
    if (status === SessionModel.STATUS.LOADING) return;
    if (status === SessionModel.STATUS.ANONYMOUS) { location.hash = '#/'; return; }
    this.view.render({ fullName, otherSchool: this.#otherSchool() });
  }

  #otherSchool() {
    return this.session.state.schools.length > 0;
  }

  async #join(code) {
    const { fullName } = this.session.state;
    const otherSchool = this.#otherSchool();
    this.busy = true;
    this.view.render({ fullName, code, busy: true, otherSchool });
    const result = await this.session.joinSchool(code);
    this.busy = false;
    if (!result.ok) { this.view.render({ fullName, code, error: result.error, otherSchool }); return; }
    location.hash = '#/';   // el inicio pide sede y WhatsApp si faltan
  }
}
