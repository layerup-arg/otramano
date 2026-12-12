import { View } from '../core/View.js';
import { esc } from '../utils/html.js';
import { bookInfo } from './bookInfo.js';
import { uniformInfo } from './uniformInfo.js';
import { ROLE, formatDate, itemsTitle } from './conversationCard.js';
import { matchBox } from './matchBox.js';

/**
 * Detalle de una conversación (#/conversacion/:id). Puede tener libros y prendas de uniforme.
 * Abierta: marcar uno por uno, "compré/vendí todo", cerrar, abrir WhatsApp.
 * Cerrada: solo historial (comprado / vendido / ignorado).
 * Abierta, abajo y plegado: lo de mi lista que la otra persona no tiene y lo otro que vende (o busca).
 *
 * Acciones que emite:
 *   'mark' {key, done}   (key del libro o la prenda, ver ConversationsModel)  ·  'mark-all'  ·  'close'  ·  'whatsapp'
 */
export class ConversationView extends View {
  template({ conv, loading, error, notice, busy, gradeNames, more = [] }) {
    if (loading && !conv) return '<p class="muted pad">Cargando conversación…</p>';
    if (!conv) {
      return `
        <a class="back" href="#/coordina">← Coordiná</a>
        <section class="card narrow">
          <h1 class="card-title">No encontramos esa conversación</h1>
          <a class="btn btn-primary block" href="#/">Volver al inicio</a>
        </section>`;
    }
    const r = ROLE[conv.role];
    const first = conv.other.name.split(' ')[0];
    const closed = Boolean(conv.closedAt);
    const pending = conv.items.filter(i => i.mine !== 'done').length;
    const isBusy = key => busy === `${conv.id}:${key}`;
    const anyBusy = Boolean(busy);

    return `
      <a class="back" href="${closed ? '#/conversaciones/finalizadas' : '#/coordina'}">← ${closed ? 'Conversaciones finalizadas' : 'Coordiná'}</a>
      <div class="page-head">
        <div>
          <h1 class="page-title person-title">${esc(conv.other.name)}</h1>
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
          <h2>${itemsTitle(conv.counts)}</h2>
          <span class="panel-head-right">
            <span class="muted">${closed
              ? `${conv.doneCount} de ${conv.items.length} ${r.counted}`
              : `${r.counted[0].toUpperCase() + r.counted.slice(1)}: ${conv.doneCount} de ${conv.items.length}`}</span>
            ${!closed && pending ? `
              <button class="btn btn-light sm" data-action="mark-all" ${anyBusy ? 'disabled' : ''}>${isBusy('all') ? 'Guardando…' : r.all}</button>` : ''}
          </span>
        </div>
        <ul class="book-list">
          ${conv.items.map(i => this.#row(i, conv, r, first, closed, isBusy(i.key), anyBusy, gradeNames)).join('')}
        </ul>
      </section>

      ${this.#more(more, first, gradeNames)}

      ${closed ? '' : `
        <div class="conv-close">
          <button class="btn btn-light block" data-action="close" ${anyBusy ? 'disabled' : ''}>
            ${isBusy('close') ? 'Cerrando…' : '✓ Cerrar conversación'}
          </button>
          <small class="muted">La das por concluida: pasa a "Conversaciones finalizadas". Lo que no marcaste queda como ignorado. Solo cambia tu lado, no el de ${esc(first)}.</small>
        </div>`}`;
  }

  #row(b, conv, r, first, closed, busy, anyBusy, gradeNames) {
    const done = b.mine === 'done';
    const theirs = b.theirs === 'done' ? `<span class="tag ok">${esc(first)} ${r.otherDone}</span>` : '';
    let action;
    if (closed) {
      action = done
        ? `<span class="conv-status done">✓ ${r.done}</span>`
        : '<span class="conv-status ignored">Ignorado</span>';
    } else if (done) {
      action = `
        <span class="conv-status done">✓ ${r.done}</span>
        <button class="link-btn inline small" data-action="mark" data-key="${esc(b.key)}" data-done="false" ${anyBusy ? 'disabled' : ''}>${busy ? '…' : 'Deshacer'}</button>`;
    } else {
      action = `<button class="btn btn-primary sm" data-action="mark" data-key="${esc(b.key)}" data-done="true" ${anyBusy ? 'disabled' : ''}>${busy ? '…' : r.doneBtn}</button>`;
    }
    return `
      <li class="book-row sell-row ${done ? 'is-mine' : ''}">
        <div class="book-main">${this.#info(b, theirs, gradeNames)}</div>
        <div class="sell-actions">${action}</div>
      </li>`;
  }

  /** El resto de lo de la otra persona (lo que no coincide), plegado. */
  #more(more, first, gradeNames) {
    if (!more.length) return '';
    const row = (m, e) => (m.kind === 'uniform'
      ? uniformInfo(e, { condition: e.condition ? m.conditionLabel(e.condition) : '' })
      : bookInfo(e, { tags: gradeNames[e.grade_id] ? `<span class="tag">${esc(gradeNames[e.grade_id])}</span>` : '' }));
    return `
      <div class="conv-more">
        <div class="match-divider"><span>Lo demás de ${esc(first)}</span></div>
        ${more.map(m => `
          ${m.missing.length ? matchBox({ cls: 'no', title: m.texts.secNo, rows: m.missing.map(e => row(m, e)), icon: '✗', id: `conv-${m.kind}-no` }) : ''}
          ${m.others.length ? matchBox({ cls: 'other', title: m.texts.secOther, rows: m.others.map(e => row(m, e)), icon: '•', id: `conv-${m.kind}-other` }) : ''}`).join('')}
      </div>`;
  }

  /** Libro o prenda, con la marca de la otra persona como etiqueta. */
  #info(item, theirs, gradeNames) {
    if (item.kind === 'uniform') return uniformInfo(item, { tags: theirs });
    const grade = gradeNames[item.grade_id] ? `<span class="tag">${esc(gradeNames[item.grade_id])}</span>` : '';
    return bookInfo(item, { tags: grade + theirs });
  }
}
