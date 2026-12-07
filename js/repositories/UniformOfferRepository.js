import { UniformRepository } from './UniformRepository.js';

/**
 * "Vendo uniformes": publicaciones de prendas (`uniform_offers`).
 * Cada familia solo puede crear, cambiar y borrar las suyas (lo controla RLS, ver supabase/018_vendo_uniformes.sql).
 *
 * Devuelve objetos de la app: { id, itemId, size, condition, note, status, createdAt, item: {id, category, name, ...} }.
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
      size: r.size,
      condition: r.condition,
      note: r.note,
      status: r.status,
      createdAt: r.created_at ? new Date(r.created_at) : null,
      item: r.item ? UniformRepository.fromRow(r.item) : null,
    };
  }
}
