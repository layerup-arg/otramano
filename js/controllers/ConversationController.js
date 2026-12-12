import { Controller } from '../core/Controller.js';
import { ConversationView } from '../views/ConversationView.js';
import { SessionModel } from '../models/SessionModel.js';
import { modal } from '../views/Modal.js';
import { prepareWhatsapp } from '../utils/whatsapp.js';
import { ROLE } from '../views/conversationCard.js';
import { MATCH_TEXTS_BY_CATEGORY } from '../views/matchTexts.js';

/**
 * #/conversacion/:id — detalle de una conversación: marcar libros, cerrar, WhatsApp.
 * Todo cambia solo MI lado (las funciones de la base se encargan).
 * Abajo, plegado, el resto de lo de la otra persona: lo de mi lista que no tiene y lo otro que vende
 * (o busca, si le vendo). Sale de los modelos de coincidencias de cada categoría.
 */
export class ConversationController extends Controller {
  /**
   * @param {object} deps
   * @param {string} deps.id
   * @param {SessionModel} deps.session
   * @param {import('../models/ConversationsModel.js').ConversationsModel} deps.conversations
   * @param {Object<string, Object<string, import('../models/BaseMatchesModel.js').BaseMatchesModel>>} deps.matchModels
   *        coincidencias por categoría y sentido: { libros: { tienen, necesitan }, uniformes: {…} }
   */
  constructor({ id, session, conversations, matchModels = {} }) {
    super();
    this.matchModels = matchModels;
    this.matchesLoaded = false;
    this.id = Number(id);
    this.session = session;
    this.conversations = conversations;
    this.started = false;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new ConversationView(container);
    const m = this.conversations;

    this.view.onAction('mark', ({ key, done }) => m.mark(this.id, key, done === 'true'));
    this.view.onAction('mark-all', () => m.markAll(this.id));
    this.view.onAction('close', () => this.#close());
    this.view.onAction('whatsapp', () => this.#whatsapp());

    this.listen(m, 'change', () => this.#render());
    for (const byMode of Object.values(this.matchModels)) {
      for (const model of Object.values(byMode)) this.listen(model, 'change', () => this.#render());
    }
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
    const n = conv.items.length;
    const ignored = n - conv.doneCount;
    const ok = await modal.confirm({
      title: `¿Cerrar la conversación con ${conv.other.name.split(' ')[0]}?`,
      message: `Marcaste ${conv.doneCount} de ${n} como ${r.counted}.`
        + (ignored ? ` ${ignored === 1 ? 'El otro queda' : `Los otros ${ignored} quedan`} como ignorado${ignored === 1 ? '' : 's'}.` : '')
        + '\nVa a pasar a "Conversaciones finalizadas" y ya no se puede cambiar.',
      confirmLabel: 'Cerrar conversación',
    });
    if (ok && await this.conversations.close(this.id)) location.hash = '#/coordina';
  }

  async #whatsapp() {
    const wa = prepareWhatsapp();   // dentro del click
    const chat = await this.conversations.whatsapp(this.id);
    if (!chat) { wa.cancel(); return; }
    wa.go(chat.phone, chat.text, { name: chat.name });
  }

  /** Modelos de coincidencias del sentido de esta conversación (le compro → 'tienen'; le vendo → 'necesitan'). */
  #modelsFor(conv) {
    const mode = conv.role === 'buyer' ? 'tienen' : 'necesitan';
    return Object.entries(this.matchModels).map(([category, byMode]) => ({ category, mode, model: byMode[mode] }))
      .filter(x => x.model);
  }

  /** Carga (una vez) las coincidencias, para mostrar el resto de lo de la otra persona. */
  #loadMatches(conv) {
    if (this.matchesLoaded || conv.closedAt) return;
    this.matchesLoaded = true;
    const { user, school, campus } = this.session.state;
    const key = `${user.id}|${school.id}`;
    for (const { model } of this.#modelsFor(conv)) {
      if (model.loadedFor === key && !model.state.loading) continue;
      model.load({ userId: user.id, schoolId: school.id, campusId: campus?.id ?? null, campuses: school.campuses });
    }
  }

  /**
   * Lo que no coincide, por categoría: [{ kind, texts, missing, others }].
   * Se saca lo que ya está en la conversación (eso se ve arriba).
   */
  #more(conv) {
    if (!conv || conv.closedAt) return [];
    const inConv = new Set(conv.items.map(i => (i.kind === 'uniform' ? `uniform:${i.itemId}|${i.size}` : `book:${i.id}`)));
    return this.#modelsFor(conv).map(({ category, mode, model }) => {
      const kind = category === 'uniformes' ? 'uniform' : 'book';
      const person = model.state.people.find(p => p.id === conv.other.id);
      const out = e => !inConv.has(`${kind}:${e.key}`);
      return {
        kind,
        texts: MATCH_TEXTS_BY_CATEGORY[category]?.[mode],
        missing: (person?.missing ?? []).filter(out),
        others: (person?.others ?? []).filter(out),
        conditionLabel: v => model.conditionLabel?.(v) ?? v,
      };
    }).filter(x => x.texts && (x.missing.length || x.others.length));
  }

  #render() {
    if (!this.started) return;
    const s = this.conversations.state;
    const conv = this.conversations.byId(this.id);
    if (conv) this.#loadMatches(conv);
    this.view.render({ ...s, conv, more: this.#more(conv) });
  }
}
