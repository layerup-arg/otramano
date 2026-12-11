import { View } from '../core/View.js';
import { esc } from '../utils/html.js';
import { formatPrice } from '../utils/format.js';
import { bookInfo } from './bookInfo.js';
import { priceNote } from './priceNote.js';
import { MATCH_TEXTS } from './matchTexts.js';
import { ALL } from '../models/BaseMatchesModel.js';

/**
 * Pantalla completa de coincidencias de libros (#/coincidencias/tienen y #/coincidencias/necesitan).
 * Filtro por sede arriba; tocar una persona abre un panel con sus libros.
 * Otras categorías (uniformes) heredan y cambian `texts()` y `itemInfo()`.
 *
 * Acciones que emite:
 *   'filter' {value}  sede elegida (id o 'all')
 *   'toggle' {id}     abrir/cerrar el panel de una persona
 *   'contact' {id}    iniciar contacto por WhatsApp
 */
export class MatchesView extends View {
  /** Textos del sentido elegido (ver matchTexts.js). */
  texts(mode) {
    return MATCH_TEXTS[mode];
  }

  /** Contenido de un renglón de la lista de artículos. */
  itemInfo(b, s) {
    return bookInfo(b, { tags: `<span class="tag">${esc(s.gradeNames[b.grade_id] ?? '')}</span>` });
  }

  template(s) {
    const t = this.texts(s.mode);
    const back = t.back ?? { href: '#/busca', label: 'Buscá' };
    return `
      <a class="back" href="${back.href}">← ${back.label}</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">${t.title}</h1>
          <p class="page-lead">${t.lead} Tocá una persona para ver el detalle.</p>
        </div>
      </div>
      ${priceNote()}
      ${s.error ? `<div class="alert" role="alert">${esc(s.error)}</div>` : ''}
      ${this.#body(s, t)}`;
  }

  #body(s, t) {
    if (s.loading) return '<p class="muted pad">Buscando coincidencias…</p>';
    if (!s.mine.length) {
      const e = t.emptyMine;
      return this.#emptyCard(e.icon, e.title, e.text, `<a class="btn btn-primary block" href="${e.href}">${e.cta}</a>`);
    }
    if (!s.people.length) {
      const e = t.emptyPeople(s.mine.length);
      return this.#emptyCard(e.icon, e.title, e.text, '<a class="btn btn-light block" href="#/">Volver al inicio</a>');
    }
    const total = s.mine.length;
    const people = s.visiblePeople;
    return `
      ${this.#filters(s)}
      <p class="match-summary muted">${t.mine(total)} ·
        ${people.length} ${people.length === 1 ? 'persona' : 'personas'}${s.filter === ALL ? '' : ` en ${esc(this.#campusName(s, s.filter))}`}</p>
      ${people.length ? `
        <ul class="match-list">
          ${people.map((p, i) => this.#person(p, i, total, s, t)).join('')}
        </ul>` : `
        <p class="match-none">No hay coincidencias en esta sede. <button class="link-btn inline" data-action="filter" data-value="${ALL}">Ver todas las sedes</button></p>`}`;
  }

  #filters(s) {
    if (!s.campuses.length) return '';
    const counts = s.countByCampus;
    const chip = (value, label, n) => `
      <button class="filter-chip ${String(s.filter) === String(value) ? 'active' : ''}" data-action="filter" data-value="${value}"
              aria-pressed="${String(s.filter) === String(value)}">
        ${esc(label)}${value === s.myCampusId ? ' <span class="fc-mine">· tu sede</span>' : ''}
        <span class="fc-n">${n ?? 0}</span>
      </button>`;
    return `
      <nav class="filter-bar" aria-label="Filtrar por sede">
        <span class="filter-label">Sede:</span>
        ${s.campuses.map(c => chip(c.id, c.name, counts[c.id])).join('')}
        ${chip(ALL, 'Todas', counts[ALL])}
      </nav>`;
  }

  #campusName(s, id) {
    return s.campuses.find(c => c.id === id)?.name ?? '';
  }

  #emptyCard(icon, title, text, cta) {
    return `
      <section class="card narrow">
        <div class="step-ico i2 big">${icon}</div>
        <h2 class="card-title">${title}</h2>
        <p class="card-text">${text}</p>
        ${cta}
      </section>`;
  }

  #person(p, index, total, s, t) {
    const n = p.matches.length;
    const open = p.id === s.openId;
    const pct = Math.round((n / total) * 100);
    return `
      <li class="match-card ${open ? 'open' : ''}" id="person-${esc(p.id)}">
        <button class="match-head" data-action="toggle" data-id="${esc(p.id)}" aria-expanded="${open}">
          <span class="match-rank">${index + 1}</span>
          <span class="member-avatar">${esc(initial(p.name))}</span>
          <span class="match-who">
            <strong>${esc(p.name)}${p.campus ? ` <span class="match-campus">📍 ${esc(p.campus)}</span>` : ''}</strong>
            <small>${t.count(n, total)}${p.matchTotal ? ` · ${formatPrice(p.matchTotal)} de referencia` : ''}</small>
            <span class="match-meter" aria-hidden="true"><span style="width:${pct}%"></span></span>
          </span>
          <span class="match-count" title="Coincidencias">${n}<small>/${total}</small></span>
          <span class="chev" aria-hidden="true">${open ? '▴' : '▾'}</span>
        </button>
        ${open ? this.#detail(p, s, t) : ''}
      </li>`;
  }

  #detail(p, s, t) {
    const list = (books, icon) => `
      <ul class="match-books">
        ${books.map(b => `
          <li class="book-row">
            <span class="mb-ico" aria-hidden="true">${icon}</span>
            <div class="book-main">${this.itemInfo(b, s)}</div>
          </li>`).join('')}
      </ul>`;
    const section = (cls, title, books, icon) => `
      <section class="match-box ${cls}">
        <h3 class="match-sec">${title} <span>${books.length}</span></h3>
        ${list(books, icon)}
      </section>`;
    const contacting = s.contactingId === p.id;
    return `
      <div class="match-detail">
        <div class="match-contact">
          <button class="btn btn-wa" data-action="contact" data-id="${esc(p.id)}" ${contacting ? 'disabled' : ''}>
            ${contacting ? 'Abriendo WhatsApp…' : '💬 Iniciar contacto por WhatsApp'}
          </button>
          <small>${esc(t.contactHint(p.name.split(' ')[0], p.matches.length))}</small>
        </div>
        ${section('yes', t.secYes, p.matches, '✓')}
        ${p.missing.length ? section('no', t.secNo, p.missing, '✗') : `<p class="match-all">${t.allMatch}</p>`}
        ${p.others.length ? `
          <div class="match-divider"><span>${t.divider}</span></div>
          ${section('other', t.secOther, p.others, '•')}` : ''}
      </div>`;
  }

  afterRender(s) {
    // Viniendo del inicio con una persona elegida: llevarla a la vista.
    if (s.scrollToOpen && s.openId) {
      this.root.querySelector(`#person-${CSS.escape(s.openId)}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }
}

export function initial(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}
