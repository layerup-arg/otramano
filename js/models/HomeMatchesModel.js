import { Model } from '../core/Model.js';
import { BaseMatchesModel } from './BaseMatchesModel.js';

/**
 * Bloques de coincidencias del inicio: "Tienen lo que buscás" (HAVE) y "Buscan lo que vendés" (NEED),
 * cada uno con una pestaña por categoría (Libros, Uniformes, …).
 *
 * Junta los modelos de coincidencias de cada categoría y recuerda qué pestaña está elegida en cada bloque.
 * Mientras la persona no elija, se muestra la primera categoría que tenga coincidencias.
 */
export class HomeMatchesModel extends Model {
  static MODES = Object.freeze([BaseMatchesModel.MODE.HAVE, BaseMatchesModel.MODE.NEED]);

  /**
   * @param {object} deps
   * @param {{id: string}[]} deps.categories  ver js/categories.js
   * @param {Object<string, Object<string, BaseMatchesModel>>} deps.models  { [categoría]: { tienen, necesitan } }
   */
  constructor({ categories, models }) {
    super({ picked: {} });   // { [mode]: categoría elegida a mano }
    this.categories = categories.filter(c => models[c.id]);
    this.models = models;
  }

  /** Todos los modelos de coincidencias (para cargarlos y escucharlos). */
  get all() {
    return this.categories.flatMap(c => HomeMatchesModel.MODES.map(mode => this.models[c.id][mode]));
  }

  load(args) {
    for (const m of this.all) m.load(args);
  }

  select(mode, categoryId) {
    this.setState({ picked: { ...this.state.picked, [mode]: categoryId } });
  }

  /** Pide abrir a una persona en la pantalla completa de esa categoría. */
  requestOpen(categoryId, mode, personId) {
    this.models[categoryId]?.[mode]?.requestOpen(personId);
  }

  /** Pestaña elegida: la que tocó la persona; si no, la primera con coincidencias; si no, la primera. */
  selected(mode) {
    const picked = this.state.picked[mode];
    if (picked) return picked;
    const withPeople = this.categories.find(c => this.models[c.id][mode].state.people.length);
    return (withPeople ?? this.categories[0])?.id ?? null;
  }

  /**
   * Lo que dibuja cada bloque:
   * { mode, selected, tabs: [{ id, count, loading }], current: { loading, error, myCount, peopleCount, preview } }
   */
  summary(mode) {
    const selected = this.selected(mode);
    const tabs = this.categories.map(c => {
      const m = this.models[c.id][mode];
      return { id: c.id, count: m.state.people.length, loading: m.state.loading };
    });
    const m = this.models[selected]?.[mode];
    return {
      mode,
      selected,
      tabs,
      current: m && {
        loading: m.state.loading,
        error: m.state.error,
        myCount: m.state.mine.length,
        peopleCount: m.state.people.length,
        preview: m.preview(2),
      },
    };
  }
}
