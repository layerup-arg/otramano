import { View } from '../core/View.js';
import { esc } from '../utils/html.js';

/**
 * Pantalla provisoria para secciones que todavía se están armando
 * (por ahora: Compro / Vendo uniformes).
 */
export class ComingSoonView extends View {
  /** @param {{icon: string, title: string, text: string}} data */
  template({ icon, title, text }) {
    return `
      <a class="back" href="#/">← Inicio</a>
      <section class="empty">
        <div class="empty-ico" aria-hidden="true">${icon}</div>
        <h2>${esc(title)}</h2>
        <p>${esc(text)}</p>
        <a class="btn btn-primary" href="#/">Volver al inicio</a>
      </section>`;
  }
}
