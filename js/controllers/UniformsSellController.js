import { Controller } from '../core/Controller.js';
import { UniformsSellView } from '../views/UniformsSellView.js';
import { SessionModel } from '../models/SessionModel.js';
import { UniformsSellModel } from '../models/UniformsSellModel.js';

/**
 * Pantalla "Vendo uniformes" (#/uniformes/vendo). Requiere sesión iniciada y escuela.
 * Acciones de un solo click (sin confirmaciones), igual que Vendo libros.
 */
export class UniformsSellController extends Controller {
  /**
   * @param {object} deps
   * @param {SessionModel} deps.session
   * @param {UniformsSellModel} deps.sell
   */
  constructor({ session, sell }) {
    super();
    this.session = session;
    this.sell = sell;
    this.started = false;
  }

  async mount(container) {
    await super.mount(container);
    this.view = new UniformsSellView(container);
    this.#bindActions();
    this.listen(this.sell, 'change', () => this.#render());
    this.listen(this.session, 'change', () => this.#start());
    this.#start();
  }

  #start() {
    const { status, user, school } = this.session.state;
    if (status === SessionModel.STATUS.LOADING || this.started) return;
    if (status !== SessionModel.STATUS.READY) { location.hash = '#/'; return; }
    this.started = true;
    this.sell.load({ userId: user.id, schoolId: school.id });
  }

  #render() {
    if (!this.started) return;
    const m = this.sell;
    this.view.render({
      ...m.state,
      categories: m.categories,
      itemsInCategory: m.itemsInCategory,
      currentItem: m.currentItem,
      isComplete: m.isComplete,
      myGroups: m.myGroups,
      openCount: m.openCount,
      conditions: UniformsSellModel.CONDITIONS,
      conditionLabel: UniformsSellModel.conditionLabel,
      noteMax: UniformsSellModel.NOTE_MAX,
    });
  }

  #bindActions() {
    const m = this.sell;
    this.view.onAction('open-form', () => m.openForm());
    this.view.onAction('close-form', () => m.closeForm());
    this.view.onAction('show-note', () => this.view.showNote());
    this.view.onAction('pick', ({ field, value }) => m.pick(field, value));
    this.view.onAction('publish', async ({ note }) => { if (await m.publish(note)) this.view.clearNote(); });
    this.view.onAction('status', ({ id, status }) => m.setStatus(id, status));
    this.view.onAction('remove', ({ id }) => m.remove(id));
  }
}
