import { Model } from '../core/Model.js';
import { BaseMatchesModel } from './BaseMatchesModel.js';

/**
 * Coincidencias de la sección Buscá: "Tienen lo que buscás" (HAVE) y "Buscan lo que vendés" (NEED),
 * cada una con una fila por categoría (Libros, Uniformes, …) y su contador.
 *
 * Junta los modelos de coincidencias de cada categoría (los mismos de las pantallas completas).
 */
export class HomeMatchesModel extends Model {
  static MODES = Object.freeze([BaseMatchesModel.MODE.HAVE, BaseMatchesModel.MODE.NEED]);

  /**
   * @param {object} deps
   * @param {{id: string}[]} deps.categories  ver js/categories.js
   * @param {Object<string, Object<string, BaseMatchesModel>>} deps.models  { [categoría]: { tienen, necesitan } }
   */
  constructor({ categories, models }) {
    super({});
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

  /**
   * Lo que dibuja cada bloque: { mode, rows: [{ id, count, loading, error }] }
   * (count = cantidad de personas con coincidencias en esa categoría).
   */
  summary(mode) {
    return {
      mode,
      rows: this.categories.map(c => {
        const m = this.models[c.id][mode];
        return { id: c.id, count: m.state.people.length, loading: m.state.loading, error: m.state.error };
      }),
    };
  }
}
