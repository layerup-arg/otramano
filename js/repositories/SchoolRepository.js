/**
 * Escuelas y membresías (`schools`, `school_members`) + RPC join_school.
 */
export class SchoolRepository {
  /** @param {import('../core/ApiClient.js').ApiClient} api */
  constructor(api) {
    this.api = api;
  }

  /**
   * Escuelas a las que pertenece la usuaria, con sus sedes y la sede que eligió:
   * [{ id, name, role, campusId, campuses: [{ id, name }] }]
   */
  async getMine(userId) {
    const rows = await this.api.select('school_members', {
      select: 'role,campus_id,school:schools(id,name,campuses(id,name,sort_order))',
      user_id: `eq.${userId}`,
    });
    return rows
      .filter(r => r.school)
      .map(r => ({
        id: r.school.id,
        name: r.school.name,
        role: r.role,
        campusId: r.campus_id,
        campuses: (r.school.campuses ?? [])
          .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
          .map(c => ({ id: c.id, name: c.name })),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Guarda mi sede preferida en esa escuela. */
  setMyCampus(schoolId, campusId) {
    return this.api.rpc('set_my_campus', { p_school: schoolId, p_campus: Number(campusId) });
  }

  /** Sede de cada miembro de la escuela: { userId: { id, name } } */
  async getCampusByMember(schoolId) {
    const rows = await this.api.select('school_members', {
      select: 'user_id,campus:campuses(id,name)',
      school_id: `eq.${schoolId}`,
    });
    return Object.fromEntries(rows.filter(r => r.campus).map(r => [r.user_id, r.campus]));
  }

  /** Se une con el código de invitación. Devuelve el id de la escuela. */
  join(code) {
    return this.api.rpc('join_school', { p_code: code });
  }
}
