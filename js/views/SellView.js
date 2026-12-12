import { View } from '../core/View.js';
import { BULK } from '../models/SellModel.js';
import { esc } from '../utils/html.js';
import { gradeTabLabel } from '../utils/grades.js';
import { bookInfo } from './bookInfo.js';
import { priceNote } from './priceNote.js';
import { matchLink, MATCH_LINKS } from './matchLink.js';

const STATUS_OPTIONS = [
  { value: 'available', label: 'Disponible' },
  { value: 'reserved', label: 'Reservado' },
  { value: 'sold', label: 'Vendido' },
];

/**
 * Pantalla "Vendo".
 *
 * Acciones que emite:
 *   'grade' {id}
 *   'offer' {id}                 publicar libro (id = book id)
 *   'status' {id, status}        cambiar estado (id = offer id)
 *   'offer-all' · 'remove-all'   publicar / quitar todos los libros del grado
 *   'remove' {id}                quitar publicación (id = offer id)
 */
export class SellView extends View {
  template(s) {
    return `
      <a class="back" href="#/publica">← Publicá</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">Vendo</h1>
          <p class="page-lead">Marcá "Lo vendo" en los libros que ya usaste y querés pasar.</p>
          ${matchLink(MATCH_LINKS.libros.vendo)}
        </div>
      </div>
      ${priceNote()}

      ${s.error ? `<div class="alert" role="alert">${esc(s.error)}</div>` : ''}
      ${s.notice ? `<div class="notice" role="status">✓ ${esc(s.notice)}</div>` : ''}

      ${this.#tabs(s.grades, s.gradeId)}
      ${this.#bookPanel(s)}
      ${this.#bar(s)}`;
  }

  // ------------------------------------------------------------------
  #tabs(grades, gradeId) {
    if (!grades.length) return '';
    return `
      <nav class="tabs" aria-label="Grados">
        ${grades.map(g => `
          <button class="tab ${g.id === gradeId ? 'active' : ''} ${g.bookCount ? '' : 'no-books'}" data-action="grade" data-id="${g.id}">
            ${esc(gradeTabLabel(g.name))}
            ${g.myCount ? `<span class="badge">${g.myCount}</span>` : ''}
          </button>`).join('')}
      </nav>`;
  }

  #bookPanel({ grades, gradeId, books, loading, offerByBook, wantCounts, busyBookId }) {
    const grade = grades.find(g => g.id === gradeId);
    if (!grade) return '<p class="muted pad">Tu escuela todavía no cargó grados.</p>';
    const mine = books.filter(b => offerByBook[b.id] && offerByBook[b.id].status !== 'sold').length;
    const anyOffer = books.some(b => offerByBook[b.id]);
    return `
      <section class="panel">
        <div class="panel-head">
          <h2>${esc(grade.name)}</h2>
          <span class="panel-head-right">
            <span class="muted">${mine ? `ofrecés ${mine} de ${books.length}` : `${books.length} ${books.length === 1 ? 'libro' : 'libros'}`}</span>
            ${!loading && books.length ? `
              <span class="bulk-actions">
                ${mine < books.length
                  ? `<button class="btn btn-light sm" data-action="offer-all" ${busyBookId ? 'disabled' : ''}>Vendo todos</button>` : ''}
                ${anyOffer
                  ? `<button class="link-btn inline small" data-action="remove-all" ${busyBookId ? 'disabled' : ''}>Quitar todos</button>` : ''}
              </span>` : ''}
          </span>
        </div>
        ${loading ? '<p class="muted pad">Cargando…</p>'
          : !books.length ? `<p class="muted pad">La escuela todavía no cargó libros para ${esc(grade.name)}.</p>`
          : `<ul class="book-list">${books.map(b => this.#row(b, offerByBook[b.id], wantCounts[b.id], busyBookId === b.id || busyBookId === BULK)).join('')}</ul>`}
      </section>`;
  }

  #row(book, offer, wanted = 0, busy) {
    const open = offer && offer.status !== 'sold';
    return `
      <li class="book-row sell-row ${open ? 'is-mine' : ''}">
        <div class="book-main">
          ${bookInfo(book, { tags: [
            wanted
              ? `<span class="tag hot">${wanted} ${wanted === 1 ? 'usuario lo quiere' : 'usuarios lo quieren'}</span>`
              : '<span class="tag">nadie lo pidió todavía</span>',
            offer?.status === 'sold' ? '<span class="tag">ya vendiste uno</span>' : '',
          ].join('') })}
        </div>
        <div class="sell-actions">
          ${open ? this.#statusControl(offer, book, busy) : `
            <button class="btn btn-primary sm" data-action="offer" data-id="${book.id}"
                    ${busy ? 'disabled' : ''}>
              ${busy ? '…' : offer ? 'Vendo otro' : 'Lo vendo'}
            </button>`}
        </div>
      </li>`;
  }

  /** Barra flotante: cuántos libros ofrezco. */
  #bar({ openCount }) {
    return `
      <div class="action-bar">
        <div class="bar-info">
          <strong>${openCount} ${openCount === 1 ? 'libro publicado' : 'libros publicados'}</strong>
          <span class="muted">${openCount ? 'Se guarda solo' : 'Tocá "Lo vendo" para publicar'}</span>
        </div>
      </div>`;
  }

  #statusControl(offer, book, busy) {
    return `
      <div class="segmented" role="group" aria-label="Estado de ${esc(book.title)}">
        ${STATUS_OPTIONS.map(o => `
          <button class="seg ${offer.status === o.value ? 'on' : ''} ${o.value}" data-action="status"
                  data-id="${offer.id}" data-status="${o.value}" ${busy ? 'disabled' : ''}>${o.label}</button>`).join('')}
      </div>
      <button class="link-btn inline small" data-action="remove" data-id="${offer.id}" ${busy ? 'disabled' : ''}>Quitar</button>`;
  }
}
