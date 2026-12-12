import { UniformRepository } from './UniformRepository.js';

/**
 * "Vendo uniformes": publicaciones de prendas (`uniform_offers`).
 * Cada familia solo puede crear, cambiar y borrar las suyas (lo controla RLS, ver supabase/018_vendo_uniformes.sql).
 *
 * Devuelve objetos de la app: { id, itemId, sellerId, size, condition, note, status, createdAt, item: {id, category, name, ...} }.
 */
export class UniformOfferRepository {
  static STATUS = Object.freeze({ AVAILABLE: 'available', RESERVED: 'reserved', SOLD: 'sold' });
  static CONDITION = Object.freeze({ NEW: 'new', VERY_GOOD: 'very_good', GOOD: 'good' });

  /** @param {import('../core/ApiClient.js').ApiClient} api */
  constructor(api) {
    this.api = api;
  }

  /** Mis publicaciones (la más nueva primero), con los datos del artículo. */
  async getMine(userId) {
    const rows = await this.api.select('uniform_offers', {
      select: 'id,item_id,size,condition,note,status,created_at,item:uniform_items(id,category,name,sizes,reference_price,active)',
      seller_id: `eq.${userId}`,
      order: 'created_at.desc',
    });
    return rows.map(UniformOfferRepository.#fromRow);
  }

  /**
   * Quiénes (sin contarme) tienen disponible alguna de estas prendas (mismo artículo y talle).
   * @param {{itemId: number, size: string}[]} wanted
   * @returns {Promise<string[]>} ids de los vendedores
   */
  async getSellerIdsOf(wanted, excludeUserId) {
    if (!wanted.length) return [];
    const keys = new Set(wanted.map(w => `${w.itemId}|${w.size}`));
    const rows = await this.api.select('uniform_offers', {
      select: 'seller_id,item_id,size',
      item_id: `in.(${[...new Set(wanted.map(w => w.itemId))].join(',')})`,
      status: `eq.${UniformOfferRepository.STATUS.AVAILABLE}`,
      seller_id: `neq.${excludeUserId}`,
    });
    return [...new Set(rows.filter(r => keys.has(`${r.item_id}|${r.size}`)).map(r => r.seller_id))];
  }

  /** Todas las prendas disponibles de los demás (para "Compro uniformes"), con el nombre de quien vende y el artículo. */
  async getAvailableFromOthers(userId) {
    const rows = await this.api.select('uniform_offers', {
      select: 'id,item_id,seller_id,size,condition,note,status,created_at,seller:profiles(full_name),item:uniform_items(id,category,name,sizes,reference_price,active)',
      seller_id: `neq.${userId}`,
      status: `eq.${UniformOfferRepository.STATUS.AVAILABLE}`,
      order: 'created_at.desc',
    });
    return rows.map(r => ({ ...UniformOfferRepository.#fromRow(r), sellerName: r.seller?.full_name ?? null }));
  }

  /** Todo lo que tienen disponible estos vendedores, con su nombre (sellerName) y el artículo. */
  async getAvailableBySellers(sellerIds) {
    if (!sellerIds.length) return [];
    const rows = await this.api.select('uniform_offers', {
      select: 'id,item_id,seller_id,size,condition,note,status,created_at,seller:profiles(full_name),item:uniform_items(id,category,name,sizes,reference_price,active)',
      seller_id: `in.(${sellerIds.join(',')})`,
      status: `eq.${UniformOfferRepository.STATUS.AVAILABLE}`,
    });
    return rows.map(r => ({ ...UniformOfferRepository.#fromRow(r), sellerName: r.seller?.full_name ?? null }));
  }

  /**
   * "Contactar" al vendedor: registra el contacto por estas publicaciones (todas de la misma persona)
   * y devuelve { name, whatsapp }. El WhatsApp es privado: solo se obtiene por acá (supabase/020).
   */
  async contactSeller(offerIds) {
    const rows = await this.api.rpc('contact_uniform_seller', { p_offers: offerIds });
    const r = rows?.[0];
    return r ? { name: r.seller_name, whatsapp: r.whatsapp } : null;
  }

  /** "Contactar" a quien busca prendas que publico: { name, whatsapp }. */
  async contactBuyer(buyerId, offerIds) {
    const rows = await this.api.rpc('contact_uniform_buyer', { p_buyer: buyerId, p_offers: offerIds });
    const r = rows?.[0];
    return r ? { name: r.buyer_name, whatsapp: r.whatsapp } : null;
  }

  /** @param {{itemId: number, size: string, condition: string, note: string|null}} offer */
  async add({ itemId, size, condition, note }) {
    const [row] = await this.api.insert('uniform_offers', { item_id: itemId, size, condition, note });
    return row;
  }

  async setStatus(id, status) {
    const rows = await this.api.update('uniform_offers', { id: `eq.${id}` }, { status });
    if (!rows?.length) throw new Error('No se pudo cambiar el estado de esa publicación.');
    return rows[0];
  }

  remove(id) {
    return this.api.remove('uniform_offers', { id: `eq.${id}` });
  }

  static #fromRow(r) {
    return {
      id: r.id,
      itemId: r.item_id,
      sellerId: r.seller_id ?? null,
      size: r.size,
      condition: r.condition,
      note: r.note,
      status: r.status,
      createdAt: r.created_at ? new Date(r.created_at) : null,
      item: r.item ? UniformRepository.fromRow(r.item) : null,
    };
  }
}
