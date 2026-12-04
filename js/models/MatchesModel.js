import { Model } from '../core/Model.js';
import { whatsappLink } from '../utils/phone.js';
import { compareBooks } from '../utils/language.js';

/** Todas las sedes (valor del filtro). */
export const ALL = 'all';

/**
 * Coincidencias entre usuarios de la misma escuela, en dos sentidos:
 *
 *   MatchesModel.MODE.HAVE  "Quién tiene mis libros"     → personas que VENDEN libros que yo busco
 *   MatchesModel.MODE.NEED  "Quién necesita mis libros"  → personas que BUSCAN libros que yo vendo
 *
 * Cada persona viene ordenada por cantidad de coincidencias y se puede filtrar por sede.
 * Por defecto se muestra mi sede; si en mi sede no hay nadie, todas.
 */
export class MatchesModel extends Model {
  static MODE = Object.freeze({ HAVE: 'tienen', NEED: 'necesitan' });

  /**
   * @param {object} deps
   * @param {'tienen'|'necesitan'} deps.mode
   * @param {import('../repositories/CatalogRepository.js').CatalogRepository} deps.catalogRepo
   * @param {import('../repositories/WantRepository.js').WantRepository} deps.wantRepo
   * @param {import('../repositories/OfferRepository.js').OfferRepository} deps.offerRepo
   * @param {import('../repositories/SchoolRepository.js').SchoolRepository} deps.schoolRepo
   */
  constructor({ mode, catalogRepo, wantRepo, offerRepo, schoolRepo }) {
    super({
      loading: true,
      error: null,
      gradeNames: {},     // { gradeId: '3° grado' }
      campuses: [],       // sedes de la escuela [{ id, name }]
      myCampusId: null,
      myBooks: [],        // HAVE: libros que busco · NEED: libros que vendo (con offerId)
      people: [],         // todas las personas que coinciden (ver #buildPeople)
      filter: ALL,        // id de sede o ALL
      openId: null,       // persona con el panel abierto
      contactingId: null,
    });
    this.mode = mode;
    this.catalogRepo = catalogRepo;
    this.wantRepo = wantRepo;
    this.offerRepo = offerRepo;
    this.schoolRepo = schoolRepo;
    this.loadedFor = null;   // `${userId}|${schoolId}` de la última carga
  }

  get isHave() {
    return this.mode === MatchesModel.MODE.HAVE;
  }

  /** Personas que se ven con el filtro actual. */
  get visiblePeople() {
    return this.#filterBy(this.state.filter);
  }

  /** Cuántas personas hay en cada sede: { [campusId]: n, all: n } */
  get countByCampus() {
    const counts = { [ALL]: this.state.people.length };
    for (const p of this.state.people) if (p.campusId) counts[p.campusId] = (counts[p.campusId] ?? 0) + 1;
    return counts;
  }

  /**
   * Lo que muestra el inicio: las `n` primeras de mi sede, o de todas si en mi sede no hay.
   * @returns {{ people: object[], filter: string|number, total: number }}
   */
  preview(n = 2) {
    const filter = this.#defaultFilter();
    const list = this.#filterBy(filter);
    return { people: list.slice(0, n), filter, total: list.length };
  }

