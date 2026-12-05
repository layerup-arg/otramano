# Entornos: desarrollo y producción

Desde diciembre 2026 OtraMano tiene dos entornos. Todo cambio pasa primero por desarrollo; a producción
solo llega cuando Lucho dice **"ok"**.

```
 DESARROLLO (pruebas)                         PRODUCCIÓN (familias)
 https://dev.otramano.com.ar       ──ok──▶    https://otramano.com.ar
 rama develop                                 rama main
 publica: Cloudflare Pages                    publica: GitHub Pages (vía GitHub Actions)
 base: Supabase "otramano-dev"                base: Supabase "otramano" (ncodklvyclrcshlxeqqp)
 datos inventados (@example.com)              datos reales
 cartel amarillo "Entorno de PRUEBA"          sin cartel
```

La app elige sola la base según la dirección (`js/config.js`): `otramano.com.ar` y la URL vieja de github.io
usan producción; todo lo demás (dev, previews de Cloudflare, localhost) usa desarrollo.

## El circuito de un cambio

1. Claude trabaja en una rama propia y la junta en **`develop`**.
2. Al llegar a `develop`, el proceso automático (`.github/workflows/publicar.yml`):
   - aplica en la base de desarrollo las migraciones nuevas (`supabase/0NN_*.sql`) con `supabase/migrar.sh`;
   - carga los datos de prueba (`supabase/dev/datos_prueba.sql`, todo inventado).
   Cloudflare Pages publica la web en `dev.otramano.com.ar` en 1–2 minutos.
3. Lucho prueba en `dev.otramano.com.ar` con su cuenta de Google. (En desarrollo, quien se une a la escuela
   con el código `CAMBIAR-ESTE-CODIGO` queda como admin, para poder probar todo.)
4. Claude abre un PR `develop → main`. El proceso **prueba las migraciones contra producción y deshace todo**:
   si algo falla, se ve ahí, antes de tocar nada real.
5. Lucho dice **"ok"** → Claude mergea el PR. Al llegar a `main`:
   1. se aplican las migraciones en la base de producción, **todas juntas en una transacción**
      (si una falla, no queda aplicada ninguna y **no se publica** la web);
   2. recién si salió bien, se publica la web en `otramano.com.ar`.

## Migraciones

- Un archivo por cambio: `supabase/0NN_nombre.sql`, numerado en orden. Nunca se edita uno ya aplicado:
  si hay que corregir, se hace otro.
- Sin `begin`/`commit` propios (el script ya corre todo en una transacción y lo chequea).
- La tabla `migraciones.aplicadas` de cada base anota qué archivos ya se corrieron.
  En producción, 001–014 se marcaron como aplicadas solas la primera vez (se habían corrido a mano).
- A mano: `DATABASE_URL='...' supabase/migrar.sh` (aplica) o `... --probar` (corre y deshace).
- Conviene que cada migración sea compatible con la versión anterior de la web (ej.: agregar columnas,
  no renombrarlas), porque la base se actualiza unos segundos antes que la web.

## Volver atrás

- **Código:** revertir el commit en `main` (Claude lo hace con el ok de Lucho); el proceso vuelve a publicar.
- **Base:** escribir una migración nueva que deshaga el cambio. Antes de una migración riesgosa (borrar
  columnas o datos), pedirle a Lucho que baje un backup desde Supabase.

## Secretos (los carga Lucho, nunca van en el repo)

GitHub → repo `otramano` → Settings → Environments:

| Environment | Secreto | Valor |
|---|---|---|
| `desarrollo` | `DATABASE_URL` | Cadena **Session pooler** del proyecto Supabase `otramano-dev` |
| `produccion` | `DATABASE_URL` | Cadena **Session pooler** del proyecto Supabase `otramano` |

(Session pooler y no "Direct connection", porque GitHub Actions no tiene IPv6.)

## Puesta en marcha (una sola vez)

1. **Supabase:** crear el proyecto `otramano-dev` (plan Free, región São Paulo, contraseña que elige Lucho).
   Copiar la URL del proyecto y la publishable key a `js/config.js` → `desarrollo` (son públicas por diseño).
2. **Login de Google en dev:** en Google Cloud (proyecto OtraMano) → cliente "OtraMano Web" → agregar la
   Authorized redirect URI `https://<ref-dev>.supabase.co/auth/v1/callback`. En Supabase dev → Authentication →
   Sign In / Providers → Google: mismo Client ID y Client Secret (los pega Lucho). URL Configuration: Site URL
   `https://dev.otramano.com.ar/`, redirects `https://dev.otramano.com.ar/**`, `https://*.otramano-dev.pages.dev/**`
   y `http://localhost:8765/**`.
3. **Cloudflare Pages:** Workers & Pages → Create → Pages → Connect to Git → `layerup-arg/otramano`.
   Nombre `otramano-dev`, production branch `develop`, sin comando de build, output directory `/`.
   Después: Custom domains → `dev.otramano.com.ar`.
4. **GitHub:** crear los environments `desarrollo` y `produccion` con su `DATABASE_URL` (tabla de arriba).
5. **GitHub Pages:** Settings → Pages → Source: **GitHub Actions** (en vez de "Deploy from a branch").
   Hacerlo justo cuando se mergea a `main` el PR que trae este sistema.

## Costos

Todo en planes gratis: Supabase Free permite 2 proyectos activos; el de desarrollo se pausa si no se usa
una semana (se reactiva con un botón). Cloudflare Pages y GitHub Actions/Pages gratis para este uso.
Alternativa descartada: Supabase Branching (necesita plan Pro, ~US$25/mes + uso).
