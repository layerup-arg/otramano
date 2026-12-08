/**
 * Nombre corto de un grado para los botones de la grilla.
 *   "3° grado" → "3°P" (primaria) · "3° año" → "3°S" (secundaria)
 * Cualquier otro nombre se muestra tal cual. El título del panel sigue usando el nombre completo.
 */
export const gradeTabLabel = (name = '') => {
  const m = String(name).match(/^\s*(\d+)\s*°?\s*(grado|año)\s*$/i);
  if (!m) return name;
  return `${m[1]}°${m[2].toLowerCase() === 'grado' ? 'P' : 'S'}`;
};
