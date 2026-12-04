/**
 * Textos de cada sentido de las coincidencias (los usa el inicio y la pantalla de detalle).
 * Clave = MatchesModel.MODE ('tienen' | 'necesitan').
 */
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const MATCH_TEXTS = {
  tienen: {
    icon: '📗',
    title: 'Quién tiene tus libros',
    lead: 'Personas que venden libros de tu lista, ordenadas por cuántos tienen, para que le compres lo más posible a la misma persona.',
    mine: n => `Tu lista: <strong>${plural(n, 'libro', 'libros')}</strong>`,
    count: (n, total) => `Tiene ${n} de tus ${plural(total, 'libro', 'libros')}`,
    secYes: 'Tiene de tu lista',
    secNo: 'De tu lista no tiene',
    secOther: 'También vende',
    divider: 'Otros libros que vende',
    allMatch: '🎉 Tiene todos los libros de tu lista',
    contactHint: (name, n) => `Le escribís a ${name} con un saludo y ${n === 1 ? 'el libro' : `los ${n} libros`} de tu lista que tiene.`,
    emptyMine: { icon: '🔎', title: 'Tu lista está vacía', text: 'Tocá "Lo quiero" en los libros que necesitás y te mostramos quién los tiene.', cta: 'Ir a Compro', href: '#/compro' },
    emptyPeople: n => ({ icon: '⏳', title: 'Todavía nadie los tiene', text: `Ningún usuario publicó todavía libros de tu lista (${n}). Volvé a mirar en unos días.` }),
    homeEmptyMine: 'Marcá en <a href="#/compro">Compro</a> los libros que necesitás y acá te mostramos quién los tiene.',
    homeEmptyPeople: 'Todavía nadie publicó libros de tu lista.',
  },
  necesitan: {
    icon: '📙',
    title: 'Quién necesita tus libros',
    lead: 'Personas que buscan libros que vos vendés, ordenadas por cuántos de los tuyos necesitan.',
    mine: n => `Publicás <strong>${plural(n, 'libro', 'libros')}</strong>`,
    count: (n, total) => `Busca ${n} de tus ${plural(total, 'libro', 'libros')}`,
    secYes: 'Busca de los tuyos',
    secNo: 'De los tuyos no busca',
    secOther: 'También busca',
    divider: 'Otros libros que busca',
    allMatch: '🎉 Busca todos los libros que publicás',
    contactHint: (name, n) => `Le escribís a ${name} ofreciéndole ${n === 1 ? 'el libro' : `los ${n} libros`} tuyos que busca.`,
    emptyMine: { icon: '📖', title: 'No publicaste libros', text: 'Tocá "Lo vendo" en los libros que ya usaron y te mostramos quién los necesita.', cta: 'Ir a Vendo', href: '#/vendo' },
    emptyPeople: n => ({ icon: '⏳', title: 'Todavía nadie los busca', text: `Nadie marcó todavía los libros que publicás (${n}). Volvé a mirar en unos días.` }),
    homeEmptyMine: 'Publicá en <a href="#/vendo">Vendo</a> los libros que ya usaron y acá te mostramos quién los necesita.',
    homeEmptyPeople: 'Todavía nadie busca los libros que publicás.',
  },
};
