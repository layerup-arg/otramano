import { UniformPickerController } from './UniformPickerController.js';
import { UniformsBuyView } from '../views/UniformsBuyView.js';
import { prepareWhatsapp } from '../utils/whatsapp.js';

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

  extraData() {
    return {
      available: this.model.available,
      conditionLabel: v => this.model.conditionLabel(v),
    };
  }

  bindExtra() {
    this.view.onAction('contact', ({ id }) => this.#contact(id));
  }

  /** Abre WhatsApp con quien publicó la prenda (ver utils/whatsapp.js). */
  async #contact(offerId) {
    const wa = prepareWhatsapp();   // dentro del click
    const { fullName, school, campus } = this.session.state;
    const chat = await this.model.contact(offerId, { myName: fullName, schoolName: school?.name, campusName: campus?.name });
    if (!chat) { wa.cancel(); return; }
    wa.go(chat.phone, chat.text, { name: chat.name });
  }
}
