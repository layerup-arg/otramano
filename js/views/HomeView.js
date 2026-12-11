import { View } from '../core/View.js';
import { AppStatusModel } from '../models/AppStatusModel.js';
import { SessionModel } from '../models/SessionModel.js';
import { esc } from '../utils/html.js';
import { MATCH_TEXTS_BY_CATEGORY, HOME_MATCH_TITLES } from './matchTexts.js';
import { initial } from './MatchesView.js';
import { ALL } from '../models/BaseMatchesModel.js';
import { conversationCard } from './conversationCard.js';

/**
 * Las 3 secciones de la app. Se usan en la portada ("¿Cómo funciona?", texto `landing`)
 * y en el inicio con sesión (una tarjeta grande por sección que lleva a su página, texto `text`).
 */
export const SECTIONS = Object.freeze([
  { id: 'publica', route: '#/publica', icon: '📖', css: 'i1', title: 'Publicá',
    landing: 'Elegí de la lista de la escuela los libros y uniformes que tus hijos ya no usan.',
    text: 'Publicá lo que necesitás comprar o vender.' },
  { id: 'busca', route: '#/busca', icon: '🔎', css: 'i2', title: 'Buscá',
    landing: 'Marcá lo que necesitás y mirá quién lo tiene.',
    text: 'Buscá lo que necesitás y mirá quién lo tiene.' },
  { id: 'coordina', route: '#/coordina', icon: '🤝', css: 'i3', title: 'Coordiná',
    landing: 'Fijate quién tiene o busca lo tuyo e iniciá una conversación por WhatsApp.',
    text: 'Contactá y seguí tus transacciones.' },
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
 * - #/busca: los dos bloques de coincidencias ("Tienen lo que buscás" / "Buscan lo que vendés"),
 *   con una pestaña por categoría y las 2 primeras personas de mi sede (o de todas si en mi sede no hay).
 * - #/coordina: conversaciones iniciadas y finalizadas.
 * Acciones que emite: 'login', 'shop' {category, mode: 'compro'|'vendo'},
 *   'match-tab' {mode, category}, 'open-match' {category, mode, id}.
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
      busca: () => (matches ? matches.map(m => this.#matchBlock(m, categories, session)).join('') : '<p class="muted hm-msg">Buscando…</p>'),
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
        <div class="hero-stack" aria-hidden="true">📚</div>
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

  /** "Conversaciones finalizadas": las 2 últimas + acceso al historial completo. */
  #closedConversations({ closed }) {
    return `
      <section class="home-matches">
        <div class="hm-head">
          <h2 class="section-title">✅ Conversaciones finalizadas</h2>
          ${closed.length ? `<a class="hm-more" href="#/conversaciones/finalizadas">Ver todas${closed.length > 2 ? ` (${closed.length})` : ''} →</a>` : ''}
        </div>
        ${closed.length
          ? `<div class="conv-list">${closed.slice(0, 2).map(conversationCard).join('')}</div>`
          : '<p class="muted hm-msg">Cuando cierres una conversación, la vas a ver acá.</p>'}
      </section>`;
  }

  // ---------- Coincidencias ----------
  /**
   * Un bloque ("Tienen lo que buscás" o "Buscan lo que vendés") con una pestaña por categoría.
   * @param {object} m  ver HomeMatchesModel.summary(mode)
   */
  #matchBlock({ mode, selected, tabs, current }, categories, session) {
    const byId = Object.fromEntries(categories.map(c => [c.id, c]));
    const cat = byId[selected];
    if (!cat || !current) return '';
    const t = MATCH_TEXTS_BY_CATEGORY[selected][mode];
    let body;
    if (current.loading) body = '<p class="muted hm-msg">Buscando…</p>';
    else if (current.error) body = `<p class="muted hm-msg">${esc(current.error)}</p>`;
    else if (!current.myCount) body = `<p class="muted hm-msg">${t.homeEmptyMine}</p>`;
    else if (!current.preview.people.length) body = `<p class="muted hm-msg">${t.homeEmptyPeople}</p>`;
    else body = `
      <div class="hm-bar">
        ${this.#scope(current.preview, session)}
        <a class="hm-more" href="${cat.routes.matches}/${mode}">Ver todas (${current.peopleCount}) →</a>
      </div>
      <div class="hm-list">${current.preview.people.map(p => this.#matchCard(selected, mode, p, current.myCount, t)).join('')}</div>`;

    return `
      <section class="home-matches">
        <h2 class="section-title">${HOME_MATCH_TITLES[mode]}</h2>
        <nav class="hm-tabs" role="tablist" aria-label="${HOME_MATCH_TITLES[mode]}: categorías">
          ${tabs.map(tab => {
            const c = byId[tab.id];
            const on = tab.id === selected;
            return `
              <button class="hm-tab ${on ? 'on' : ''}" role="tab" aria-selected="${on}"
                      data-action="match-tab" data-mode="${mode}" data-category="${tab.id}">
                <span aria-hidden="true">${c.icon}</span> ${esc(c.label)}
                <span class="hm-tab-n">${tab.loading ? '…' : tab.count}</span>
              </button>`;
          }).join('')}
        </nav>
        ${body}
      </section>`;
  }

  /** "En tu sede (Pilar)" o "En todas las sedes" (con aclaración si en la mía no hay). */
  #scope(preview, session) {
    if (!session.school.campuses.length) return '';
    if (preview.filter === ALL) {
      return `<p class="hm-scope">${session.campus ? `No hay en ${esc(session.campus.name)}, mostramos todas las sedes` : 'Todas las sedes'}</p>`;
    }
    return `<p class="hm-scope">En tu sede · ${esc(session.campus?.name ?? '')}</p>`;
  }

  #matchCard(category, mode, p, total, t) {
    const n = p.matches.length;
    const withTotal = mode === 'tienen';   // "Tiene 3 de tus 5" → 3/5 · "Necesita 3 de tus libros" → 3
    return `
      <button class="hm-card" data-action="open-match" data-category="${category}" data-mode="${mode}" data-id="${esc(p.id)}">
        <span class="member-avatar">${esc(initial(p.name))}</span>
        <span class="match-who">
          <strong>${esc(p.name)}${p.campus ? ` <span class="match-campus">📍 ${esc(p.campus)}</span>` : ''}</strong>
          <small>${t.homeCount(n, total)}</small>
        </span>
        <span class="match-count">${n}${withTotal ? `<small>/${total}</small>` : ''}</span>
      </button>`;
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
