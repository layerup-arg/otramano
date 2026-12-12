import { Model } from '../core/Model.js';

/**
 * Base de "Vendo uniformes" y "Compro uniformes": el catálogo visible de la escuela, el formulario que se abre
 * con un botón y los pasos que se eligen en orden (categoría → artículo → talle → …), y "mis prendas" (lo que
 * publiqué o lo que busco) agrupadas por categoría.
 *
 * Cada hija define:
 *   static STEPS            pasos obligatorios, en orden (elegir uno borra los que siguen)
 *   loadMine(userId)        mis prendas (cada una con .item y .size)
 * y puede definir loadExtra({schoolId, userId, campusId}) → datos extra para el estado al cargar.
 */
export class UniformPickerModel extends Model {
  static STEPS = Object.freeze(['category', 'itemId', 'size']);

  constructor(extraState = {}) {
    super({
      schoolId: null,
      userId: null,
      items: [],        // catálogo visible de la escuela
      mine: [],         // mis prendas (publicadas o buscadas)
      draft: null,
      formOpen: false,  // el formulario se abre con un botón
      loading: true,
      busyId: null,     // prenda que se está cambiando ('new' = guardando el formulario)
      notice: null,
      error: null,
      ...extraState,
    });
    this.setState({ draft: this.emptyDraft() });
  }

  /** Pasos de esta pantalla (los de la clase hija). */
  get steps() {
    return this.constructor.STEPS;
  }

  emptyDraft() {
    return Object.fromEntries(this.steps.map(k => [k, null]));
  }

  // ---------- Lecturas ----------
  get categories() {
    return [...new Set(this.state.items.map(i => i.category))].sort((a, b) => a.localeCompare(b, 'es'));
  }

  /** Artículos de la categoría elegida, por nombre. */
  get itemsInCategory() {
    const { items, draft } = this.state;
    return items.filter(i => i.category === draft.category).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  get currentItem() {
    return this.state.items.find(i => i.id === this.state.draft.itemId) ?? null;
  }

  get isComplete() {
    return this.steps.every(k => this.state.draft[k] !== null);
  }

  /** Mis prendas agrupadas por categoría: [{ category, entries }], por nombre de artículo y talle. */
  get myGroups() {
    const withItem = this.state.mine.filter(e => e.item);
    const cats = [...new Set(withItem.map(e => e.item.category))].sort((a, b) => a.localeCompare(b, 'es'));
    return cats.map(category => ({
      category,
      entries: withItem
        .filter(e => e.item.category === category)
        .sort((a, b) => a.item.name.localeCompare(b.item.name, 'es') || a.size.localeCompare(b.size, 'es', { numeric: true })),
    }));
  }

  // ---------- Carga ----------
  /**
   * @param {object} p
   * @param {string} p.schoolId
   * @param {string} p.userId
   * @param {number|null} [p.campusId]  mi sede
   */
  async load({ schoolId, userId, campusId = null }) {
    // Cada vez que se entra a la pantalla, el formulario arranca cerrado y limpio (pedido de Lucho).
    this.setState({ schoolId, userId, loading: true, error: null, notice: null, formOpen: false, draft: this.emptyDraft() });
    try {
      const [items, mine, extra] = await Promise.all([
        this.uniformRepo.getActiveItems(schoolId),
        this.loadMine(userId),
        this.loadExtra({ schoolId, userId, campusId }),
      ]);
      this.setState({ ...extra, items, mine, loading: false });
    } catch (err) {
      this.fail(err);
    }
  }

  /** @abstract */
  loadMine(_userId) {
    throw new Error(`${this.constructor.name}: falta loadMine()`);
  }

  /** Datos extra de cada pantalla al cargar (por defecto, ninguno). */
  async loadExtra(_args) {
    return {};
  }

  async reloadMine() {
    this.setState({ mine: await this.loadMine(this.state.userId) });
  }

  // ---------- Formulario ----------
  openForm() {
    this.setState({ formOpen: true, notice: null, error: null });
  }

  /** Cierra el formulario y lo deja limpio. */
  closeForm() {
    this.setState({ formOpen: false, draft: this.emptyDraft(), error: null });
  }

  /**
   * Elige un paso y borra los que vienen después.
   * Tocar de nuevo la opción ya elegida (talle, estado) la desmarca (pedido de Lucho).
   */
  pick(field, value) {
    const at = this.steps.indexOf(field);
    if (at < 0) return;
    const draft = { ...this.state.draft };
    const next = field === 'itemId' ? (value ? Number(value) : null) : (value || null);
    draft[field] = next !== null && next === draft[field] ? null : next;
    this.steps.slice(at + 1).forEach(k => { draft[k] = null; });
    this.setState({ draft, error: null, notice: null });
  }

  /**
   * Guarda lo elegido con `save(item, draft)` y, si sale bien, limpia y cierra el formulario (pedido de Lucho).
   * @returns {Promise<boolean>}
   */
  async submit(save, incompleteMessage) {
    if (!this.isComplete) return this.error(incompleteMessage);
    const { draft } = this.state;
    const item = this.currentItem;
    this.setState({ busyId: 'new', error: null, notice: null });
    try {
      const notice = await save(item, draft);
      await this.reloadMine();
      this.setState({ busyId: null, formOpen: false, draft: this.emptyDraft(), notice });
      return true;
    } catch (err) {
      this.fail(err);
      return false;
    }
  }

  /** Corre un cambio sobre una de mis prendas (marca cuál está ocupada y recarga). */
  async change(id, action, notice = null) {
    this.setState({ busyId: Number(id), error: null, notice: null });
    try {
      await action();
      await this.reloadMine();
      this.setState({ busyId: null, notice });
    } catch (err) {
      this.fail(err);
    }
  }

  error(message) {
    this.setState({ error: message, notice: null });
    return false;
  }

  fail(err) {
    console.error(`[${this.constructor.name}]`, err);
    this.setState({ loading: false, busyId: null, error: err.message || 'Algo salió mal. Probá de nuevo.', notice: null });
  }
}
