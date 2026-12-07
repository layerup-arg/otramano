import { UniformPickerController } from './UniformPickerController.js';
import { UniformsSellView } from '../views/UniformsSellView.js';
import { UniformsSellModel } from '../models/UniformsSellModel.js';

/** Pantalla "Vendo uniformes" (#/uniformes/vendo). */
export class UniformsSellController extends UniformPickerController {
  /**
   * @param {object} deps
   * @param {import('../models/SessionModel.js').SessionModel} deps.session
   * @param {UniformsSellModel} deps.sell
   */
  constructor({ session, sell }) {
    super({ session, model: sell });
  }

  createView(container) {
    return new UniformsSellView(container);
  }

  submit({ note }) {
    return this.model.publish(note);
  }

  extraData() {
    return {
      openCount: this.model.openCount,
      conditions: UniformsSellModel.CONDITIONS,
      conditionLabel: UniformsSellModel.conditionLabel,
      noteMax: UniformsSellModel.NOTE_MAX,
    };
  }

  bindExtra() {
    this.view.onAction('show-note', () => this.view.showNote());
    this.view.onAction('status', ({ id, status }) => this.model.setStatus(id, status));
  }
}