  // ---------- Carga ----------
  /**
   * @param {{userId: string, schoolId: string, campusId: number|null, campuses?: {id, name}[], openId?: string}} args
   *   campuses: sedes de la escuela · openId: abrir directamente el panel de esa persona (viniendo del inicio)
   */
  async load({ userId, schoolId, campusId, campuses = [], openId = null }) {
    this.setState({ loading: true, error: null, openId, myCampusId: campusId ?? null });
    try {
      const [grades, campusOf] = await Promise.all([
        this.catalogRepo.getGrades(schoolId),
        this.schoolRepo.getCampusByMember(schoolId),
      ]);
      const order = Object.fromEntries(grades.map(g => [g.id, g.sort_order]));
      const inSchool = book => book && book.active !== false && book.grade_id in order;
      const sortBooks = (a, b) => (order[a.grade_id] - order[b.grade_id]) || compareBooks(a, b);

      const { myBooks, rows } = this.isHave
        ? await this.#loadHave(userId, inSchool)
        : await this.#loadNeed(userId, inSchool);

      myBooks.sort(sortBooks);
      const people = this.#buildPeople(rows.filter(r => inSchool(r.book)), myBooks, sortBooks)
        .map(p => ({ ...p, campusId: campusOf[p.id]?.id ?? null, campus: campusOf[p.id]?.name ?? null }));

      this.loadedFor = `${userId}|${schoolId}`;
      this.setState({
        gradeNames: Object.fromEntries(grades.map(g => [g.id, g.name])),
        campuses,
        myBooks,
        people,
        loading: false,
      });
      // Filtro por defecto: mi sede si hay alguien; si no, todas.
      // Si vengo a abrir a una persona puntual, el filtro tiene que incluirla.
      let filter = this.#defaultFilter();
      if (openId && !this.#filterBy(filter).some(p => p.id === openId)) filter = ALL;
      this.setState({ filter });
    } catch (err) {
      console.error('[MatchesModel]', err);
      this.setState({ loading: false, error: err.message || 'No pudimos cargar las coincidencias.' });
    }
  }

  /** HAVE: mis búsquedas vs. lo que publican los demás. Devuelve filas { personId, name, book, offerId }. */
  async #loadHave(userId, inSchool) {
    const wants = await this.wantRepo.getMineWithBooks(userId);
    const myBooks = wants.map(w => w.book).filter(inSchool);
    const sellerIds = await this.offerRepo.getSellersOf(myBooks.map(b => b.id), userId);
    const offers = await this.offerRepo.getAvailableBySellers(sellerIds);
    return {
      myBooks,
      rows: offers.map(o => ({ personId: o.seller_id, name: o.seller?.full_name, book: o.book, offerId: o.id })),
    };
  }

