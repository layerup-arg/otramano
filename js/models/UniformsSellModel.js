import { UniformPickerModel } from './UniformPickerModel.js';
import { UniformOfferRepository } from '../repositories/UniformOfferRepository.js';

const { CONDITION, STATUS } = UniformOfferRepository;

/**
 * "Vendo uniformes": publicar prendas eligiendo, en orden, categoría → artículo → talle → estado
 * (todos obligatorios) + una nota libre opcional; y manejar mis publicaciones.
 *
 * Regla: cada publicación es UNA prenda de UN talle. Para vender dos talles, se publican dos.
 */
export class UniformsSellModel extends UniformPickerModel {
  static STEPS = Object.freeze(['category', 'itemId', 'size', 'condition']);
  /** Estados de la prenda, en el orden en que se muestran. */
  static CONDITIONS = Object.freeze([
    { value: CONDITION.NEW, label: 'Nuevo' },
    { value: CONDITION.VERY_GOOD, label: 'Muy bien' },
    { value: CONDITION.GOOD, label: 'Bien' },
  ]);
  static NOTE_MAX = 255;

  /**
   * @param {object} deps
   * @param {import('../repositories/UniformRepository.js').UniformRepository} deps.uniformRepo
   * @param {UniformOfferRepository} deps.offerRepo
   */
  constructor({ uniformRepo, offerRepo }) {
    super();
    this.uniformRepo = uniformRepo;
    this.offerRepo = offerRepo;
  }

  static conditionLabel(value) {
    return UniformsSellModel.CONDITIONS.find(c => c.value === value)?.label ?? value;
  }

  loadMine(userId) {
    return this.offerRepo.getMine(userId);
  }

  /** Publicaciones abiertas (no vendidas). */
  get openCount() {
    return this.state.mine.filter(o => o.status !== STATUS.SOLD).length;
  }

  /** @returns {Promise<boolean>} true si se publicó */
  publish(note) {
    const cleanNote = String(note ?? '').trim();
    if (cleanNote.length > UniformsSellModel.NOTE_MAX) {
      return Promise.resolve(this.error(`La nota puede tener hasta ${UniformsSellModel.NOTE_MAX} caracteres.`));
    }
    return this.submit(async (item, draft) => {
      await this.offerRepo.add({ itemId: item.id, size: draft.size, condition: draft.condition, note: cleanNote || null });
      return `Publicaste ${item.name}, talle ${draft.size}`;
    }, 'Elegí categoría, artículo, talle y estado.');
  }

  setStatus(id, status) {
    if (!Object.values(STATUS).includes(status)) return;
    return this.change(id, () => this.offerRepo.setStatus(id, status));
  }

  remove(id) {
    return this.change(id, () => this.offerRepo.remove(id), 'Publicación quitada');
  }
}
