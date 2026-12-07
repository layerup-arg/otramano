import { BaseMatchesModel, ALL } from './BaseMatchesModel.js';
import { compareBooks } from '../utils/language.js';

export { ALL };

/**
 * Coincidencias de LIBROS (ver BaseMatchesModel):
 *   HAVE  "Quién tiene tus libros"     · NEED  "Quién necesita tus libros"
 * Cada artículo es un libro (key = id del libro). Suma al estado `gradeNames` ({ gradeId: '3° grado' }).
 */
export class MatchesModel extends BaseMatchesModel {
  /**
   * @param {object} deps
   * @param {'tienen'|'necesitan'} deps.mode
   * @param {import('../repositories/CatalogRepository.js').CatalogRepository} deps.catalogRepo
   * @param {import('../repositories/WantRepository.js').WantRepository} deps.wantRepo
   * @param {import('../repositories/OfferRepository.js').OfferRepository} deps.offerRepo
   * @param {import('../repositories/SchoolRepository.js').SchoolRepository} deps.schoolRepo
   */
  constructor({ mode, catalogRepo, wantRepo, offerRepo, schoolRepo }) {
    super({ mode, schoolRepo }, { gradeNames: {} });
    this.catalogRepo = catalogRepo;
    this.wantRepo = wantRepo;
    this.offerRepo = offerRepo;
    this.order = {};   // { gradeId: sort_order }
  }

  async fetch({ userId, schoolId }) {
    const grades = await this.catalogRepo.getGrades(schoolId);
    this.order = Object.fromEntries(grades.map(g => [g.id, g.sort_order]));
    const inSchool = book => book && book.active !== false && book.grade_id in this.order;
    const { mine, rows } = this.isHave ? await this.#loadHave(userId, inSchool) : await this.#loadNeed(userId, inSchool);
    return {
      mine,
      rows: rows.filter(r => inSchool(r.entry)),
      extra: { gradeNames: Object.fromEntries(grades.map(g => [g.id, g.name])) },
    };
  }

  compare(a, b) {
    return (this.order[a.grade_id] - this.order[b.grade_id]) || compareBooks(a, b);
  }

  priceOf(book) {
    return book.estimated_price;
  }

  async contactRequest(personId, offerIds) {
    if (this.isHave) {
      const res = await this.offerRepo.contactSeller(offerIds);
      return res && { name: res.seller_name, whatsapp: res.whatsapp };
    }
    const res = await this.offerRepo.contactBuyer(personId, offerIds);
    return res && { name: res.buyer_name, whatsapp: res.whatsapp };
  }

  itemLine(b) {
    const grade = this.state.gradeNames[b.grade_id];
    return `${b.title}${grade ? ` (${grade})` : ''}`;
  }

  get messageIntro() {
    return {
      have: 'Vi en OtraMano que tenés estos libros que estoy buscando:',
      need: 'Vi en OtraMano que estás buscando estos libros, y yo los tengo:',
    };
  }

  /** HAVE: mis búsquedas vs. lo que publican los demás. */
  async #loadHave(userId, inSchool) {
    const wants = await this.wantRepo.getMineWithBooks(userId);
    const mine = wants.map(w => w.book).filter(inSchool).map(b => ({ ...b, key: b.id }));
    const sellerIds = await this.offerRepo.getSellersOf(mine.map(b => b.id), userId);
    const offers = await this.offerRepo.getAvailableBySellers(sellerIds);
    return {
      mine,
      rows: offers.map(o => ({ personId: o.seller_id, name: o.seller?.full_name, entry: o.book && { ...o.book, key: o.book.id }, offerId: o.id })),
    };
  }

  /** NEED: lo que yo publico vs. lo que buscan los demás. */
  async #loadNeed(userId, inSchool) {
    const offers = await this.offerRepo.getMyAvailableWithBooks(userId);
    const mine = offers.filter(o => inSchool(o.book)).map(o => ({ ...o.book, key: o.book.id, offerId: o.id }));
    const buyerIds = await this.wantRepo.getBuyersOf(mine.map(b => b.id), userId);
    const wants = await this.wantRepo.getByUsers(buyerIds);
    return {
      mine,
      rows: wants.map(w => ({ personId: w.user_id, name: w.user?.full_name, entry: w.book && { ...w.book, key: w.book.id }, offerId: null })),
    };
  }
}
