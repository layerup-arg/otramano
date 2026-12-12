import { Controller } from '../core/Controller.js';
import { View } from '../core/View.js';
import { SessionModel } from '../models/SessionModel.js';
import { conversationCard } from '../views/conversationCard.js';
import { esc } from '../utils/html.js';

/** Historial: todas mis conversaciones finalizadas. */
class FinishedListView extends View {
  template({ loading, error, closed }) {
    return `
      <a class="back" href="#/coordina">← Coordiná</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">Conversaciones finalizadas</h1>
          <p class="page-lead">Tu historial. Tocá una para ver qué compraste, vendiste o quedó sin concretar.</p>
        </div>
      </div>
      ${error ? `<div class="alert" role="alert">${esc(error)}</div>` : ''}
      ${loading && !closed.length ? '<p class="muted pad">Cargando…</p>'
        : !closed.length ? '<p class="hm-msg muted">Todavía no cerraste ninguna conversación.</p>'
        : `<div class="conv-list">${closed.map(conversationCard).join('')}</div>`}`;
  }
}

/** #/conversaciones/finalizadas */
export class ConversationsListController extends Controller {
  /**
   * @param {object} deps
   * @param {SessionModel} deps.session
   * @param {import('../models/ConversationsModel.js').ConversationsModel} deps.conversations
   */
  constructor({ session, conversations }) {
    super();
    this.session = session;
    this.conversations = conversations;
    this.started = false;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new FinishedListView(container);
    this.listen(this.conversations, 'change', () => this.#render());
    this.listen(this.session, 'change', () => this.#start());
    this.#start();
  }

  #start() {
    const { status, user, school } = this.session.state;
    if (status === SessionModel.STATUS.LOADING || this.started) return;
    if (status !== SessionModel.STATUS.READY) { location.hash = '#/'; return; }
    this.started = true;
    this.conversations.load({ userId: user.id, schoolId: school.id });
    this.#render();
  }

  #render() {
    if (!this.started) return;
    const s = this.conversations.state;
    this.view.render({ loading: s.loading, error: s.error, closed: this.conversations.closed });
  }
}
