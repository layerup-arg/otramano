import { UniformRepository } from './UniformRepository.js';

/**
 * "Compro uniformes": prendas que busca cada familia (`uniform_wants`).
 * Cada familia solo puede crear y borrar las suyas (lo controla RLS, ver supabase/019_compro_uniformes.sql).
 *
 * Devuelve objetos de la app: { id, itemId, userId, size, createdAt, item: {id, category, name, ...} }.
 */
export class UniformWantRepository {
  /** @param {import('../core/ApiClient.js').ApiClient} api */
  constructor(api) {
    this.api = api;
  }

  /** Lo que busco (lo más nuevo primero), con los datos del artículo. */
  async getMine(userId) {
    const rows = await this.api.select('uniform_wants', {
      select: 'id,item_id,size,created_at,item:uniform_items(id,category,name,sizes,reference_price,active)',
      user_id: `eq.${userId}`,
      order: 'created_at.desc',
    });
    return rows.map(UniformWantRepository.#fromRow);
  }

  /**
   * Quiénes (sin contarme) buscan alguna de estas prendas (mismo artículo y talle).
   * @param {{itemId: number, size: string}[]} offered
   * @returns {Promise<string[]>} ids de los usuarios
   */
  async getBuyerIdsOf(offered, excludeUserId) {
    if (!offered.length) return [];
    const keys = new Set(offered.map(o => `${o.itemId}|${o.size}`));
    const rows = await this.api.select('uniform_wants', {
      select: 'user_id,item_id,size',
      item_id: `in.(${[...new Set(offered.map(o => o.itemId))].join(',')})`,
      user_id: `neq.${excludeUserId}`,
    });
    return [...new Set(rows.filter(r => keys.has(`${r.item_id}|${r.size}`)).map(r => r.user_id))];
  }

  /** Todo lo que buscan estos usuarios, con su nombre (userName) y el artículo. */
  async getByUsers(userIds) {
    if (!userIds.length) return [];
    const rows = await this.api.select('uniform_wants', {
      select: 'id,item_id,user_id,size,created_at,user:profiles(full_name),item:uniform_items(id,category,name,sizes,reference_price,active)',
      user_id: `in.(${userIds.join(',')})`,
    });
    return rows.map(r => ({ ...UniformWantRepository.#fromRow(r), userName: r.user?.full_name ?? null }));
  }

  /** @param {{itemId: number, size: string}} want */
  async add({ itemId, size }) {
    const [row] = await this.api.insert('uniform_wants', { item_id: itemId, size });
    return row;
  }

  remove(id) {
    return this.api.remove('uniform_wants', { id: `eq.${id}` });
  }

  static #fromRow(r) {
    return {
      id: r.id,
      itemId: r.item_id,
      userId: r.user_id ?? null,
      size: r.size,
      createdAt: r.created_at ? new Date(r.created_at) : null,
      item: r.item ? UniformRepository.fromRow(r.item) : null,
    };
  }
}
