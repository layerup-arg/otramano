import { View } from '../core/View.js';
import { AppStatusModel } from '../models/AppStatusModel.js';
import { SessionModel } from '../models/SessionModel.js';
import { esc } from '../utils/html.js';
import { conversationCard } from './conversationCard.js';

/**
 * Las 3 secciones de la app. Se usan en la portada ("¿Cómo funciona?", texto `landing`)
 * y en el inicio con sesión (una tarjeta grande por sección que lleva a su página, texto `text`).
 */
export const SECTIONS = Object.freeze([
  { id: 'publica', route: '#/publica', icon: '📖', css: 'i1', title: 'Publicá',
    landing: 'Elegí de la lista de la escuela los libros y uniformes que tus hijos ya no usan.',
    text: 'Lo que querés comprar o vender.' },
  { id: 'busca', route: '#/busca', icon: '🔎', css: 'i2', title: 'Buscá',
    landing: 'Marcá lo que necesitás y mirá quién lo tiene.',
    text: 'Quién lo tiene o quién lo necesita.' },
  { id: 'coordina', route: '#/coordina', icon: '🤝', css: 'i3', title: 'Coordiná',
    landing: 'Fijate quién tiene o busca lo tuyo e iniciá una conversación por WhatsApp.',
    text: 'El intercambio por WhatsApp.' },
]);
export const sectionById = id => SECTIONS.find(s => s.id === id) ?? null;

const DB_LABELS = {
  [AppStatusModel.DB.LOADING]: { css: 'wait', text: 'Conectando…' },
  [AppStatusModel.DB.OK]: { css: 'ok', text: 'Conectada' },
  [AppStatusModel.DB.ERROR]: { css: 'err', text: 'Sin conexión' },
  [AppStatusModel.DB.UNCONFIGURED]: { css: 'err', text: 'Sin configurar' },
};

/**
 * Inicio y sus 3 secciones.
 * - Sin sesión: portada con "Entrar con Google" y los 3 pasos.
 * - Con sesión, `section` vacío (#/): saludo y 3 tarjetas grandes: Publicá, Buscá y Coordiná.
 * - #/publica: una fila Compro / Vendo por categoría (js/categories.js).
 * - #/busca: una tarjeta por categoría con "Qué compro" (quién tiene lo que busco) y "Qué vendo" (quién busca
 *   lo que vendo), cada botón con la cantidad de personas que coinciden y que lleva al listado completo.
 * - #/coordina: todas las conversaciones iniciadas (con lo que hizo la otra parte) y el link a las finalizadas.
 * Acciones que emite: 'login', 'shop' {category, mode: 'compro'|'vendo'}.
 * (Administrar está en el ícono 🛠️ del encabezado, al lado del nombre de la escuela.)
 */
export class HomeView extends View {
  template({ session, status, section = null, categories = [], matches = null, conversations = null }) {
    if (session.status !== SessionModel.STATUS.READY) return this.#landing(session);
    const page = sectionById(section);
    if (!page) {
      return this.#hub(session, conversations)
        + (session.isAdmin ? `
          <h2 class="section-title">Estado del sistema</h2>
          <div id="status-card">${this.statusCard(status)}</div>` : '');
    }
    const body = {
      publica: () => this.#shopList(categories),
      busca: () => (matches ? this.#matchRows(matches, categories) : '<p class="muted hm-msg">Buscando…</p>'),
      coordina: () => this.#conversations(conversations),
    }[page.id]();
    return `
      <a class="back" href="#/">← Inicio</a>
      <section class="section-head">
        <span class="step-ico ${page.css}" aria-hidden="true">${page.icon}</span>
        <div>
          <h1 class="page-title">${page.title}</h1>
          <p class="page-lead">${page.text}</p>
        </div>
      </section>
      ${body}`;
  }

  /** Se expone aparte para poder refrescar solo la tarjeta de estado. */
  statusCard({ db, version }) {
    const label = DB_LABELS[db];
    const ver = version
      ? `<code>${esc(version.sha)}</code>${version.date ? ` · ${version.date.toLocaleDateString('es-AR')}` : ''}`
      : '<code>…</code>';
    return `
      <div class="status">
        <div class="status-row"><span>Base de datos</span>
          <span class="pill ${label.css}"><span class="dot"></span><span>${label.text}</span></span></div>
        <div class="status-row"><span>Versión</span><span>${ver}</span></div>
      </div>`;
  }

  updateStatus(status) {
    const card = this.root.querySelector('#status-card');   // solo existe para los admins
    if (card) card.innerHTML = this.statusCard(status);
  }

  // ------------------------------------------------------------------
  #landing(session) {
    const loading = session.status === SessionModel.STATUS.LOADING;
    return `
      <section class="hero">
        <img class="hero-stack" src="img/logo.svg" alt="" aria-hidden="true">
        <h1>Si está bueno, <em>pasalo.</em></h1>
        <p>Dale una segunda oportunidad a las cosas que tus hijos ya no usan y encontrá lo que necesitan, entre familias de tu comunidad escolar.</p>
        <div class="hero-actions">
          <button class="btn btn-primary" data-action="login" ${loading ? 'disabled' : ''}>
            <span class="g-dot" aria-hidden="true">G</span> Entrar con Google
          </button>
        </div>
        <p class="hero-note">Es un grupo cerrado: vas a necesitar el código de invitación de tu escuela.</p>
        ${session.error ? `<div class="alert">${esc(session.error)}</div>` : ''}
      </section>

      <h2 class="section-title">¿Cómo funciona?</h2>
      <div class="steps">${SECTIONS.map((s, i) => this.#step(s, i + 1)).join('')}</div>`;
  }

