import { whatsappLink } from './phone.js';
import { modal } from '../views/Modal.js';
import { esc } from './html.js';

/** Celular o tablet (donde WhatsApp es una app, no una página). */
export function isMobile() {
  const ua = navigator.userAgent;
  return /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
}

/**
 * Abre un chat de WhatsApp con un mensaje, cuando el número llega después de una consulta.
 * Hay que llamarla DENTRO del click (antes del await) y después usar go() o cancel().
 *
 * - Computadora: abre WhatsApp Web en una pestaña nueva (se abre ya, vacía, para que el
 *   navegador no la bloquee, y se completa cuando llega el número).
 * - Celular: no abre pestañas (quedaban en blanco). Muestra una ventana de la app con el botón
 *   "Abrir WhatsApp": ese toque abre la app de WhatsApp directo y OtraMano queda como estaba.
 */
export function prepareWhatsapp() {
  if (isMobile()) {
    return {
      go(phone, text, { name = '' } = {}) {
        const href = whatsappLink(phone, text);
        modal.open({
          title: name ? `Escribile a ${name.split(' ')[0]}` : 'Abrir WhatsApp',
          size: 'sm',
          body: `
            <p class="modal-text">Ya armamos el mensaje con lo que coincide. Tocá el botón para abrir el chat; podés editarlo antes de enviarlo.</p>
            <a class="btn btn-wa block" href="${esc(href)}" data-wa-open>💬 Abrir WhatsApp</a>`,
        });
        // al tocar el link se cierra la ventana (el chat se abre en la app)
        document.querySelector('[data-wa-open]')?.addEventListener('click', () => setTimeout(() => modal.close(), 300));
      },
      cancel() {},
    };
  }
  const tab = window.open('', '_blank');
  return {
    go(phone, text) {
      const href = whatsappLink(phone, text);
      if (tab) tab.location.href = href;
      else location.href = href;
    },
    cancel() {
      tab?.close();
    },
  };
}
