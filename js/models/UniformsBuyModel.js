import { UniformPickerModel } from './UniformPickerModel.js';
import { UniformsSellModel } from './UniformsSellModel.js';
import { contactMessage } from '../utils/contactMessage.js';

/** Orden de los estados en la lista de disponibles: primero lo más nuevo. */
const CONDITION_ORDER = Object.fromEntries(UniformsSellModel.CONDITIONS.map((c, i) => [c.value, i]));

/**
 * "Compro uniformes": elegir, en orden, categoría → artículo → talle.
 *
 * Mientras se eligen los pasos, se listan las prendas que ya publicaron los demás y coinciden con lo elegido
 * (pedido de Lucho, 8/12/2026): con la categoría, todas las de esa categoría; con el artículo, las de ese
 * artículo; con el talle, las de ese talle. Se le puede escribir a quien vende desde ahí (crea la conversación).
 * Con los tres pasos completos, "Publicar búsqueda" la guarda (uniform_wants) y entra en las coincidencias.
 */
export class UniformsBuyModel extends UniformPickerModel {
  static STEPS = Object.freeze(['category', 'itemId', 'size']);

  /**
   * @param {object} deps
   * @param {import('../repositories/UniformRepository.js').UniformRepository} deps.uniformRepo
   * @param {import('../repositories/UniformWantRepository.js').UniformWantRepository} deps.wantRepo
   * @param {import('../repositories/UniformOfferRepository.js').UniformOfferRepository} deps.offerRepo
   * @param {import('../repositories/SchoolRepository.js').SchoolRepository} deps.schoolRepo
   */
  constructor({ uniformRepo, wantRepo, offerRepo, schoolRepo }) {
    super({
      offers: [],          // prendas disponibles de los demás (con campus de quien vende)
      myCampusId: null,
      contactingId: null,  // publicación a la que se le está escribiendo
    });
    this.uniformRepo = uniformRepo;
    this.wantRepo = wantRepo;
    this.offerRepo = offerRepo;
    this.schoolRepo = schoolRepo;
  }

  loadMine(userId) {
    return this.wantRepo.getMine(userId);
  }

  async loadExtra({ schoolId, userId, campusId }) {
    const [offers, campusOf] = await Promise.all([
      this.offerRepo.getAvailableFromOthers(userId),
      this.schoolRepo.getCampusByMember(schoolId),
    ]);
    return {
      myCampusId: campusId,
      offers: offers.map(o => ({ ...o, campus: campusOf[o.sellerId] ?? null })),
    };
  }

  /**
   * Prendas publicadas que coinciden con lo elegido hasta ahora (nada si todavía no hay categoría).
   * Solo del catálogo visible de la escuela. Primero las de mi sede, después lo más nuevo en mejor estado.
   */
  get available() {
    const { draft, offers, myCampusId } = this.state;
    if (!draft.category) return [];
    const visible = new Set(this.state.items.map(i => i.id));
    return offers
      .filter(o => o.item && visible.has(o.itemId) && o.item.category === draft.category)
      .filter(o => draft.itemId === null || o.itemId === draft.itemId)
      .filter(o => draft.size === null || o.size === draft.size)
      .sort((a, b) => (Number(b.campus?.id === myCampusId) - Number(a.campus?.id === myCampusId))
        || a.item.name.localeCompare(b.item.name, 'es')
        || a.size.localeCompare(b.size, 'es', { numeric: true })
        || (CONDITION_ORDER[a.condition] - CONDITION_ORDER[b.condition]));
  }

  conditionLabel(value) {
    return UniformsSellModel.conditionLabel(value);
  }

  /** "Publicar búsqueda": guarda lo elegido. @returns {Promise<boolean>} true si se guardó */
  add() {
    const { itemId, size } = this.state.draft;
    if (this.state.mine.some(w => w.itemId === itemId && w.size === size)) {
      return Promise.resolve(this.error('Ya estás buscando esa prenda en ese talle.'));
    }
    return this.submit(async (item, draft) => {
      await this.wantRepo.add({ itemId: item.id, size: draft.size });
      return `Publicaste tu búsqueda: ${item.name}, talle ${draft.size}`;
    }, 'Elegí categoría, artículo y talle.');
  }

  remove(id) {
    return this.change(id, () => this.wantRepo.remove(id), 'Ya no lo buscás');
  }

  /**
   * "Contactar" a quien publicó una prenda: registra el contacto (y la conversación) y devuelve el chat.
   * @returns {Promise<{phone: string, text: string, name: string}|null>} null si falló (queda el error en el estado)
   */
  async contact(offerId, { myName, schoolName, campusName }) {
    const offer = this.state.offers.find(o => o.id === Number(offerId));
    if (!offer) return null;
    this.setState({ contactingId: offer.id, error: null, notice: null });
    try {
      const res = await this.offerRepo.contactSeller([offer.id]);
      const name = res?.name || offer.sellerName || 'Usuario';
      if (!res?.whatsapp) throw new Error(`${name} no tiene un WhatsApp cargado.`);
      const condition = this.conditionLabel(offer.condition).toLowerCase();
      const text = contactMessage({
        name, myName, schoolName, campusName,
        intro: 'Vi en OtraMano que publicaste esta prenda del uniforme:',
        lines: [`${offer.item.name} talle ${offer.size} (${condition})`],
        outro: '¿Sigue disponible? ¡Gracias!',
      });
      this.setState({ notice: `Le escribiste a ${name.split(' ')[0]}. La conversación quedó en el inicio.` });
      return { phone: res.whatsapp, name, text };
    } catch (err) {
      console.error('[UniformsBuyModel]', err);
      this.setState({ error: err.message || 'No pudimos iniciar el contacto.' });
      return null;
    } finally {
      this.setState({ contactingId: null });
    }
  }
}
