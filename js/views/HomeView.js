import { View } from '../core/View.js';
import { AppStatusModel } from '../models/AppStatusModel.js';
import { SessionModel } from '../models/SessionModel.js';
import { esc } from '../utils/html.js';
import { MATCH_TEXTS_BY_CATEGORY, HOME_MATCH_TITLES } from './matchTexts.js';
import { initial } from './MatchesView.js';
import { ALL } from '../models/BaseMatchesModel.js';
import { conversationCard } from './conversationCard.js';

const STEPS = [
  { icon: '📖', css: 'i1', title: 'Publicá', text: 'Elegí de la lista de la escuela los libros y uniformes que tus hijos ya no usan.' },
  { icon: '🔎', css: 'i2', title: 'Buscá', text: 'Marcá lo que necesitás y mirá quién lo tiene.' },
  { icon: '🤝', css: 'i3', title: 'Coordiná', text: 'Fijate quién tiene o busca lo tuyo e iniciá una conversación por WhatsApp.' },
];

const DB_LABELS = {
  [AppStatusModel.DB.LOADING]: { css: 'wait', text: 'Conectando…' },
  [AppStatusModel.DB.OK]: { css: 'ok', text: 'Conectada' },
  [AppStatusModel.DB.ERROR]: { css: 'err', text: 'Sin conexión' },
  [AppStatusModel.DB.UNCONFIGURED]: { css: 'err', text: 'Sin configurar' },
};

/**
 * Pantalla de inicio.
 * - Sin sesión: portada con "Entrar con Google".
 * - Con sesión y escuela: una fila Compro / Vendo por categoría (js/categories.js) y debajo
 *   los dos bloques de coincidencias ("Tienen lo que buscás" / "Buscan lo que vendés"), con una pestaña
 *   por categoría y las 2 primeras personas de mi sede (o de todas si en mi sede no hay).
 * Acciones que emite: 'login', 'shop' {category, mode: 'compro'|'vendo'},
 *   'match-tab' {mode, category}, 'open-match' {category, mode, id}.
 * (Administrar está en el ícono 🛠️ del encabezado, al lado del nombre de la escuela.)
 */
export class HomeView extends View {
  template({ session, status, categories = [], matches = null, conversations = null }) {
    const ready = session.status === SessionModel.STATUS.READY;
    const body = ready
      ? this.#dashboard(session, categories)
        + (conversations ? this.#openConversations(conversations) : '')
        + (matches ? matches.map(m => this.#matchBlock(m, categories, session)).join('') : '')
        + (conversations ? this.#closedConversations(conversations) : '')
      : this.#landing(session);

    return `
      ${body}
      ${ready && session.isAdmin ? `
        <h2 class="section-title">Estado del sistema</h2>
        <div id="status-card">${this.statusCard(status)}</div>` : ''}`;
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
      <div class="steps">${STEPS.map((s, i) => this.#step(s, i + 1)).join('')}</div>`;
  }

  #dashboard({ fullName }, categories) {
    const firstName = esc(String(fullName || '').split(' ')[0]);
    return `
      <section class="hello">
        <h1>¡Hola, ${firstName}!</h1>
        <p>¿Qué querés hacer hoy?</p>
      </section>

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
  /** "Conversaciones iniciadas": todas las abiertas (si no hay, no se muestra la sección). */
  #openConversations({ open }) {
    if (!open.length) return '';
    return `
      <section class="home-matches">
        <div class="hm-head"><h2 class="section-title">💬 Conversaciones iniciadas</h2></div>
        <div class="conv-list">${open.map(conversationCard).join('')}</div>
      </section>`;
  }

  /** "Conversaciones finalizadas": las 2 últimas + acceso al historial completo. */
  #closedConversations({ closed }) {
    if (!closed.length) return '';
    return `
      <section class="home-matches">
        <div class="hm-head">
          <h2 class="section-title">✅ Conversaciones finalizadas</h2>
          <a class="hm-more" href="#/conversaciones/finalizadas">Ver todas${closed.length > 2 ? ` (${closed.length})` : ''} →</a>
        </div>
        <div class="conv-list">${closed.slice(0, 2).map(conversationCard).join('')}</div>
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

  #step({ icon, css, title, text }, n) {
    return `
      <div class="step"><span class="step-n">${n}</span>
        <div class="step-ico ${css}">${icon}</div>
        <h3>${title}</h3>
        <p>${text}</p>
      </div>`;
  }
}
