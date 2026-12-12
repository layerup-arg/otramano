# CLAUDE.md — cómo trabajar en OtraMano

Este archivo lo lee Claude al empezar cada sesión. Es la memoria del proyecto: si algo cambia, se actualiza acá.

**Al empezar una sesión:** leé este archivo, `docs/PENDIENTES.md` y, si hace falta contexto, `docs/DECISIONES.md` e `docs/HISTORIA.md`.
**Al terminar algo importante:** actualizá `docs/PENDIENTES.md`, sumá una línea a `docs/HISTORIA.md` y, si se decidió algo de producto, a `docs/DECISIONES.md`.

## Qué es

OtraMano (antes **PasaLibro**) es una app web para que las familias de una escuela se compren y vendan lo que pide
el colegio: **libros** (quien terminó un grado se los pasa a quien lo empieza) y **uniformes** (por prenda y talle).
Portada (desde 8/12/2026): *"Si está bueno, pasalo."* Lema original: *"Los libros también pasan de grado."*

- **Modelo:** todo gira en torno a la **comunidad** (hoy, la escuela). Los artículos (libros, uniformes y los que
  vengan) son los mismos para toda la comunidad; la **sede es solo un filtro**. Categorías nuevas: `js/categories.js`.

- **Dueño:** Lucho, de LayerUp Argentina. Habla en español rioplatense: respondé siempre en español.
  Prefiere explicaciones simples y visuales, y que le pregunte antes si algo es ambiguo.
