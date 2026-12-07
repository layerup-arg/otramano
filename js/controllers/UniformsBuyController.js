import { UniformPickerController } from './UniformPickerController.js';
import { UniformsBuyView } from '../views/UniformsBuyView.js';

/** Pantalla "Compro uniformes" (#/uniformes/compro). */
export class UniformsBuyController extends UniformPickerController {
  /**
   * @param {object} deps
   * @param {import('../models/SessionModel.js').SessionModel} deps.session
   * @param {import('../models/UniformsBuyModel.js').UniformsBuyModel} deps.buy
   */
  constructor({ session, buy }) {
    super({ session, model: buy });
  }

  createView(container) {
    return new UniformsBuyView(container);
  }

  submit() {
    return this.model.add();
  }
}
