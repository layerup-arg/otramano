import { UniformRepository } from './UniformRepository.js';

/**
 * "Compro uniformes": prendas que busca cada familia (`uniform_wants`).
 * Cada familia solo puede crear y borrar las suyas (lo controla RLS, ver supabase/019_compro_uniformes.sql).
 *
 * Devuelve objetos de la app: { id, itemId, size, createdAt, item: {id, category, name, ...} }.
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
    return rows.map(r => ({
      id: r.id,
      itemId: r.item_id,
      size: r.size,
      createdAt: r.created_at ? new Date(r.created_at) : null,
      item: r.item ? UniformRepository.fromRow(r.item) : null,
    }));
  }

  /** @param {{itemId: number, size: string}} want */
  async add({ itemId, size }) {
    const [row] = await this.api.insert('uniform_wants', { item_id: itemId, size });
    return row;
  }

  remove(id) {
    return this.api.remove('uniform_wants', { id: `eq.${id}` });
  }
}
