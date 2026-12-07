import { Controller } from '../core/Controller.js';
import { modal } from '../views/Modal.js';
import { UniformsAdminView } from '../views/UniformsAdminView.js';
import { SessionModel } from '../models/SessionModel.js';

/**
 * Administrar › Uniformes (#/admin/uniformes). Solo para admins.
 * Alta, edición, ocultar y borrar artículos de uniforme (categoría, artículo, talles, precio de referencia).
 */
export class AdminUniformsController extends Controller {
  /**
   * @param {object} deps
   * @param {SessionModel} deps.session
   * @param {import('../models/UniformsAdminModel.js').UniformsAdminModel} deps.uniforms
   */
  constructor({ session, uniforms }) {
    super();
    this.session = session;
    this.uniforms = uniforms;
    this.started = false;
  }

  get adminSchools() {
    return this.session.state.schools.filter(s => s.role === 'admin');
  }

  async mount(container) {
    await super.mount(container);
    this.view = new UniformsAdminView(container);
    this.#bindActions();
    this.listen(this.uniforms, 'change', () => this.#render());
    this.listen(this.session, 'change', () => this.#start());
    this.#start();
  }

  /** Espera a que la sesión esté lista; si no es admin, vuelve al inicio. */
  #start() {
    const { status } = this.session.state;
    if (status === SessionModel.STATUS.LOADING || this.started) return;
    if (!this.adminSchools.length) { location.hash = '#/'; return; }
    this.started = true;
    const current = this.adminSchools.find(s => s.id === this.uniforms.state.schoolId) ?? this.adminSchools[0];
    this.uniforms.load(current.id);
  }

  #render() {
    if (!this.started) return;
    const { items } = this.uniforms.state;
    this.view.render({
      ...this.uniforms.state,
      schools: this.adminSchools,
      groups: this.uniforms.groups,
      categories: this.uniforms.categories,
      itemCount: items.length,
      hiddenCount: items.filter(i => !i.active).length,
    });
  }

  #bindActions() {
    const u = this.uniforms;
    const v = this.view;

    v.onAction('school', ({ value }) => u.load(value));
    v.onAction('add-item', async ({ category, name, sizes, price }) => {
      if (await u.addItem({ category, name, sizes, price })) {
        v.clearAddForm();
        v.openCategory(u.lastAddedCategory);   // mostrar dónde quedó
      }
    });
    v.onAction('edit', ({ id }) => u.startEdit(id));
    v.onAction('cancel-edit', () => u.cancelEdit());
    v.onAction('save-item', ({ id, category, name, sizes, price }) => u.saveItem(id, { category, name, sizes, price }));
    v.onAction('toggle', ({ id }) => u.toggleActive(id));
    v.onAction('delete', async ({ id, name }) => {
      const ok = await modal.confirm({
        title: `¿Borrar "${name}"?`,
        message: 'Si solo querés que las familias no lo vean, usá "Ocultar".',
        confirmLabel: 'Borrar',
        danger: true,
      });
      if (ok) u.deleteItem(id);
    });
  }
}
