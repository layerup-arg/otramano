import { View } from '../core/View.js';
import { AppStatusModel } from '../models/AppStatusModel.js';
import { SessionModel } from '../models/SessionModel.js';
import { esc } from '../utils/html.js';
import { MATCH_TEXTS } from './matchTexts.js';
import { initial } from './MatchesView.js';
import { ALL } from '../models/MatchesModel.js';
import { conversationCard } from './conversationCard.js';

const STEPS = [
  { icon: '📖', css: 'i1', title: 'Publicá', text: 'Elegí de la lista del grado los libros que tu hijo ya usó.' },
  { icon: '🔎', css: 'i2', title: 'Buscá', text: 'Marcá los libros que necesitás y mirá quién los tiene.' },
  { icon: '🤝', css: 'i3', title: 'Coordiná', text: 'Fijate quién tiene o busca tus libros e iniciá una conversación por WhatsApp.' },
];

/** Filas de "¿Qué querés hacer hoy?": una por categoría de artículos de la comunidad. */
const CATEGORIES = [
  { id: 'libros', icon: '📚', css: 'i2', label: 'Libros' },
  { id: 'uniformes', icon: '👕', css: 'i1', label: 'Uniformes' },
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
 * - Con sesión y escuela: accesos a Compro / Vendo (y Admin si corresponde) y debajo
 *   las dos secciones de coincidencias ("Quién tiene tus libros" / "Quién necesita tus libros")
 *   con las 2 primeras personas de mi sede (o de todas si en mi sede no hay).
 * Acciones que emite: 'login', 'shop' {category, mode: 'compro'|'vendo'}, 'open-match' {mode, id}.
 * (Administrar está en el ícono 🛠️ del encabezado, al lado del nombre de la escuela.)
 */
export class HomeView extends View {
  template({ session, status, matches = null, conversations = null }) {
    const ready = session.status === SessionModel.STATUS.READY;
    const body = ready
      ? this.#dashboard(session)
        + (conversations ? this.#openConversations(conversations) : '')
        + (matches ? this.#matches(matches, session) : '')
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
        <h1>Los libros también <em>pasan de grado.</em></h1>
        <p>Encontrá los libros que pide la escuela entre las familias del grado anterior, y pasale los tuyos a las del grado siguiente.</p>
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

  #dashboard({ fullName }) {
    const firstName = esc(String(fullName || '').split(' ')[0]);
    return `
      <section class="hello">
        <h1>¡Hola, ${firstName}!</h1>
        <p>¿Qué querés hacer hoy?</p>
      </section>

      <div class="shop-list">
        ${CATEGORIES.map(c => `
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
  /** @param {{tienen: object, necesitan: object}} matches  ver HomeController.#matchesData */
  #matches(matches, session) {
    return ['tienen', 'necesitan'].map(mode => this.#matchSection(mode, matches[mode], session)).join('');
  }

  #matchSection(mode, m, session) {
    const t = MATCH_TEXTS[mode];
    const href = `#/coincidencias/${mode}`;
    let body;
    if (m.loading) body = '<p class="muted hm-msg">Buscando…</p>';
    else if (m.error) body = `<p class="muted hm-msg">${esc(m.error)}</p>`;
    else if (!m.myCount) body = `<p class="muted hm-msg">${t.homeEmptyMine}</p>`;
    else if (!m.preview.people.length) body = `<p class="muted hm-msg">${t.homeEmptyPeople}</p>`;
    else body = `
      ${this.#scope(m.preview, session)}
      <div class="hm-list">${m.preview.people.map(p => this.#matchCard(mode, p, m.myCount, t)).join('')}</div>`;

    const more = !m.loading && m.peopleCount > 0;
    return `
      <section class="home-matches">
        <div class="hm-head">
          <h2 class="section-title">${t.icon} ${t.title}</h2>
          ${more ? `<a class="hm-more" href="${href}">Ver más${m.peopleCount > m.preview.people.length ? ` (${m.peopleCount})` : ''} →</a>` : ''}
        </div>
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

  #matchCard(mode, p, total, t) {
    const n = p.matches.length;
    return `
      <button class="hm-card" data-action="open-match" data-mode="${mode}" data-id="${esc(p.id)}">
        <span class="member-avatar">${esc(initial(p.name))}</span>
        <span class="match-who">
          <strong>${esc(p.name)}${p.campus ? ` <span class="match-campus">📍 ${esc(p.campus)}</span>` : ''}</strong>
          <small>${t.count(n, total)}</small>
          <span class="match-meter" aria-hidden="true"><span style="width:${Math.round((n / total) * 100)}%"></span></span>
        </span>
        <span class="match-count">${n}<small>/${total}</small></span>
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