  /** NEED: lo que yo publico vs. lo que buscan los demás. */
  async #loadNeed(userId, inSchool) {
    const offers = await this.offerRepo.getMyAvailableWithBooks(userId);
    const myBooks = offers.filter(o => inSchool(o.book)).map(o => ({ ...o.book, offerId: o.id }));
    const buyerIds = await this.wantRepo.getBuyersOf(myBooks.map(b => b.id), userId);
    const wants = await this.wantRepo.getByUsers(buyerIds);
    return {
      myBooks,
      rows: wants.map(w => ({ personId: w.user_id, name: w.user?.full_name, book: w.book, offerId: null })),
    };
  }

  // ---------- Acciones ----------
  /** El inicio pide abrir a una persona: la pantalla de detalle la abre al cargar. */
  requestOpen(personId) {
    this.pendingOpenId = personId;
  }

  /** Devuelve (y olvida) la persona pedida desde el inicio. */
  takePendingOpen() {
    const id = this.pendingOpenId ?? null;
    this.pendingOpenId = null;
    return id;
  }

  setFilter(value) {
    const filter = value === ALL ? ALL : Number(value);
    const keepOpen = this.#filterBy(filter).some(p => p.id === this.state.openId);
    this.setState({ filter, openId: keepOpen ? this.state.openId : null });
  }

  /** Abre el panel de una persona (o lo cierra si ya estaba abierto). */
  toggle(personId) {
    this.setState({ openId: this.state.openId === personId ? null : personId, error: null });
  }

  /**
   * "Iniciar contacto": registra el contacto y devuelve el link de WhatsApp con un saludo
   * y la lista de libros que coinciden.
   * @returns {Promise<string|null>} link a wa.me, o null si falló (queda el error en el estado)
   */
  async contact(personId, { myName, schoolName, campusName }) {
    const person = this.state.people.find(p => p.id === personId);
    if (!person) return null;
    this.setState({ contactingId: personId, error: null });
    try {
      // HAVE: las publicaciones son de la otra persona · NEED: son mías (offerId en myBooks)
      const offerIds = person.matches.map(b => b.offerId);
      const res = this.isHave
        ? await this.offerRepo.contactSeller(offerIds)
        : await this.offerRepo.contactBuyer(personId, offerIds);
      if (!res?.whatsapp) throw new Error(`${person.name} no tiene un WhatsApp cargado.`);
      const name = (this.isHave ? res.seller_name : res.buyer_name) || person.name;
      return whatsappLink(res.whatsapp, this.#message({ name, books: person.matches, myName, schoolName, campusName }));
    } catch (err) {
      console.error('[MatchesModel]', err);
      this.setState({ error: err.message || 'No pudimos iniciar el contacto.' });
      return null;
    } finally {
      this.setState({ contactingId: null });
    }
  }

  // ---------- interno ----------
  #message({ name, books, myName, schoolName, campusName }) {
    const first = s => (s || '').trim().split(/\s+/)[0];
    const { gradeNames } = this.state;
    const from = schoolName ? `, de ${schoolName}${campusName ? ` (sede ${campusName})` : ''}` : '';
    return [
      `¡Hola ${first(name)}! Soy ${first(myName)}${from}. 👋`,
      this.isHave
        ? 'Vi en PasaLibro que tenés estos libros que estoy buscando:'
        : 'Vi en PasaLibro que estás buscando estos libros, y yo los tengo:',
      '',
      ...books.map(b => `• ${b.title}${gradeNames[b.grade_id] ? ` (${gradeNames[b.grade_id]})` : ''}`),
      '',
      this.isHave ? '¿Siguen disponibles? ¡Gracias!' : '¿Te interesan? ¡Avisame!',
    ].join('\n');
  }

  #filterBy(filter) {
    return filter === ALL ? this.state.people : this.state.people.filter(p => p.campusId === filter);
  }

  #defaultFilter() {
    const { myCampusId } = this.state;
    return myCampusId && this.#filterBy(myCampusId).length ? myCampusId : ALL;
  }

  /**
   * Arma, por persona:
   *   { id, name, matches, missing, others, matchTotal }
   *   matches = de mis libros, los que coinciden · missing = de mis libros, los que no · others = sus otros libros
   * Ordenadas por más coincidencias; a igualdad, por mayor monto de referencia y luego por nombre.
   */
  #buildPeople(rows, myBooks, sortBooks) {
    const mine = new Map(myBooks.map(b => [b.id, b]));
    const byPerson = new Map();
    for (const r of rows) {
      if (!byPerson.has(r.personId)) {
        byPerson.set(r.personId, { id: r.personId, name: r.name || 'Usuario', books: new Map() });
      }
      // HAVE: la publicación es de la otra persona → su offerId. NEED: uso el mío (de myBooks).
      const offerId = this.isHave ? r.offerId : mine.get(r.book.id)?.offerId ?? null;
      byPerson.get(r.personId).books.set(r.book.id, { ...r.book, offerId });
    }

    return [...byPerson.values()]
      .map(p => {
        const books = [...p.books.values()];
        const matches = books.filter(b => mine.has(b.id)).sort(sortBooks);
        const others = books.filter(b => !mine.has(b.id)).sort(sortBooks);
        const has = new Set(matches.map(b => b.id));
        return {
          id: p.id,
          name: p.name,
          matches,
          missing: myBooks.filter(b => !has.has(b.id)),
          others,
          matchTotal: matches.reduce((sum, b) => sum + (Number(b.estimated_price) || 0), 0),
        };
      })
      .filter(p => p.matches.length)
      .sort((a, b) => (b.matches.length - a.matches.length) || (b.matchTotal - a.matchTotal) || a.name.localeCompare(b.name));
  }
}
