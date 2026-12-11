import { esc } from '../utils/html.js';
import { initial } from './MatchesView.js';
import { ConversationsModel } from '../models/ConversationsModel.js';

/** Textos según si en la conversación compro o vendo. */
export const ROLE = {
  buyer: { badge: 'Comprás', verb: 'Le comprás a', done: 'Comprado', doneBtn: 'Lo compré', all: 'Compré todo', counted: 'comprados', otherDone: 'lo marcó como vendido' },
  seller: { badge: 'Vendés', verb: 'Le vendés a', done: 'Vendido', doneBtn: 'Lo vendí', all: 'Vendí todo', counted: 'vendidos', otherDone: 'lo marcó como comprado' },
};

/** "Libros solicitados", "Prendas solicitadas" o "Solicitados" (si hay de los dos). */
export function itemsTitle(counts) {
  return { book: 'Libros solicitados', uniform: 'Prendas solicitadas' }[ConversationsModel.onlyKind(counts)] ?? 'Solicitados';
}

export const formatDate = iso => (iso ? new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }) : '');

/**
 * Lo que hizo la otra persona (solo en las abiertas): "Fede cerró la conversación · marcó 3 libros como vendidos".
 */
export function otherActivity(c) {
  const first = esc(c.other.name.split(' ')[0]);
  const parts = [];
  if (c.otherClosedAt) parts.push('cerró la conversación');
  const n = c.otherDone.book + c.otherDone.uniform;
  if (n) {
    const how = c.role === 'buyer' ? (n === 1 ? 'vendido' : 'vendidos') : (n === 1 ? 'comprado' : 'comprados');
    parts.push(`marcó ${ConversationsModel.describe(c.otherDone)} como ${how}`);
  }
  return parts.length
    ? `<small class="conv-other on">🔔 ${first} ${parts.join(' y ')}</small>`
    : `<small class="conv-other">${first} todavía no marcó nada</small>`;
}

/**
 * Tarjeta de una conversación (inicio y listado de finalizadas). Es un link al detalle.
 * Muestra: la otra persona, si compro o vendo, y cuántos libros y prendas se pidieron.
 */
export function conversationCard(c) {
  const r = ROLE[c.role];
  const n = c.items.length;
  const unit = { book: ['libro', 'libros'], uniform: ['prenda', 'prendas'] }[ConversationsModel.onlyKind(c.counts)] ?? ['artículo', 'artículos'];
  const doneTxt = `${c.doneCount} ${c.doneCount === 1 ? r.done.toLowerCase() : r.counted}`;
  const ignored = n - c.doneCount;
  const detail = c.closedAt
    ? `${doneTxt}${ignored ? ` · ${ignored} ${ignored === 1 ? 'ignorado' : 'ignorados'}` : ''}`
    : c.doneCount ? doneTxt : 'Sin marcar todavía';
  return `
    <a class="conv-card ${c.closedAt ? 'closed' : ''}" href="#/conversacion/${c.id}">
      <span class="member-avatar">${esc(initial(c.other.name))}</span>
      <span class="conv-who">
        <strong>${esc(c.other.name)} <span class="conv-badge ${c.role}">${r.badge}</span></strong>
        <small>${ConversationsModel.describe(c.counts)} · ${esc(detail)}</small>
        ${c.closedAt ? `<small class="conv-when">Finalizada el ${formatDate(c.closedAt)}</small>` : otherActivity(c)}
      </span>
      <span class="conv-n">${n}<small>${unit[n === 1 ? 0 : 1]}</small></span>
    </a>`;
}
