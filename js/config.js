/**
 * Configuración general de la app.
 * Es el ÚNICO lugar donde van URLs y claves.
 * Las publishable keys son públicas por diseño: la seguridad la dan las políticas RLS de Supabase.
 *
 * Hay dos entornos (ver docs/ENTORNOS.md):
 *   - produccion → otramano.com.ar (y la URL vieja de github.io): base real, familias reales.
 *   - desarrollo → todo lo demás (dev.otramano.com.ar, previews de Cloudflare, localhost): base de prueba.
 * Se elige solo según la dirección de la página; no hay que tocar nada al pasar a producción.
 */
const ENTORNOS = {
  produccion: {
    supabase: {
      url: 'https://ncodklvyclrcshlxeqqp.supabase.co',
      key: 'sb_publishable_RoQBQYM2PDpux0g0cORU3Q_66dAofT0',
    },
    branch: 'main',
  },
  desarrollo: {
    supabase: {
      // Proyecto Supabase "otramano-dev" (copia de producción cuando se nivela)
      url: 'https://yeviyusanydiatlbisdy.supabase.co',
      key: 'sb_publishable_0SoJvNlssy_1TOIdVIs7dg_w7jiM-VP',
    },
    branch: 'develop',
  },
};

const HOSTS_PRODUCCION = ['otramano.com.ar', 'www.otramano.com.ar', 'layerup-arg.github.io'];

const host = typeof location === 'undefined' ? '' : location.hostname;
const entorno = HOSTS_PRODUCCION.includes(host) ? 'produccion' : 'desarrollo';
const elegido = ENTORNOS[entorno];

export const CONFIG = Object.freeze({
  appName: 'OtraMano',
  entorno,

  supabase: {
    ...elegido.supabase,
    timeoutMs: 7000,
  },

  github: {
    repo: 'layerup-arg/otramano',
    branch: elegido.branch,
  },
});