  /** Inicio con sesión: saludo y una tarjeta grande por sección. */
  #hub({ fullName }, conversations) {
    const firstName = esc(String(fullName || '').split(' ')[0]);
    const openCount = conversations?.open.length ?? 0;
    const badge = { coordina: openCount ? `<span class="badge" title="Conversaciones iniciadas">${openCount}</span>` : '' };
    return `
      <section class="hello">
        <h1>¡Hola, ${firstName}!</h1>
        <p>¿Qué querés hacer hoy?</p>
      </section>

      <nav class="hub" aria-label="Secciones">
        ${SECTIONS.map(s => `
          <a class="hub-card" href="${s.route}">
            <span class="step-ico ${s.css}" aria-hidden="true">${s.icon}</span>
            <span class="hub-text">
              <strong>${s.title} ${badge[s.id] ?? ''}</strong>
              <small>${s.text}</small>
            </span>
            <span class="hub-arrow" aria-hidden="true">→</span>
          </a>`).join('')}
      </nav>`;
  }

  /** Publicá: una fila Compro / Vendo por categoría. */
  #shopList(categories) {
    return `
      <div class="shop-list">
        ${categories.map(c => `
          <div class="shop-row">
            <span class="step-ico ${c.css}" aria-hidden="true">${c.icon}</span>
            <strong class="shop-label">${c.label}</strong>
            <button class="shop-btn buy" data-action="shop" data-category="${c.id}" data-mode="compro"
                    aria-label="Compro ${c.label.toLowerCase()}">Compro</button>
            <button class="shop-btn sell" data-action="shop" data-category="${c.id}" data-mode="vendo"
                    aria-label="Vendo ${c.label.toLowerCase()}">Vendo</button>
          </div>`).join('')}
      </div>`;
  }

  // ---------- Conversaciones ----------
  /** Coordiná: iniciadas + finalizadas (o un mensaje si todavía no hay ninguna). */
  #conversations(conversations) {
    if (!conversations) return '<p class="muted hm-msg">Cargando conversaciones…</p>';
    if (!conversations.open.length && !conversations.closed.length) {
      return `<p class="muted hm-msg">Todavía no tenés conversaciones. Cuando contactes a alguien desde
        <a href="#/busca">Buscá</a> (o alguien te contacte), las vas a ver acá.</p>`;
    }
    return this.#openConversations(conversations) + this.#closedConversations(conversations);
  }

  /** "Conversaciones iniciadas": todas las abiertas. */
  #openConversations({ open }) {
    return `
      <section class="home-matches">
        <div class="hm-head"><h2 class="section-title">💬 Conversaciones iniciadas</h2></div>
        ${open.length
          ? `<div class="conv-list">${open.map(conversationCard).join('')}</div>`
          : '<p class="muted hm-msg">No tenés conversaciones abiertas.</p>'}
      </section>`;
  }

  /** "Conversaciones finalizadas": solo el acceso al historial completo. */
  #closedConversations({ closed }) {
    const n = closed.length;
    return `
      <section class="home-matches">
        <a class="shop-row match-row" href="#/conversaciones/finalizadas">
          <span class="step-ico i3" aria-hidden="true">✅</span>
          <span class="shop-label"><strong>Conversaciones finalizadas</strong>
            <small>${n ? (n === 1 ? '1 conversación' : `${n} conversaciones`) : 'Todavía no cerraste ninguna'}</small></span>
          <span class="match-n" aria-hidden="true">${n}</span>
          <span class="hub-arrow" aria-hidden="true">→</span>
        </a>
      </section>`;
  }

  // ---------- Coincidencias ----------
  /**
   * Buscá: una tarjeta por categoría (igual que Publicá) con dos botones que llevan al listado completo:
   * "Qué compro" (quién tiene lo que busco) y "Qué vendo" (quién busca lo que vendo), cada uno con su contador.
   * @param {object[]} matches  HomeMatchesModel.summary(mode) de cada sentido
   */
  #matchRows(matches, categories) {
    const byMode = Object.fromEntries(matches.map(m => [m.mode, Object.fromEntries(m.rows.map(r => [r.id, r]))]));
    const btn = (c, mode, css, label) => {
      const r = byMode[mode]?.[c.id];
      if (!r) return '';
      const n = r.loading ? '…' : r.error ? '!' : r.count;
      const people = r.loading ? 'buscando' : r.error ? 'no se pudo cargar' : r.count === 1 ? '1 persona' : `${r.count} personas`;
      return `
        <a class="shop-btn ${css}" href="${c.routes.matches}/${mode}" aria-label="${label} ${c.label.toLowerCase()}: ${people}">
          ${label} <span class="btn-n ${!r.loading && r.count ? 'on' : ''}" aria-hidden="true">${n}</span>
        </a>`;
    };
    return `
      <div class="shop-list">
        ${categories.map(c => `
          <div class="shop-row busca-row">
            <span class="step-ico ${c.css}" aria-hidden="true">${c.icon}</span>
            <strong class="shop-label">${c.label}</strong>
            <span class="busca-btns">
              ${btn(c, 'tienen', 'buy', 'Qué compro')}
              ${btn(c, 'necesitan', 'sell', 'Qué vendo')}
            </span>
          </div>`).join('')}
      </div>`;
  }


  #step({ icon, css, title, landing }, n) {
    return `
      <div class="step"><span class="step-n">${n}</span>
        <div class="step-ico ${css}">${icon}</div>
        <h3>${title}</h3>
        <p>${landing}</p>
      </div>`;
  }
}
