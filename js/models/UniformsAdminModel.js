import { Model } from '../core/Model.js';
import { parsePrice } from '../utils/format.js';

/**
 * Administrar › Uniformes: artículos de uniforme de una escuela, agrupados por categoría.
 * Cada artículo: categoría, artículo, talles disponibles y precio de referencia (opcional).
 *
 * Reglas:
 *   - Categoría y artículo son obligatorios; no se repite el mismo artículo en la misma categoría.
 *   - Talles: se escriben separados por coma ("4, 6, 8, S, M"); se limpian y no se repiten.
 *   - Al escribir una categoría que ya existe con otras mayúsculas, se usa la que ya estaba.
 */
export class UniformsAdminModel extends Model {
  /** @param {import('../repositories/UniformRepository.js').UniformRepository} uniformRepo */
  constructor(uniformRepo) {
    super({
      schoolId: null,
      items: [],
      loading: true,
      editingId: null,   // artículo en edición
      notice: null,      // mensaje de éxito
      error: null,
    });
    this.repo = uniformRepo;
    /** Categoría del último artículo agregado (para que la pantalla la abra). */
    this.lastAddedCategory = null;
  }

  /** Nombres de categoría ya usados, en orden alfabético (para sugerir al escribir). */
  get categories() {
    return [...new Set(this.state.items.map(i => i.category))].sort((a, b) => a.localeCompare(b, 'es'));
  }

  /** [{ category, items: [...] }] en orden alfabético de categoría y de artículo. */
  get groups() {
    return this.categories.map(category => ({
      category,
      items: this.state.items
        .filter(i => i.category === category)
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
    }));
  }

  // ---------- Carga ----------
  async load(schoolId) {
    this.setState({ schoolId, loading: true, editingId: null, error: null, notice: null });
    await this.#reload();
  }

  async #reload() {
    try {
      const items = await this.repo.getItems(this.state.schoolId);
      this.setState({ items, loading: false });
    } catch (err) {
      this.#fail(err);
    }
  }

  // ---------- Altas, cambios y bajas ----------
  /** @returns {Promise<boolean>} true si se agregó (para limpiar el formulario) */
  async addItem(fields) {
    const item = this.#validate(fields);
    if (!item) return false;
    try {
      await this.repo.addItem(this.state.schoolId, item);
      this.lastAddedCategory = item.category;
      this.setState({ notice: `"${item.name}" agregado a ${item.category}`, error: null });
      await this.#reload();
      return true;
    } catch (err) {
      this.#fail(err);
      return false;
    }
  }

  startEdit(id) {
    this.setState({ editingId: Number(id), notice: null, error: null });
  }

  cancelEdit() {
    this.setState({ editingId: null });
  }

  async saveItem(id, fields) {
    const item = this.#validate(fields, Number(id));
    if (!item) return false;
    try {
      await this.repo.updateItem(id, item);
      this.setState({ editingId: null, notice: 'Cambios guardados', error: null });
      await this.#reload();
      return true;
    } catch (err) {
      this.#fail(err);
      return false;
    }
  }

  async toggleActive(id) {
    const item = this.state.items.find(i => i.id === Number(id));
    if (!item) return;
    try {
      await this.repo.updateItem(item.id, { active: !item.active });
      this.setState({ notice: item.active ? 'Artículo oculto para las familias' : 'Artículo visible otra vez', error: null });
      await this.#reload();
    } catch (err) {
      this.#fail(err);
    }
  }

  async deleteItem(id) {
    try {
      await this.repo.deleteItem(id);
      this.setState({ notice: 'Artículo borrado', error: null, editingId: null });
      await this.#reload();
    } catch (err) {
      this.#fail(err);
    }
  }

  // ---------- Reglas ----------
  /**
   * Valida y limpia lo que escribió el admin. Si algo está mal, deja el error en el estado y devuelve null.
   * @param {{category?: string, name?: string, sizes?: string, price?: string}} fields
   * @param {number|null} [exceptId] al editar, el propio artículo no cuenta como duplicado
   */
  #validate({ category, name, sizes, price }, exceptId = null) {
    const cleanName = UniformsAdminModel.clean(name);
    let cleanCategory = UniformsAdminModel.clean(category);
    if (!cleanCategory) return this.#error('Escribí la categoría (por ejemplo: Diario, Educación física).');
    if (!cleanName) return this.#error('Escribí el nombre del artículo.');

    const referencePrice = parsePrice(price);
    if (Number.isNaN(referencePrice)) return this.#error('El precio de referencia tiene que ser un número.');

    // Misma categoría con otras mayúsculas → usar la que ya existe (para no partir el grupo en dos).
    const known = this.categories.find(c => c.toLowerCase() === cleanCategory.toLowerCase());
    if (known) cleanCategory = known;

    const dup = this.state.items.some(i => i.id !== exceptId
      && i.category.toLowerCase() === cleanCategory.toLowerCase()
      && i.name.toLowerCase() === cleanName.toLowerCase());
    if (dup) return this.#error(`Ya hay un "${cleanName}" en ${cleanCategory}.`);

    return { category: cleanCategory, name: cleanName, sizes: UniformsAdminModel.parseSizes(sizes), referencePrice };
  }

  /**
   * "4, 6, 8 ; s, M, m" → ["4", "6", "8", "S", "M"]
   * Separadores: coma, punto y coma, barra o salto de línea. Los talles de letras van en mayúscula.
   */
  static parseSizes(text) {
    const seen = new Set();
    return String(text ?? '')
      .split(/[,;/\n]/)
      .map(s => s.trim().replace(/\s+/g, ' '))
      .map(s => (/^[a-z]{1,4}$/i.test(s) ? s.toUpperCase() : s))
      .filter(s => {
        const key = s.toLowerCase();
        if (!s || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  /** Texto: espacios de más afuera → null si queda vacío. */
  static clean(value) {
    const v = String(value ?? '').trim().replace(/\s+/g, ' ');
    return v || null;
  }

  #error(message) {
    this.setState({ error: message, notice: null });
    return null;
  }

  #fail(err) {
    console.error('[UniformsAdminModel]', err);
    const message = /duplicate|uniform_items_unico/i.test(err.message ?? '')
      ? 'Ese artículo ya está cargado en esa categoría.'
      : err.message || 'Algo salió mal. Probá de nuevo.';
    this.setState({ loading: false, error: message, notice: null });
  }
}
