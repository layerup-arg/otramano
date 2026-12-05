# Entornos: desarrollo y producción

Desde diciembre 2026 OtraMano tiene dos entornos. Todo cambio pasa primero por desarrollo; a producción
solo llega cuando Lucho dice **"ok"**.

```
 DESARROLLO (pruebas)                         PRODUCCIÓN (familias)
 https://dev.otramano.com.ar       ──ok──▶    https://otramano.com.ar
 rama develop                                 rama main
 publica: Cloudflare Pages                    publica: GitHub Pages (vía GitHub Actions)
 base: Supabase "otramano-dev"                base: Supabase "otramano" (ncodklvyclrcshlxeqqp)
 copia de producción (cuando se nivela)       datos reales
 cartel amarillo "Entorno de PRUEBA"          sin cartel
```

La app elige sola la base según la dirección (`js/config.js`): `otramano.com.ar` y la URL vieja de github.io
usan producción; todo lo demás (dev, previews de Cloudflare, localhost) usa desarrollo.

## El circuito de un cambio

1. Claude trabaja en una rama propia y la junta en **`develop`**.
2. Al llegar a `develop`, el proceso automático (`.github/workflows/publicar.yml`):
   aplica en la base de desarrollo las migraciones nuevas (`supabase/0NN_*.sql`) con `supabase/migrar.sh`.
   Cloudflare Pages publica la web en `dev.otramano.com.ar` en 1–2 minutos.
3. Lucho prueba en `dev.otramano.com.ar` con su cuenta de Google (ve lo mismo que en producción, con su rol).
   Si quiere probar con los datos de hoy, le pide a Claude que **nivele** (ver abajo).
4. Claude abre un PR `develop → main`. El proceso **prueba las migraciones contra producción y deshace todo**:
   si algo falla, se ve ahí, antes de tocar nada real.
5. Lucho dice **"ok"** → Claude mergea el PR. Al llegar a `main`:
   1. se aplican las migraciones en la base de producción, **todas juntas en una transacción**
      (si una falla, no queda aplicada ninguna y **no se publica** la web);
   2. recién si salió bien, se publica la web en `otramano.com.ar`.

## Nivelar: copiar producción a desarrollo

Cuando Lucho pide "nivelá", Claude dispara el proceso **Nivelar** (`.github/workflows/nivelar.yml`,
también a mano en GitHub → Actions → Nivelar → Run workflow). Tarda 1–2 minutos:

1. `supabase/nivelar.sh` **borra** la base de desarrollo y la reemplaza por una copia de producción
   (esquemas `public` y `migraciones` + usuarios de Auth). Producción solo se lee.
2. `supabase/migrar.sh` aplica en desarrollo las migraciones pendientes de `develop`
   → **se prueba la migración sobre datos reales**, igual que va a pasar en producción.

Lo que se pierde en desarrollo al nivelar: todo lo que se haya cargado ahí a mano.
No se copian el Vault ni los cron: **desarrollo no manda el reporte de ntfy**.

Cuidados, porque desarrollo tiene datos reales:
- La web de prueba muestra WhatsApps reales: al probar "contactar", no mandar mensajes a familias de verdad.
- Los scripts nunca imprimen datos (los logs de GitHub Actions de un repo público son públicos).
- Nunca bajar ni subir esa copia al repo.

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

GitHub → repo `otramano` → Settings → Secrets and variables → Actions → **New repository secret**:

| Secreto | Valor |
|---|---|
| `DATABASE_URL_DEV` | Cadena **Session pooler** del proyecto Supabase `otramano-dev` (con su contraseña) |
| `DATABASE_URL_PROD` | Cadena **Session pooler** del proyecto Supabase `otramano` (con su contraseña) |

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
4. **GitHub:** cargar los secretos `DATABASE_URL_DEV` y `DATABASE_URL_PROD` (tabla de arriba).
5. **GitHub Pages:** Settings → Pages → Source: **GitHub Actions** (en vez de "Deploy from a branch").
   Hacerlo justo cuando se mergea a `main` el PR que trae este sistema.
6. Crear la rama `develop` desde `main` y **nivelar** por primera vez (así la base de prueba arranca igual a producción).

## Costos

Todo en planes gratis: Supabase Free permite 2 proyectos activos; el de desarrollo se pausa si no se usa
una semana (se reactiva con un botón). Cloudflare Pages y GitHub Actions/Pages gratis para este uso.
Alternativa descartada: Supabase Branching (necesita plan Pro, ~US$25/mes + uso).
