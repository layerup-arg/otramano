/**
 * Catálogo de uniformes de cada escuela (`uniform_items`): categoría, artículo, talles y precio de referencia.
 * Escribir solo lo pueden hacer admins (lo controla RLS en Supabase, ver supabase/015_uniformes.sql).
 *
 * Devuelve objetos con nombres de la app (camelCase): { id, category, name, sizes, referencePrice, active }.
 */
export class UniformRepository {
  /** @param {import('../core/ApiClient.js').ApiClient} api */
  constructor(api) {
    this.api = api;
  }

  /** Todos los artículos de la escuela, incluidos los ocultos (para el admin). */
  async getItems(schoolId) {
    const rows = await this.api.select('uniform_items', {
      select: 'id,category,name,sizes,reference_price,active',
      school_id: `eq.${schoolId}`,
      order: 'category.asc,name.asc',
    });
    return rows.map(UniformRepository.fromRow);
  }

  /** Solo los artículos visibles para las familias (para Vendo / Compro uniformes). */
  async getActiveItems(schoolId) {
    const rows = await this.api.select('uniform_items', {
      select: 'id,category,name,sizes,reference_price,active',
      school_id: `eq.${schoolId}`,
      active: 'eq.true',
      order: 'category.asc,name.asc',
    });
    return rows.map(UniformRepository.fromRow);
  }

  /** @param {{category: string, name: string, sizes: string[], referencePrice: number|null}} item */
  async addItem(schoolId, item) {
    const [row] = await this.api.insert('uniform_items', { school_id: schoolId, ...UniformRepository.#toRow(item) });
    return UniformRepository.fromRow(row);
  }

  async updateItem(id, changes) {
    const [row] = await this.api.update('uniform_items', { id: `eq.${id}` }, UniformRepository.#toRow(changes));
    return row ? UniformRepository.fromRow(row) : null;
  }

  deleteItem(id) {
    return this.api.remove('uniform_items', { id: `eq.${id}` });
  }

  // ---------- Traducción app ↔ base ----------
  /** Fila de la base → artículo de la app (lo usa también UniformOfferRepository). */
  static fromRow(r) {
    return {
      id: r.id,
      category: r.category,
      name: r.name,
      sizes: r.sizes ?? [],
      referencePrice: r.reference_price === null || r.reference_price === undefined ? null : Number(r.reference_price),
      active: r.active,
    };
  }

  /** Solo los campos presentes (sirve para altas y para cambios parciales). */
  static #toRow(item) {
    const map = { category: 'category', name: 'name', sizes: 'sizes', referencePrice: 'reference_price', active: 'active' };
    return Object.fromEntries(Object.entries(map)
      .filter(([key]) => item[key] !== undefined)
      .map(([key, column]) => [column, item[key]]));
  }
}
