import { Model } from '../core/Model.js';
import { compareBooks } from '../utils/language.js';

/**
 * Mis conversaciones con otras personas de la escuela.
 *
 * Cada conversación tiene un comprador y un vendedor. Yo veo:
 *   role       'buyer' (le compro) o 'seller' (le vendo)
 *   other      { id, name } la otra persona
 *   books      [{ ...libro, mine: 'pending'|'done', theirs: 'pending'|'done' }]
 *              mine   = lo que marqué yo (compré / vendí)
 *              theirs = lo que marcó la otra persona (solo informativo)
 *   closedAt   cuándo cerré MI lado (null = abierta para mí) · otherClosedAt: el lado del otro
 *
 * Abiertas → "Conversaciones iniciadas" · Cerradas (por mí) → "Conversaciones finalizadas".
 */
export class ConversationsModel extends Model {
  /**
   * @param {object} deps
   * @param {import('../repositories/ConversationRepository.js').ConversationRepository} deps.conversationRepo
   * @param {import('../repositories/CatalogRepository.js').CatalogRepository} deps.catalogRepo
   */
  constructor({ conversationRepo, catalogRepo }) {
    super({
      loading: true,
      error: null,
      notice: null,
      list: [],
      gradeNames: {},
      busy: null,        // `${convId}:${bookId}` · `${convId}:all` · `${convId}:close` mientras se guarda
    });
    this.repo = conversationRepo;
    this.catalogRepo = catalogRepo;
    this.ctx = null;     // { userId, schoolId }
  }

  get open() {
    return this.state.list.filter(c => !c.closedAt);
  }

  get closed() {
    return this.state.list.filter(c => c.closedAt).sort((a, b) => b.closedAt.localeCompare(a.closedAt));
  }

  byId(id) {
    return this.state.list.find(c => c.id === Number(id)) ?? null;
  }

  // ---------- Carga ----------
  async load({ userId, schoolId }) {
    this.ctx = { userId, schoolId };
    this.setState({ loading: true, error: null });
    try {
      const [rows, grades] = await Promise.all([
        this.repo.getMine(schoolId),
        this.catalogRepo.getGrades(schoolId),
      ]);
      const order = Object.fromEntries(grades.map(g => [g.id, g.sort_order]));
      this.setState({
        list: rows.map(r => this.#normalize(r, userId, order)),
        gradeNames: Object.fromEntries(grades.map(g => [g.id, g.name])),
        loading: false,
      });
    } catch (err) {
      console.error('[ConversationsModel]', err);
      this.setState({ loading: false, error: err.message || 'No pudimos cargar tus conversaciones.' });
    }
  }

  async #reload() {
    if (this.ctx) await this.load(this.ctx);
  }

  // ---------- Acciones (solo cambian MI lado) ----------
  /** Lo compré / lo vendí (done = true) o deshacer (done = false). */
  async mark(convId, bookId, done) {
    await this.#run(`${convId}:${bookId}`, () => this.repo.mark(convId, bookId, done));
  }

  /** Compré todo / vendí todo. */
  async markAll(convId) {
    const conv = this.byId(convId);
    const n = conv?.books.filter(b => b.mine !== 'done').length ?? 0;
    await this.#run(`${convId}:all`, () => this.repo.markAll(convId, true),
      n ? `Marcaste ${n} ${n === 1 ? 'libro' : 'libros'}` : null);
  }

  /** Cierra mi lado: pasa a "Conversaciones finalizadas". Devuelve true si salió bien. */
  async close(convId) {
    return this.#run(`${convId}:close`, () => this.repo.close(convId), 'Conversación finalizada');
  }

  /** Datos para abrir el WhatsApp de la otra persona: { phone, text, name } o null. */
  async whatsapp(convId) {
    const conv = this.byId(convId);
    if (!conv) return null;
    try {
      const res = await this.repo.contact(convId);
      if (!res?.whatsapp) throw new Error(`${conv.other.name} no tiene un WhatsApp cargado.`);
      const first = s => (s || '').trim().split(/\s+/)[0];
      const pending = conv.books.filter(b => b.mine !== 'done');
      const list = (pending.length ? pending : conv.books)
        .map(b => `• ${b.title}${this.state.gradeNames[b.grade_id] ? ` (${this.state.gradeNames[b.grade_id]})` : ''}`);
      const text = [`¡Hola ${first(res.name || conv.other.name)}! Te escribo por los libros de OtraMano:`, '', ...list].join('\n');
      return { phone: res.whatsapp, text, name: res.name || conv.other.name };
    } catch (err) {
      this.setState({ error: err.message || 'No pudimos abrir el WhatsApp.' });
      return null;
    }
  }

  async #run(busy, fn, notice = null) {
    this.setState({ busy, error: null, notice: null });
    try {
      await fn();
      await this.#reload();
      this.setState({ notice });
      return true;
    } catch (err) {
      console.error('[ConversationsModel]', err);
      this.setState({ error: err.message || 'No pudimos guardar. Probá de nuevo.' });
      return false;
    } finally {
      this.setState({ busy: null });
    }
  }

  // ---------- interno ----------
  #normalize(r, userId, order) {
    const iAmBuyer = r.buyer_id === userId;
    const otherId = iAmBuyer ? r.seller_id : r.buyer_id;
    const otherName = (iAmBuyer ? r.seller?.full_name : r.buyer?.full_name) || 'Usuario';
    const done = s => (s === 'bought' || s === 'sold' ? 'done' : 'pending');
    const books = (r.books ?? [])
      .filter(b => b.book)
      .map(b => ({
        ...b.book,
        mine: done(iAmBuyer ? b.buyer_status : b.seller_status),
        theirs: done(iAmBuyer ? b.seller_status : b.buyer_status),
      }))
      .sort((a, b) => ((order[a.grade_id] ?? 0) - (order[b.grade_id] ?? 0)) || compareBooks(a, b));
    return {
      id: r.id,
      role: iAmBuyer ? 'buyer' : 'seller',
      other: { id: otherId, name: otherName },
      books,
      doneCount: books.filter(b => b.mine === 'done').length,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      closedAt: iAmBuyer ? r.buyer_closed_at : r.seller_closed_at,
      otherClosedAt: iAmBuyer ? r.seller_closed_at : r.buyer_closed_at,
    };
  }
}
