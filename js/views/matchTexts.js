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
    homeCount: (n, total) => `Tiene ${n} de tus ${plural(total, 'libro', 'libros')}`,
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
    homeCount: n => `Necesita ${n} de tus libros`,
  },
};

/** Lo mismo para los uniformes (pantallas #/uniformes/coincidencias/…). Coinciden prenda y talle. */
export const UNIFORM_MATCH_TEXTS = {
  tienen: {
    icon: '👕',
    title: 'Quién tiene tus uniformes',
    lead: 'Personas que venden prendas que buscás, en el mismo talle, ordenadas por cuántas tienen.',
    back: { href: '#/uniformes/compro', label: 'Compro uniformes' },
    mine: n => `Buscás <strong>${plural(n, 'prenda', 'prendas')}</strong>`,
    count: (n, total) => `Tiene ${n} de tus ${plural(total, 'prenda', 'prendas')}`,
    secYes: 'Tiene de lo que buscás',
    secNo: 'De lo que buscás no tiene',
    secOther: 'También vende',
    divider: 'Otras prendas que vende',
    allMatch: '🎉 Tiene todas las prendas que buscás',
    contactHint: (name, n) => `Le escribís a ${name} con un saludo y ${n === 1 ? 'la prenda' : `las ${n} prendas`} que buscás y tiene.`,
    emptyMine: { icon: '🔎', title: 'No buscás uniformes', text: 'Marcá en Compro uniformes la prenda y el talle que necesitás y te mostramos quién los tiene.', cta: 'Ir a Compro uniformes', href: '#/uniformes/compro' },
    emptyPeople: n => ({ icon: '⏳', title: 'Todavía nadie las tiene', text: `Nadie publicó todavía las prendas que buscás (${n}) en ese talle. Volvé a mirar en unos días.` }),
    homeEmptyMine: 'Marcá en <a href="#/uniformes/compro">Compro uniformes</a> lo que necesitás y acá te mostramos quién lo tiene.',
    homeEmptyPeople: 'Todavía nadie publicó prendas que buscás.',
    homeCount: (n, total) => `Tiene ${n} de tus ${plural(total, 'prenda', 'prendas')}`,
  },
  necesitan: {
    icon: '👕',
    title: 'Quién necesita tus uniformes',
    lead: 'Personas que buscan prendas que vos vendés, en el mismo talle, ordenadas por cuántas de las tuyas necesitan.',
    back: { href: '#/uniformes/vendo', label: 'Vendo uniformes' },
    mine: n => `Publicás <strong>${plural(n, 'prenda', 'prendas')}</strong>`,
    count: (n, total) => `Busca ${n} de tus ${plural(total, 'prenda', 'prendas')}`,
    secYes: 'Busca de las tuyas',
    secNo: 'De las tuyas no busca',
    secOther: 'También busca',
    divider: 'Otras prendas que busca',
    allMatch: '🎉 Busca todas las prendas que publicás',
    contactHint: (name, n) => `Le escribís a ${name} ofreciéndole ${n === 1 ? 'la prenda' : `las ${n} prendas`} tuyas que busca.`,
    emptyMine: { icon: '👕', title: 'No publicaste uniformes', text: 'Publicá en Vendo uniformes las prendas que ya no usan y te mostramos quién las necesita.', cta: 'Ir a Vendo uniformes', href: '#/uniformes/vendo' },
    emptyPeople: n => ({ icon: '⏳', title: 'Todavía nadie las busca', text: `Nadie marcó todavía las prendas que publicás (${n}) en ese talle. Volvé a mirar en unos días.` }),
    homeEmptyMine: 'Publicá en <a href="#/uniformes/vendo">Vendo uniformes</a> lo que ya no usan y acá te mostramos quién lo necesita.',
    homeEmptyPeople: 'Todavía nadie busca las prendas que publicás.',
    homeCount: n => `Necesita ${n} de tus prendas`,
  },
};

/** Textos de coincidencias de cada categoría (clave = id de js/categories.js). */
export const MATCH_TEXTS_BY_CATEGORY = { libros: MATCH_TEXTS, uniformes: UNIFORM_MATCH_TEXTS };

/** Títulos de los dos bloques del inicio (todas las categorías juntas, con pestañas). */
export const HOME_MATCH_TITLES = { tienen: 'Tienen lo que buscás', necesitan: 'Buscan lo que vendés' };
