import { UniformPickerModel } from './UniformPickerModel.js';

/**
 * "Compro uniformes": marcar las prendas que necesito eligiendo, en orden, categoría → artículo → talle
 * (todos obligatorios). Igual que Vendo uniformes, pero sin estado ni comentario (pedido de Lucho).
 */
export class UniformsBuyModel extends UniformPickerModel {
  static STEPS = Object.freeze(['category', 'itemId', 'size']);

  /**
   * @param {object} deps
   * @param {import('../repositories/UniformRepository.js').UniformRepository} deps.uniformRepo
   * @param {import('../repositories/UniformWantRepository.js').UniformWantRepository} deps.wantRepo
   */
  constructor({ uniformRepo, wantRepo }) {
    super();
    this.uniformRepo = uniformRepo;
    this.wantRepo = wantRepo;
  }

  loadMine(userId) {
    return this.wantRepo.getMine(userId);
  }

  /** @returns {Promise<boolean>} true si se guardó */
  add() {
    const { itemId, size } = this.state.draft;
    if (this.state.mine.some(w => w.itemId === itemId && w.size === size)) {
      return Promise.resolve(this.error('Ya estás buscando esa prenda en ese talle.'));
    }
    return this.submit(async (item, draft) => {
      await this.wantRepo.add({ itemId: item.id, size: draft.size });
      return `Buscás ${item.name}, talle ${draft.size}`;
    }, 'Elegí categoría, artículo y talle.');
  }

  remove(id) {
    return this.change(id, () => this.wantRepo.remove(id), 'Ya no lo buscás');
  }
}
