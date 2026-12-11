import { Model } from '../core/Model.js';
import { compareBooks } from '../utils/language.js';
import { UniformRepository } from '../repositories/UniformRepository.js';

/**
 * Mis conversaciones con otras personas de la escuela.
 *
 * Cada conversación tiene un comprador y un vendedor. Yo veo:
 *   role       'buyer' (le compro) o 'seller' (le vendo)
 *   other      { id, name } la otra persona
 *   items      lo que se habló: libros y prendas de uniforme, cada uno con
 *              { kind: 'book'|'uniform', key, mine: 'pending'|'done', theirs: 'pending'|'done', ...datos }
 *              mine   = lo que marqué yo (compré / vendí)
 *              theirs = lo que marcó la otra persona (solo informativo)
 *              libro:  key 'book:<id>'              + los datos del libro
 *              prenda: key 'uniform:<itemId>:<talle>' + { itemId, category, name, size, referencePrice }
 *   counts     { book: n, uniform: n } cuántos de cada tipo
 *   otherDone  { book: n, uniform: n } lo que la otra persona ya marcó como comprado / vendido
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
      busy: null,        // `${convId}:${key}` · `${convId}:all` · `${convId}:close` mientras se guarda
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
  /** Lo compré / lo vendí (done = true) o deshacer (done = false). `key`: la del libro o la prenda. */
  async mark(convId, key, done) {
    const item = this.byId(convId)?.items.find(i => i.key === key);
    if (!item) return;
    await this.#run(`${convId}:${key}`, () => (item.kind === 'uniform'
      ? this.repo.markUniform(convId, item.itemId, item.size, done)
      : this.repo.mark(convId, item.id, done)));
  }

  /** Compré todo / vendí todo. */
  async markAll(convId) {
    const conv = this.byId(convId);
    const pending = conv?.items.filter(i => i.mine !== 'done') ?? [];
    await this.#run(`${convId}:all`, () => this.repo.markAll(convId, true),
      pending.length ? `Marcaste ${ConversationsModel.describe(ConversationsModel.countKinds(pending))}` : null);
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
      const pending = conv.items.filter(i => i.mine !== 'done');
      const list = (pending.length ? pending : conv.items).map(i => `• ${this.#line(i)}`);
      const what = { book: 'los libros', uniform: 'los uniformes' }[ConversationsModel.onlyKind(conv.counts)] ?? 'lo que hablamos';
      const text = [`¡Hola ${first(res.name || conv.other.name)}! Te escribo por ${what} de OtraMano:`, '', ...list].join('\n');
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

  // ---------- Cantidades (las usan las vistas) ----------
  /** { book: n, uniform: n } de una lista de libros y prendas. */
  static countKinds(items) {
    const counts = { book: 0, uniform: 0 };
    for (const i of items) counts[i.kind] += 1;
    return counts;
  }

  /** 'book' o 'uniform' si hay de un solo tipo; null si hay de los dos (o nada). */
  static onlyKind(counts) {
    if (counts.book && !counts.uniform) return 'book';
    if (counts.uniform && !counts.book) return 'uniform';
    return null;
  }

  /** "2 libros", "1 prenda", "2 libros y 1 prenda". */
  static describe(counts) {
    const parts = [];
    if (counts.book) parts.push(`${counts.book} ${counts.book === 1 ? 'libro' : 'libros'}`);
    if (counts.uniform) parts.push(`${counts.uniform} ${counts.uniform === 1 ? 'prenda' : 'prendas'}`);
    return parts.join(' y ') || 'nada';
  }

  // ---------- interno ----------
  /** Renglón del mensaje de WhatsApp. */
  #line(i) {
    if (i.kind === 'uniform') return `${i.name} talle ${i.size}`;
    const grade = this.state.gradeNames[i.grade_id];
    return `${i.title}${grade ? ` (${grade})` : ''}`;
  }

  #normalize(r, userId, order) {
    const iAmBuyer = r.buyer_id === userId;
    const otherId = iAmBuyer ? r.seller_id : r.buyer_id;
    const otherName = (iAmBuyer ? r.seller?.full_name : r.buyer?.full_name) || 'Usuario';
    const done = s => (s === 'bought' || s === 'sold' ? 'done' : 'pending');
    const sides = x => ({
      mine: done(iAmBuyer ? x.buyer_status : x.seller_status),
      theirs: done(iAmBuyer ? x.seller_status : x.buyer_status),
    });
    const books = (r.books ?? [])
      .filter(b => b.book)
      .map(b => ({ ...b.book, kind: 'book', key: `book:${b.book.id}`, ...sides(b) }))
      .sort((a, b) => ((order[a.grade_id] ?? 0) - (order[b.grade_id] ?? 0)) || compareBooks(a, b));
    const uniforms = (r.uniforms ?? [])
      .filter(u => u.item)
      .map(u => {
        const item = UniformRepository.fromRow(u.item);
        return {
          kind: 'uniform', key: `uniform:${item.id}:${u.size}`, itemId: item.id, size: u.size,
          category: item.category, name: item.name, referencePrice: item.referencePrice,
          sizeIndex: item.sizes.indexOf(u.size), ...sides(u),
        };
      })
      .sort((a, b) => a.category.localeCompare(b.category, 'es') || a.name.localeCompare(b.name, 'es') || a.sizeIndex - b.sizeIndex);
    const items = [...books, ...uniforms];
    return {
      id: r.id,
      role: iAmBuyer ? 'buyer' : 'seller',
      other: { id: otherId, name: otherName },
      items,
      counts: ConversationsModel.countKinds(items),
      doneCount: items.filter(i => i.mine === 'done').length,
      otherDone: ConversationsModel.countKinds(items.filter(i => i.theirs === 'done')),   // lo que marcó la otra persona
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      closedAt: iAmBuyer ? r.buyer_closed_at : r.seller_closed_at,
      otherClosedAt: iAmBuyer ? r.seller_closed_at : r.buyer_closed_at,
    };
  }
}
