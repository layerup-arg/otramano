import { Model } from '../core/Model.js';
import { normalizeArPhone } from '../utils/phone.js';

const SCHOOL_KEY = 'pasalibro.school';   // última escuela elegida (si pertenece a varias)

/**
 * Quién está usando la app, en qué escuela está y sus datos de contacto.
 *
 * status:
 *   LOADING       → todavía no sabemos
 *   ANONYMOUS     → no inició sesión
 *   NEEDS_SCHOOL  → inició sesión pero no está en ninguna escuela (pedir código)
 *   NEEDS_PROFILE → está en la escuela pero falta su sede o su WhatsApp (#/bienvenida)
 *   READY         → todo completo
 */
export class SessionModel extends Model {
  static STATUS = Object.freeze({
    LOADING: 'loading',
    ANONYMOUS: 'anonymous',
    NEEDS_SCHOOL: 'needs_school',
    NEEDS_PROFILE: 'needs_profile',
    READY: 'ready',
  });

  /**
   * @param {object} deps
   * @param {import('../core/AuthClient.js').AuthClient} deps.auth
   * @param {import('../repositories/ProfileRepository.js').ProfileRepository} deps.profileRepo
   * @param {import('../repositories/SchoolRepository.js').SchoolRepository} deps.schoolRepo
   */
  constructor({ auth, profileRepo, schoolRepo }) {
    super({
      status: SessionModel.STATUS.LOADING,
      user: null,        // { id, email }
      fullName: null,
      schools: [],       // [{ id, name, role, campusId, campuses: [{id, name}] }]
      school: null,      // escuela activa (uno de schools)
      campus: null,      // mi sede en la escuela activa: { id, name } o null
      whatsapp: null,    // 549XXXXXXXXXX
      isAdmin: false,
      error: null,
    });
    this.auth = auth;
    this.profileRepo = profileRepo;
    this.schoolRepo = schoolRepo;

    // Si la sesión vence o se cierra desde otro lado, recargamos.
    this.auth.on('change', () => this.load());
  }

  get isReady() {
    return this.state.status === SessionModel.STATUS.READY;
  }

  async load() {
    const { STATUS } = SessionModel;
    if (!this.auth.isLoggedIn) {
      this.setState({
        status: STATUS.ANONYMOUS, user: null, fullName: null, schools: [], school: null,
        campus: null, whatsapp: null, isAdmin: false, error: this.auth.lastError,
      });
      return;
    }

    const { id, email, user_metadata: meta = {} } = this.auth.user;
    try {
      const [profile, schools, whatsapp] = await Promise.all([
        this.profileRepo.getById(id),
        this.schoolRepo.getMine(id),
        this.profileRepo.getMyWhatsapp(id),
      ]);
      this.setState({
        user: { id, email },
        fullName: profile?.full_name || meta.full_name || email,
        schools,
        whatsapp,
        error: null,
      });
      this.#activate(this.#savedSchoolId());
    } catch (err) {
      console.error('[SessionModel] load', err);
      this.setState({ status: STATUS.ANONYMOUS, error: 'No pudimos cargar tu cuenta. Probá de nuevo.' });
    }
  }

  loginWithGoogle() {
    this.auth.signInWithGoogle();
  }

  logout() {
    return this.auth.signOut();
  }

  /** @returns {Promise<{ok: boolean, error?: string}>} */
  async joinSchool(code) {
    const clean = String(code ?? '').trim();
    if (!clean) return { ok: false, error: 'Ingresá el código de invitación.' };
    try {
      const schoolId = await this.schoolRepo.join(clean);
      if (typeof schoolId === 'string') this.#saveSchoolId(schoolId);   // entrar directo a la escuela nueva
      await this.load();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message || 'No pudimos validar el código.' };
    }
  }

  // ---------- Escuela, sede y contacto ----------
  /** Cambia la escuela activa (si pertenece a varias). */
  selectSchool(schoolId) {
    this.#saveSchoolId(schoolId);
    this.#activate(schoolId);
  }

  /**
   * Guarda sede y/o WhatsApp (los que vengan). Devuelve { ok, error }.
   * @param {{campusId?: string|number, phone?: string}} data
   */
  async saveProfile({ campusId, phone } = {}) {
    const { school, user } = this.state;
    let whatsapp;
    if (phone !== undefined) {
      whatsapp = normalizeArPhone(phone);
      if (!whatsapp) {
        return { ok: false, error: 'Ese número no parece un celular. Escribilo con código de área, por ejemplo 11 2345 6789.' };
      }
    }
    if (campusId !== undefined && !campusId) return { ok: false, error: 'Elegí tu sede.' };
    try {
      if (campusId !== undefined) await this.schoolRepo.setMyCampus(school.id, campusId);
      if (whatsapp) await this.profileRepo.saveMyWhatsapp(user.id, whatsapp);

      const schools = this.state.schools.map(s =>
        s.id === school.id && campusId !== undefined ? { ...s, campusId: Number(campusId) } : s);
      this.setState({ schools, whatsapp: whatsapp ?? this.state.whatsapp });
      this.#activate(school.id);
      return { ok: true };
    } catch (err) {
      console.error('[SessionModel] saveProfile', err);
      return { ok: false, error: err.message || 'No pudimos guardar. Probá de nuevo.' };
    }
  }

  /** Falta algo para usar la app en la escuela activa: sede (si la escuela tiene) o WhatsApp. */
  static needsProfile({ school, whatsapp }) {
    if (!school) return false;
    const needsCampus = school.campuses.length > 0 && !school.campuses.some(c => c.id === school.campusId);
    return needsCampus || !whatsapp;
  }

  // ---------- interno ----------
  #activate(preferredId) {
    const { STATUS } = SessionModel;
    const { schools, whatsapp } = this.state;
    const school = schools.find(s => s.id === preferredId) ?? schools[0] ?? null;
    const campus = school?.campuses.find(c => c.id === school.campusId) ?? null;
    if (school) this.#saveSchoolId(school.id);   // queda fija aunque después se sume a otra escuela
    const status = !school ? STATUS.NEEDS_SCHOOL
      : SessionModel.needsProfile({ school, whatsapp }) ? STATUS.NEEDS_PROFILE
      : STATUS.READY;
    this.setState({ status, school, campus, isAdmin: school?.role === 'admin' });
  }

  #savedSchoolId() {
    try { return localStorage.getItem(SCHOOL_KEY); } catch { return null; }
  }

  #saveSchoolId(id) {
    try { localStorage.setItem(SCHOOL_KEY, id); } catch { /* sin almacenamiento: usa la primera */ }
  }
}
