import { Model } from '../core/Model.js';
import { UniformOfferRepository } from '../repositories/UniformOfferRepository.js';

const { CONDITION, STATUS } = UniformOfferRepository;

/**
 * "Vendo uniformes": publicar prendas eligiendo, en orden, categoría → artículo → talle → estado
 * (todos obligatorios) + una nota libre opcional; y manejar mis publicaciones.
 *
 * Regla: cada publicación es UNA prenda de UN talle. Para vender dos talles, se publican dos.
 */
export class UniformsSellModel extends Model {
  /** Estados de la prenda, en el orden en que se muestran. */
  static CONDITIONS = Object.freeze([
    { value: CONDITION.NEW, label: 'Nuevo' },
    { value: CONDITION.VERY_GOOD, label: 'Muy bien' },
    { value: CONDITION.GOOD, label: 'Bien' },
  ]);
  static NOTE_MAX = 255;
  /** Orden de los pasos: elegir uno borra lo que viene después. */
  static STEPS = Object.freeze(['category', 'itemId', 'size', 'condition']);

  /**
   * @param {object} deps
   * @param {import('../repositories/UniformRepository.js').UniformRepository} deps.uniformRepo
   * @param {UniformOfferRepository} deps.offerRepo
   */
  constructor({ uniformRepo, offerRepo }) {
    super({
      schoolId: null,
      userId: null,
      items: [],        // catálogo visible de la escuela
      offers: [],       // mis publicaciones
      draft: UniformsSellModel.#emptyDraft(),
      formOpen: false,  // el formulario se abre con el botón "Publicar una prenda"
      loading: true,
      busyId: null,     // publicación que se está cambiando ('new' = publicando)
      notice: null,
      error: null,
    });
    this.uniformRepo = uniformRepo;
    this.offerRepo = offerRepo;
  }

  static #emptyDraft() {
    return { category: null, itemId: null, size: null, condition: null };
  }

  static conditionLabel(value) {
    return UniformsSellModel.CONDITIONS.find(c => c.value === value)?.label ?? value;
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
    return UniformsSellModel.STEPS.every(k => this.state.draft[k] !== null);
  }

  /** Publicaciones abiertas (no vendidas). */
  get openCount() {
    return this.state.offers.filter(o => o.status !== STATUS.SOLD).length;
  }

  /** Mis publicaciones agrupadas por categoría: [{ category, offers }], artículos por nombre y talle. */
  get myGroups() {
    const withItem = this.state.offers.filter(o => o.item);
    const cats = [...new Set(withItem.map(o => o.item.category))].sort((a, b) => a.localeCompare(b, 'es'));
    return cats.map(category => ({
      category,
      offers: withItem
        .filter(o => o.item.category === category)
        .sort((a, b) => a.item.name.localeCompare(b.item.name, 'es') || a.size.localeCompare(b.size, 'es', { numeric: true })),
    }));
  }

  // ---------- Carga ----------
  async load({ schoolId, userId }) {
    this.setState({ schoolId, userId, loading: true, error: null, notice: null });
    try {
      const [items, offers] = await Promise.all([
        this.uniformRepo.getActiveItems(schoolId),
        this.offerRepo.getMine(userId),
      ]);
      this.setState({ items, offers, loading: false });
    } catch (err) {
      this.#fail(err);
    }
  }

  async #reloadOffers() {
    const offers = await this.offerRepo.getMine(this.state.userId);
    this.setState({ offers });
  }

  // ---------- Formulario ----------
  openForm() {
    this.setState({ formOpen: true, notice: null, error: null });
  }

  /** Cierra el formulario y lo deja limpio. */
  closeForm() {
    this.setState({ formOpen: false, draft: UniformsSellModel.#emptyDraft(), error: null });
  }

  /** Elige un paso (categoría, artículo, talle o estado) y borra los que vienen después. */
  pick(field, value) {
    const steps = UniformsSellModel.STEPS;
    const at = steps.indexOf(field);
    if (at < 0) return;
    const draft = { ...this.state.draft };
    draft[field] = field === 'itemId' ? (value ? Number(value) : null) : (value || null);
    steps.slice(at + 1).forEach(k => { draft[k] = null; });
    this.setState({ draft, error: null, notice: null });
  }

  /** @returns {Promise<boolean>} true si se publicó (para limpiar la nota) */
  async publish(note) {
    const { draft } = this.state;
    if (!this.isComplete) return this.#error('Elegí categoría, artículo, talle y estado.');
    const cleanNote = String(note ?? '').trim();
    if (cleanNote.length > UniformsSellModel.NOTE_MAX) {
      return this.#error(`La nota puede tener hasta ${UniformsSellModel.NOTE_MAX} caracteres.`);
    }
    const item = this.currentItem;
    this.setState({ busyId: 'new', error: null, notice: null });
    try {
      await this.offerRepo.add({ itemId: item.id, size: draft.size, condition: draft.condition, note: cleanNote || null });
      await this.#reloadOffers();
      // Pedido de Lucho: después de publicar, el formulario se limpia y se cierra.
      this.setState({
        busyId: null,
        formOpen: false,
        draft: UniformsSellModel.#emptyDraft(),
        notice: `Publicaste ${item.name}, talle ${draft.size}`,
      });
      return true;
    } catch (err) {
      this.#fail(err);
      return false;
    }
  }

  // ---------- Mis publicaciones ----------
  async setStatus(id, status) {
    if (!Object.values(STATUS).includes(status)) return;
    this.setState({ busyId: Number(id), error: null, notice: null });
    try {
      await this.offerRepo.setStatus(id, status);
      await this.#reloadOffers();
      this.setState({ busyId: null });
    } catch (err) {
      this.#fail(err);
    }
  }

  async remove(id) {
    this.setState({ busyId: Number(id), error: null, notice: null });
    try {
      await this.offerRepo.remove(id);
      await this.#reloadOffers();
      this.setState({ busyId: null, notice: 'Publicación quitada' });
    } catch (err) {
      this.#fail(err);
    }
  }

  #error(message) {
    this.setState({ error: message, notice: null });
    return false;
  }

  #fail(err) {
    console.error('[UniformsSellModel]', err);
    this.setState({ loading: false, busyId: null, error: err.message || 'Algo salió mal. Probá de nuevo.', notice: null });
  }
}
