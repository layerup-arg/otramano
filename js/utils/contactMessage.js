/**
 * Mensaje de WhatsApp para "Iniciar contacto" (coincidencias y Compro uniformes):
 *
 *   ¡Hola Ana! Soy Luis, de St John's (sede Pilar). 👋
 *   <intro>
 *
 *   • renglón 1
 *   • renglón 2
 *
 *   <cierre>
 */
export function contactMessage({ name, myName, schoolName, campusName, intro, lines, outro }) {
  const first = s => (s || '').trim().split(/\s+/)[0];
  const from = schoolName ? `, de ${schoolName}${campusName ? ` (sede ${campusName})` : ''}` : '';
  return [
    `¡Hola ${first(name)}! Soy ${first(myName)}${from}. 👋`,
    intro,
    '',
    ...lines.map(l => `• ${l}`),
    '',
    outro,
  ].join('\n');
}
