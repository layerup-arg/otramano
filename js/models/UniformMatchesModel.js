import { BaseMatchesModel } from './BaseMatchesModel.js';
import { UniformsSellModel } from './UniformsSellModel.js';
import { UniformOfferRepository } from '../repositories/UniformOfferRepository.js';

/**
 * Coincidencias de UNIFORMES (ver BaseMatchesModel):
 *   HAVE  "Quién tiene tus uniformes"     → mis búsquedas (uniform_wants) vs. lo que publican los demás
 *   NEED  "Quién necesita tus uniformes"  → mis publicaciones disponibles vs. lo que buscan los demás
 *
 * Coinciden la misma prenda y el mismo talle: key = `${itemId}|${size}`.
 * Cada artículo de la lista: { key, itemId, category, name, size, referencePrice, condition?, offerId? }
 * Solo cuentan los artículos visibles del catálogo de la escuela.
 */
export class UniformMatchesModel extends BaseMatchesModel {
  /**
   * @param {object} deps
   * @param {'tienen'|'necesitan'} deps.mode
   * @param {import('../repositories/UniformRepository.js').UniformRepository} deps.uniformRepo
   * @param {import('../repositories/UniformOfferRepository.js').UniformOfferRepository} deps.offerRepo
   * @param {import('../repositories/UniformWantRepository.js').UniformWantRepository} deps.wantRepo
   * @param {import('../repositories/SchoolRepository.js').SchoolRepository} deps.schoolRepo
   */
  constructor({ mode, uniformRepo, offerRepo, wantRepo, schoolRepo }) {
    super({ mode, schoolRepo });
    this.uniformRepo = uniformRepo;
    this.offerRepo = offerRepo;
    this.wantRepo = wantRepo;
    this.catalog = new Map();   // itemId → artículo visible de la escuela
  }

  /** Texto del estado de una prenda (Nuevo / Muy bien / Bien). */
  conditionLabel(value) {
    return UniformsSellModel.conditionLabel(value);
  }

  async fetch({ userId, schoolId }) {
    const items = await this.uniformRepo.getActiveItems(schoolId);
    this.catalog = new Map(items.map(i => [i.id, i]));
    const { mine, rows } = this.isHave ? await this.#loadHave(userId) : await this.#loadNeed(userId);
    return { mine, rows: rows.filter(r => r.entry) };
  }

  /** Por categoría, prenda y talle (en el orden que cargó el admin). */
  compare(a, b) {
    return a.category.localeCompare(b.category, 'es') || a.name.localeCompare(b.name, 'es')
      || (this.#sizeIndex(a) - this.#sizeIndex(b));
  }

  priceOf(entry) {
    return entry.referencePrice;
  }

  contactRequest(personId, offerIds) {
    return this.isHave ? this.offerRepo.contactSeller(offerIds) : this.offerRepo.contactBuyer(personId, offerIds);
  }

  itemLine(e) {
    return `${e.name} talle ${e.size}${e.condition ? ` (${this.conditionLabel(e.condition).toLowerCase()})` : ''}`;
  }

  get messageIntro() {
    return {
      have: 'Vi en OtraMano que tenés estas prendas del uniforme que estoy buscando:',
      need: 'Vi en OtraMano que estás buscando estas prendas del uniforme, y yo las tengo:',
    };
  }

  // ---------- interno ----------
  /** Arma el artículo de la lista, o null si la prenda no es del catálogo visible de la escuela. */
  #entry({ itemId, size }, extra = {}) {
    const item = this.catalog.get(itemId);
    if (!item) return null;
    return {
      key: `${itemId}|${size}`, itemId, size,
      category: item.category, name: item.name, referencePrice: item.referencePrice, ...extra,
    };
  }

  #sizeIndex(e) {
    const i = this.catalog.get(e.itemId)?.sizes?.indexOf(e.size) ?? -1;
    return i < 0 ? 999 : i;
  }

  async #loadHave(userId) {
    const wants = await this.wantRepo.getMine(userId);
    const mine = this.#unique(wants.map(w => this.#entry(w)));
    const sellerIds = await this.offerRepo.getSellerIdsOf(mine, userId);
    const offers = await this.offerRepo.getAvailableBySellers(sellerIds);
    return {
      mine,
      rows: offers.map(o => ({
        personId: o.sellerId, name: o.sellerName, offerId: o.id,
        entry: this.#entry(o, { condition: o.condition }),
      })),
    };
  }

  async #loadNeed(userId) {
    const offers = (await this.offerRepo.getMine(userId)).filter(o => o.status === UniformOfferRepository.STATUS.AVAILABLE);
    const mine = this.#unique(offers.map(o => this.#entry(o, { offerId: o.id, condition: o.condition })));
    const buyerIds = await this.wantRepo.getBuyerIdsOf(mine, userId);
    const wants = await this.wantRepo.getByUsers(buyerIds);
    return {
      mine,
      rows: wants.map(w => ({ personId: w.userId, name: w.userName, offerId: null, entry: this.#entry(w) })),
    };
  }

  /** Saca nulos y repetidos (dos publicaciones de la misma prenda y talle cuentan como una). */
  #unique(entries) {
    const seen = new Map();
    for (const e of entries) if (e && !seen.has(e.key)) seen.set(e.key, e);
    return [...seen.values()];
  }
}
