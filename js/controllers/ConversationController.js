import { Controller } from '../core/Controller.js';
import { ConversationView } from '../views/ConversationView.js';
import { SessionModel } from '../models/SessionModel.js';
import { modal } from '../views/Modal.js';
import { prepareWhatsapp } from '../utils/whatsapp.js';
import { ROLE } from '../views/conversationCard.js';

/**
 * #/conversacion/:id — detalle de una conversación: marcar libros, cerrar, WhatsApp.
 * Todo cambia solo MI lado (las funciones de la base se encargan).
 */
export class ConversationController extends Controller {
  /**
   * @param {object} deps
   * @param {string} deps.id
   * @param {SessionModel} deps.session
   * @param {import('../models/ConversationsModel.js').ConversationsModel} deps.conversations
   */
  constructor({ id, session, conversations }) {
    super();
    this.id = Number(id);
    this.session = session;
    this.conversations = conversations;
    this.started = false;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new ConversationView(container);
    const m = this.conversations;

    this.view.onAction('mark', ({ book, done }) => m.mark(this.id, book, done === 'true'));
    this.view.onAction('mark-all', () => m.markAll(this.id));
    this.view.onAction('close', () => this.#close());
    this.view.onAction('whatsapp', () => this.#whatsapp());

    this.listen(m, 'change', () => this.#render());
    this.listen(this.session, 'change', () => this.#start());
    this.#start();
  }

  #start() {
    const { status, user, school } = this.session.state;
    if (status === SessionModel.STATUS.LOADING || this.started) return;
    if (status !== SessionModel.STATUS.READY) { location.hash = '#/'; return; }
    this.started = true;
    this.conversations.setState({ notice: null, error: null });
    this.conversations.load({ userId: user.id, schoolId: school.id });
    this.#render();
  }

  async #close() {
    const conv = this.conversations.byId(this.id);
    if (!conv) return;
    const r = ROLE[conv.role];
    const ignored = conv.books.length - conv.doneCount;
    const ok = await modal.confirm({
      title: `¿Cerrar la conversación con ${conv.other.name.split(' ')[0]}?`,
      message: `Marcaste ${conv.doneCount} de ${conv.books.length} libros como ${r.counted}.`
        + (ignored ? ` ${ignored === 1 ? 'El otro queda' : `Los otros ${ignored} quedan`} como ignorado${ignored === 1 ? '' : 's'}.` : '')
        + '\nVa a pasar a "Conversaciones finalizadas" y ya no se puede cambiar.',
      confirmLabel: 'Cerrar conversación',
    });
    if (ok && await this.conversations.close(this.id)) location.hash = '#/';
  }

  async #whatsapp() {
    const wa = prepareWhatsapp();   // dentro del click
    const chat = await this.conversations.whatsapp(this.id);
    if (!chat) { wa.cancel(); return; }
    wa.go(chat.phone, chat.text, { name: chat.name });
  }

  #render() {
    if (!this.started) return;
    const s = this.conversations.state;
    this.view.render({ ...s, conv: this.conversations.byId(this.id) });
  }
}
