import { Controller } from '../core/Controller.js';
import { ComingSoonView } from '../views/ComingSoonView.js';

/**
 * Compro uniformes (#/uniformes/compro). Vendo ya tiene su pantalla (UniformsSellController).
 * Provisorio: muestra "Muy pronto" hasta que esté la pantalla de compra.
 */
export class UniformsSoonController extends Controller {
  static TEXTS = Object.freeze({
    compro: { title: 'Compro uniformes', text: 'Muy pronto vas a poder marcar los uniformes y talles que necesitás.' },
    vendo: { title: 'Vendo uniformes', text: 'Muy pronto vas a poder publicar los uniformes que ya no usan, con su talle.' },
  });

  /** @param {{mode: 'compro'|'vendo'}} deps */
  constructor({ mode }) {
    super();
    this.mode = mode in UniformsSoonController.TEXTS ? mode : 'compro';
  }

  async mount(container) {
    await super.mount(container);
    this.view = new ComingSoonView(container);
    this.view.render({ icon: '👕', ...UniformsSoonController.TEXTS[this.mode] });
  }
}
