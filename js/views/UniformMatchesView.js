import { MatchesView } from './MatchesView.js';
import { UNIFORM_MATCH_TEXTS } from './matchTexts.js';
import { uniformInfo } from './uniformInfo.js';

/**
 * "Quién tiene tus uniformes" / "Quién necesita tus uniformes"
 * (#/uniformes/coincidencias/tienen y …/necesitan). Igual que la de libros; cambian los textos
 * y cada renglón muestra la prenda, el talle y, si es una publicación, cómo está.
 */
export class UniformMatchesView extends MatchesView {
  texts(mode) {
    return UNIFORM_MATCH_TEXTS[mode];
  }

  itemInfo(e, s) {
    return uniformInfo(e, { condition: e.condition ? s.conditionLabel(e.condition) : '' });
  }
}
