import { Model } from '../core/Model.js';

/** Todas las sedes (valor del filtro). */
export const ALL = 'all';

/**
 * Base de las coincidencias entre usuarios de la misma escuela, para cualquier tipo de artículo
 * (libros, uniformes, …), en dos sentidos:
 *
 *   MODE.HAVE  "Quién tiene tus …"     → personas que VENDEN lo que yo busco
 *   MODE.NEED  "Quién necesita tus …"  → personas que BUSCAN lo que yo vendo
 *
 * Cada persona viene ordenada por cantidad de coincidencias y se puede filtrar por sede.
 * Por defecto se muestra mi sede; si en mi sede no hay nadie, todas.
 *
 * Las subclases dicen qué es "un artículo" implementando:
 *   fetch({userId, schoolId})        → { mine, rows, extra }
 *        mine: mis artículos (con `key`; en NEED, también `offerId` de mi publicación)
 *        rows: [{ personId, name, entry, offerId }] lo de las otras personas (entry con `key`)
 *        extra: datos sueltos para el estado (opcional)
 *   compare(a, b)                    orden de los artículos
 *   priceOf(entry)                   precio de referencia (para desempatar)
 *   contactRequest(personId, offerIds) → { name, whatsapp }
 *   itemLine(entry)                  renglón del mensaje de WhatsApp
 *   messageIntro                     { have, need } frase antes de la lista
 */
export class BaseMatchesModel extends Model {
  static MODE = Object.freeze({ HAVE: 'tienen', NEED: 'necesitan' });

  /**
   * @param {object} deps
   * @param {'tienen'|'necesitan'} deps.mode
   * @param {import('../repositories/SchoolRepository.js').SchoolRepository} deps.schoolRepo
   * @param {object} [extraState]  estado propio de la subclase (valores iniciales)
   */
  constructor({ mode, schoolRepo }, extraState = {}) {
    super({
      loading: true,
      error: null,
      campuses: [],       // sedes de la escuela [{ id, name }]
      myCampusId: null,
      mine: [],           // HAVE: lo que busco · NEED: lo que vendo (con offerId)
      people: [],         // todas las personas que coinciden (ver #buildPeople)
      filter: ALL,        // id de sede o ALL
      openId: null,       // persona con el panel abierto
      contactingId: null,
      ...extraState,
    });
    this.mode = mode;
    this.schoolRepo = schoolRepo;
    this.loadedFor = null;   // `${userId}|${schoolId}` de la última carga
  }

  get isHave() {
    return this.mode === BaseMatchesModel.MODE.HAVE;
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
      const [{ mine, rows, extra = {} }, campusOf] = await Promise.all([
        this.fetch({ userId, schoolId }),
        this.schoolRepo.getCampusByMember(schoolId),
      ]);
      mine.sort((a, b) => this.compare(a, b));
      const people = this.#buildPeople(rows, mine)
        .map(p => ({ ...p, campusId: campusOf[p.id]?.id ?? null, campus: campusOf[p.id]?.name ?? null }));

      this.loadedFor = `${userId}|${schoolId}`;
      this.setState({ ...extra, campuses, mine, people, loading: false });
      // Filtro por defecto: mi sede si hay alguien; si no, todas.
      // Si vengo a abrir a una persona puntual, el filtro tiene que incluirla.
      let filter = this.#defaultFilter();
      if (openId && !this.#filterBy(filter).some(p => p.id === openId)) filter = ALL;
      this.setState({ filter });
    } catch (err) {
      console.error(`[${this.constructor.name}]`, err);
      this.setState({ loading: false, error: err.message || 'No pudimos cargar las coincidencias.' });
    }
  }

  // ---------- Para las subclases ----------
  /* eslint-disable no-unused-vars */
  async fetch({ userId, schoolId }) { throw new Error('fetch() sin implementar'); }
  compare(a, b) { return 0; }
  priceOf(entry) { return 0; }
  async contactRequest(personId, offerIds) { throw new Error('contactRequest() sin implementar'); }
  itemLine(entry) { return String(entry.key); }
  get messageIntro() { return { have: 'Vi en OtraMano que tenés esto que estoy buscando:', need: 'Vi en OtraMano que estás buscando esto, y yo lo tengo:' }; }
  /* eslint-enable no-unused-vars */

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
   * y la lista de lo que coincide.
   * @returns {Promise<{phone: string, text: string, name: string}|null>} datos del chat, o null si falló (queda el error en el estado)
   */
  async contact(personId, { myName, schoolName, campusName }) {
    const person = this.state.people.find(p => p.id === personId);
    if (!person) return null;
    this.setState({ contactingId: personId, error: null });
    try {
      // HAVE: las publicaciones son de la otra persona · NEED: son mías (offerId en mine)
      const res = await this.contactRequest(personId, person.matches.map(e => e.offerId));
      if (!res?.whatsapp) throw new Error(`${person.name} no tiene un WhatsApp cargado.`);
      const name = res.name || person.name;
      return { phone: res.whatsapp, name, text: this.#message({ name, entries: person.matches, myName, schoolName, campusName }) };
    } catch (err) {
      console.error(`[${this.constructor.name}]`, err);
      this.setState({ error: err.message || 'No pudimos iniciar el contacto.' });
      return null;
    } finally {
      this.setState({ contactingId: null });
    }
  }

  // ---------- interno ----------
  #message({ name, entries, myName, schoolName, campusName }) {
    const first = s => (s || '').trim().split(/\s+/)[0];
    const from = schoolName ? `, de ${schoolName}${campusName ? ` (sede ${campusName})` : ''}` : '';
    return [
      `¡Hola ${first(name)}! Soy ${first(myName)}${from}. 👋`,
      this.isHave ? this.messageIntro.have : this.messageIntro.need,
      '',
      ...entries.map(e => `• ${this.itemLine(e)}`),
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
   *   matches = de lo mío, lo que coincide · missing = de lo mío, lo que no · others = sus otros artículos
   * Ordenadas por más coincidencias; a igualdad, por mayor monto de referencia y luego por nombre.
   */
  #buildPeople(rows, mine) {
    const myByKey = new Map(mine.map(e => [e.key, e]));
    const cmp = (a, b) => this.compare(a, b);
    const byPerson = new Map();
    for (const r of rows) {
      if (!byPerson.has(r.personId)) {
        byPerson.set(r.personId, { id: r.personId, name: r.name || 'Usuario', entries: new Map() });
      }
      const entries = byPerson.get(r.personId).entries;
      if (entries.has(r.entry.key)) continue;   // misma prenda/libro repetido: alcanza con uno
      // HAVE: la publicación es de la otra persona → su offerId. NEED: uso el mío (de mine).
      const offerId = this.isHave ? r.offerId : myByKey.get(r.entry.key)?.offerId ?? null;
      entries.set(r.entry.key, { ...r.entry, offerId });
    }

    return [...byPerson.values()]
      .map(p => {
        const all = [...p.entries.values()];
        const matches = all.filter(e => myByKey.has(e.key)).sort(cmp);
        const others = all.filter(e => !myByKey.has(e.key)).sort(cmp);
        const has = new Set(matches.map(e => e.key));
        return {
          id: p.id,
          name: p.name,
          matches,
          missing: mine.filter(e => !has.has(e.key)),
          others,
          matchTotal: matches.reduce((sum, e) => sum + (Number(this.priceOf(e)) || 0), 0),
        };
      })
      .filter(p => p.matches.length)
      .sort((a, b) => (b.matches.length - a.matches.length) || (b.matchTotal - a.matchTotal) || a.name.localeCompare(b.name));
  }
}
