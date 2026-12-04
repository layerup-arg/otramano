import { View } from '../core/View.js';
import { esc } from '../utils/html.js';
import { bookInfo } from './bookInfo.js';
import { ROLE, formatDate } from './conversationCard.js';

/**
 * Detalle de una conversación (#/conversacion/:id).
 * Abierta: marcar libro por libro, "compré/vendí todo", cerrar, abrir WhatsApp.
 * Cerrada: solo historial (comprado / vendido / ignorado).
 *
 * Acciones que emite:
 *   'mark' {book, done}  ·  'mark-all'  ·  'close'  ·  'whatsapp'
 */
export class ConversationView extends View {
  template({ conv, loading, error, notice, busy, gradeNames }) {
    if (loading && !conv) return '<p class="muted pad">Cargando conversación…</p>';
    if (!conv) {
      return `
        <a class="back" href="#/">← Inicio</a>
        <section class="card narrow">
          <h1 class="card-title">No encontramos esa conversación</h1>
          <a class="btn btn-primary block" href="#/">Volver al inicio</a>
        </section>`;
    }
    const r = ROLE[conv.role];
    const first = conv.other.name.split(' ')[0];
    const closed = Boolean(conv.closedAt);
    const pending = conv.books.filter(b => b.mine !== 'done').length;
    const isBusy = key => busy === `${conv.id}:${key}`;
    const anyBusy = Boolean(busy);

    return `
      <a class="back" href="${closed ? '#/conversaciones/finalizadas' : '#/'}">← ${closed ? 'Conversaciones finalizadas' : 'Inicio'}</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">${esc(conv.other.name)}</h1>
          <p class="page-lead">
            <span class="conv-badge ${conv.role}">${r.badge}</span>
            ${r.verb} ${esc(first)} · iniciada el ${formatDate(conv.createdAt)}
            ${closed ? ` · finalizada el ${formatDate(conv.closedAt)}` : ''}
          </p>
        </div>
      </div>
      ${error ? `<div class="alert" role="alert">${esc(error)}</div>` : ''}
      ${notice ? `<div class="notice" role="status">✓ ${esc(notice)}</div>` : ''}
      ${conv.otherClosedAt && !closed ? `<p class="conv-info">ℹ️ ${esc(first)} ya dio por terminada la conversación de su lado.</p>` : ''}

      ${closed ? '' : `
        <div class="conv-actions">
          <button class="btn btn-wa" data-action="whatsapp" ${anyBusy ? 'disabled' : ''}>💬 Escribirle por WhatsApp</button>
        </div>`}

      <section class="panel">
        <div class="panel-head">
          <h2>Libros solicitados</h2>
          <span class="panel-head-right">
            <span class="muted">${closed
              ? `${conv.doneCount} de ${conv.books.length} ${r.counted}`
              : `${r.counted[0].toUpperCase() + r.counted.slice(1)}: ${conv.doneCount} de ${conv.books.length}`}</span>
            ${!closed && pending ? `
              <button class="btn btn-light sm" data-action="mark-all" ${anyBusy ? 'disabled' : ''}>${isBusy('all') ? 'Guardando…' : r.all}</button>` : ''}
          </span>
        </div>
        <ul class="book-list">
          ${conv.books.map(b => this.#row(b, conv, r, first, closed, isBusy(b.id), anyBusy, gradeNames)).join('')}
        </ul>
      </section>

      ${closed ? '' : `
        <div class="conv-close">
          <button class="btn btn-light block" data-action="close" ${anyBusy ? 'disabled' : ''}>
            ${isBusy('close') ? 'Cerrando…' : '✓ Cerrar conversación'}
          </button>
          <small class="muted">La das por concluida: pasa a "Conversaciones finalizadas". Los libros que no marcaste quedan como ignorados. Solo cambia tu lado, no el de ${esc(first)}.</small>
        </div>`}`;
  }

  #row(b, conv, r, first, closed, busy, anyBusy, gradeNames) {
    const done = b.mine === 'done';
    const tags = [
      gradeNames[b.grade_id] ? `<span class="tag">${esc(gradeNames[b.grade_id])}</span>` : '',
      b.theirs === 'done' ? `<span class="tag ok">${esc(first)} ${r.otherDone}</span>` : '',
    ].join('');
    let action;
    if (closed) {
      action = done
        ? `<span class="conv-status done">✓ ${r.done}</span>`
        : '<span class="conv-status ignored">Ignorado</span>';
    } else if (done) {
      action = `
        <span class="conv-status done">✓ ${r.done}</span>
        <button class="link-btn inline small" data-action="mark" data-book="${b.id}" data-done="false" ${anyBusy ? 'disabled' : ''}>${busy ? '…' : 'Deshacer'}</button>`;
    } else {
      action = `<button class="btn btn-primary sm" data-action="mark" data-book="${b.id}" data-done="true" ${anyBusy ? 'disabled' : ''}>${busy ? '…' : r.doneBtn}</button>`;
    }
    return `
      <li class="book-row sell-row ${done ? 'is-mine' : ''}">
        <div class="book-main">${bookInfo(b, { tags })}</div>
        <div class="sell-actions">${action}</div>
      </li>`;
  }
}
