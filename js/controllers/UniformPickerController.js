import { Controller } from '../core/Controller.js';
import { SessionModel } from '../models/SessionModel.js';

/**
 * Base de "Vendo uniformes" y "Compro uniformes". Requiere sesión iniciada y escuela.
 * Engancha las acciones comunes del formulario (abrir, cerrar, elegir un paso) y le pasa a la vista
 * los datos del modelo. Cada hija define createView(), submit(fields) y, si hace falta, extraData() y bindExtra().
 * Acciones de un solo click (sin confirmaciones), igual que Compro / Vendo libros.
 */
export class UniformPickerController extends Controller {
  /**
   * @param {object} deps
   * @param {SessionModel} deps.session
   * @param {import('../models/UniformPickerModel.js').UniformPickerModel} deps.model
   */
  constructor({ session, model }) {
    super();
    this.session = session;
    this.model = model;
    this.started = false;
  }

  /** @abstract @returns {import('../views/UniformPickerView.js').UniformPickerView} */
  createView(_container) {
    throw new Error(`${this.constructor.name}: falta createView()`);
  }

  /** @abstract Guardar el formulario. */
  submit(_fields) {}

  /** Datos extra para la vista. */
  extraData() {
    return {};
  }

  /** Acciones extra de la pantalla. */
  bindExtra() {}

  async mount(container) {
    await super.mount(container);
    this.view = this.createView(container);
    const m = this.model;
    this.view.onAction('open-form', () => m.openForm());
    this.view.onAction('close-form', () => m.closeForm());
    this.view.onAction('pick', ({ field, value }) => m.pick(field, value));
    this.view.onAction('submit', fields => this.submit(fields));
    this.view.onAction('remove', ({ id }) => m.remove(id));
    this.bindExtra();

    this.listen(m, 'change', () => this.#render());
    this.listen(this.session, 'change', () => this.#start());
    this.#start();
  }

  #start() {
    const { status, user, school, campus } = this.session.state;
    if (status === SessionModel.STATUS.LOADING || this.started) return;
    if (status !== SessionModel.STATUS.READY) { location.hash = '#/'; return; }
    this.started = true;
    this.model.load({ userId: user.id, schoolId: school.id, campusId: campus?.id ?? null });
  }

  #render() {
    if (!this.started) return;
    const m = this.model;
    this.view.render({
      ...m.state,
      categories: m.categories,
      itemsInCategory: m.itemsInCategory,
      currentItem: m.currentItem,
      isComplete: m.isComplete,
      myGroups: m.myGroups,
      ...this.extraData(),
    });
  }
}