- **Primera escuela:** St John's, con 3 sedes (Pilar, Martínez, Puertos). Lucho es admin.
- **Lanzada:** 4/12/2026 (datos de prueba limpiados, login de Google en producción).
- **Online:** https://otramano.com.ar (desde el 4/12/2026; la URL vieja https://layerup-arg.github.io/otramano/ redirige).
- **Repo:** `layerup-arg/otramano` (público). Ramas `develop` (prueba, https://dev.otramano.com.ar) y `main` (producción).
  Al llegar a `main`, GitHub Actions aplica migraciones y publica en GitHub Pages (ver `docs/ENTORNOS.md`).

## Stack y piezas externas

| Pieza | Dato |
|---|---|
| Front | HTML + CSS + JS con módulos ES, **sin build ni frameworks**. OOP + MVC (ver README) |
| Hosting | GitHub Pages. Tarda ~1–10 min en publicar; el navegador cachea: pedir Cmd+Shift+R para ver cambios |
| Base | Supabase, proyecto `otramano`, ref `ncodklvyclrcshlxeqqp` (no se puede cambiar), región São Paulo. Prueba: `otramano-dev`, ref `yeviyusanydiatlbisdy` |
| Auth | Solo Google, vía Supabase Auth. Google Cloud: proyecto **OtraMano**, ID `pasalibro` (no se puede cambiar), cliente OAuth "OtraMano Web" |
| Google | Pantalla de consentimiento **En producción**, permisos no sensibles. **Marca verificada y publicada** (8/12/2026): nombre OtraMano, logo, home/privacidad/términos en otramano.com.ar, dominio verificado en Search Console (TXT en Cloudflare, no borrar) |
| Dominio | `otramano.com.ar` (NIC.ar, a nombre de Lucho), DNS en Cloudflare (cuenta layerup.arg@gmail.com) |
| Contacto legal | layerup.arg@gmail.com (está en `privacidad.html` y `terminos.html`) |
| Logo | `img/logo.svg` (flechas en círculo con libros, remera y pelota; desde 11/12/2026); PNG 120, 180 y 512 y `favicon-64.png` en `img/`. Paleta en `docs/MARCA.md` |

Supabase: Site URL `https://otramano.com.ar/`, redirects `https://otramano.com.ar/**` y `https://layerup-arg.github.io/otramano/**`.
La publishable key está en `js/config.js` y es pública por diseño: la seguridad la da RLS.

## Reglas que NO se rompen

1. **Nada de popups del navegador** (`alert`, `confirm`, `prompt`). Usar `modal.confirm()` / `modal.open()` de `js/views/Modal.js`.
2. **El repo es público:** nunca subir el código de invitación real de la escuela (vive solo en la base, tabla `schools`),
   ni backups, ni datos personales (nombres, mails, WhatsApps reales). En pruebas y videos usar nombres inventados.
3. **Mínimos datos personales:** no se guarda en qué grado están los hijos. El WhatsApp es privado
   (`profile_contact`) y solo se entrega a través de una función que registra el contacto.
4. **Grupo cerrado:** todo se ve solo siendo miembro de la escuela (RLS). Toda tabla nueva lleva RLS y políticas.
5. **Las familias no publican artículos libres:** libros y prendas salen del catálogo que carga un admin.
6. **Capas:** los repositorios son la ÚNICA capa que conoce nombres de tablas/columnas. Los modelos no tocan el DOM;
   las vistas no tocan la base. Botones con `data-action`, delegados por la vista.
7. **Textos de la UI en español rioplatense** (vos, tocás, marcá). Las familias son "usuarios"/"familias" en la UI.
8. **Acciones de un solo click** en Compro/Vendo: sin confirmaciones (pedido explícito de Lucho).
9. **No aceptar términos, no tipear contraseñas ni secretos** en paneles: eso lo hace Lucho.
10. **Cada escuela está totalmente aislada:** nada se mezcla entre escuelas (artículos, publicaciones, búsquedas,
    coincidencias, conversaciones). Con varias escuelas se ve solo lo de la escuela elegida en el menú.

## Cómo se trabaja

### Cambios de código
- Leé el README (arquitectura y cada pantalla) antes de tocar algo grande.
- Probá en local: `python3 -m http.server 8765` en la raíz y abrir `http://localhost:8765/`.
- Para probar pantallas sin tocar la base real se usa **Playwright con Supabase simulado** (rutas interceptadas).
  Hay un ejemplo completo y funcionando en `herramientas/video/film.py` (sesión, escuelas, libros, wants, offers,
  conversaciones y RPCs simulados). Sesión falsa: `localStorage['otramano.session']` con `access_token` y `user.id`.
  Claves de localStorage: `otramano.session`, `otramano.school`.
- Commits en español, describiendo el cambio para un humano.
- **Dos entornos** (ver `docs/ENTORNOS.md`): todo cambio va primero a la rama `develop` → se publica en
  https://dev.otramano.com.ar con la base de prueba `otramano-dev`. Si Lucho pide **"nivelá"**, disparar el
  proceso Nivelar (copia producción → desarrollo y aplica las migraciones pendientes; ver `docs/ENTORNOS.md`). Cuando Lucho dice **"ok"**,
  Claude abre/mergea el PR `develop → main`: el proceso automático aplica las migraciones en producción y recién
  después publica la web. **Nunca** push directo a `main` ni merge sin el ok de Lucho.
- **PRs a `develop`: Claude los mergea siempre directo, sin preguntar** (Lucho, 8/12/2026), así Lucho los ve en dev.
- **Nunca proponer pasar a producción** ni preguntar "¿lo paso?": Lucho lo pide cuando terminó de probar.

### Cambios de base (Supabase)
- Un script nuevo por cambio: `supabase/0NN_nombre.sql` (el último es `024_uniformes_lista_nueva.sql`).
  Sin `begin`/`commit` propios; nunca editar uno ya aplicado. Los aplica `supabase/migrar.sh` (lo corre el proceso
  automático; anota lo aplicado en `migraciones.aplicadas`). Ya no se corren a mano en el SQL Editor.
- Probar las reglas en un Postgres 16 local: `supabase/tests/run.sh` (simula `auth.uid()` con `set request.uid`).
- Las funciones que exponen datos privados son `security definer`, con `grant execute ... to authenticated` y nada a `anon`.

### Admin y datos
- Hacer admin: desde la app (Administrar › Miembros) o por SQL (ver README).
- Antes del lanzamiento se guardó una copia de los datos de prueba en el esquema `backup_prelanzamiento`
  de Supabase (se puede borrar cuando ya no haga falta).

## Herramientas que ya existen en el repo

- `herramientas/testing/` → prueba de punta a punta **sin tocar dev ni prod**: Postgres local con todas las
  migraciones, un mini PostgREST (`shim.py`) que respeta RLS y Playwright con familias inventadas en 2 escuelas.
  Ver su README. Se usó para el testing completo del 8/12/2026.
- `herramientas/video/` → genera el video vertical "Cómo funciona" (pantallas reales con datos simulados,
  textos, voz sintética argentina offline). Ver su README.

## Dónde está cada cosa

- **Repo privado `layerup-arg/otramano-equipo`** → estrategia, marketing, métricas, agentes y skills (lo que no debe ser público).

- `README.md` → arquitectura, pantallas, modelo de datos, RLS y funciones.
- `docs/DECISIONES.md` → qué se decidió y por qué.
- `docs/HISTORIA.md` → cronología de todo lo hecho.
- `docs/PENDIENTES.md` → lo que falta, en orden.
- `docs/MARCA.md` → nombre, lema, colores, tipografías, tono y mensajes para marketing y redes.
