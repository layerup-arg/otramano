# OtraMano 📚

> Antes se llamaba **PasaLibro**. En diciembre 2026 se renombró todo (repo, dirección web, Supabase y Google Cloud).
> Los identificadores que no se pueden cambiar quedaron igual: el *ref* de Supabase (`ncodklvyclrcshlxeqqp`)
> y el *ID* del proyecto de Google Cloud (`pasalibro`).

> **Para trabajar con Claude:** empezar por [`CLAUDE.md`](CLAUDE.md). Decisiones, historia, pendientes y marca en [`docs/`](docs/).

App web para que las familias de una escuela compren, vendan e intercambien libros y uniformes escolares:
quien terminó un grado le pasa sus libros a quien empieza ese grado, y las prendas se pasan por artículo y talle.

- **Online:** https://layerup-arg.github.io/otramano/
- **Front:** HTML + CSS + JavaScript con módulos ES (sin build, sin frameworks). Lo sirve GitHub Pages.
- **Base de datos:** Supabase (proyecto `otramano`, ref `ncodklvyclrcshlxeqqp`, región São Paulo), vía API REST.

## Arquitectura: MVC con clases

```
index.html              → solo el "cascarón": carga css/styles.css y js/main.js
css/styles.css          → todos los estilos
js/
  main.js               → arranca la app
  App.js                → arma todo: cliente, repositorios, modelos, layout y rutas
  config.js             → URLs y claves (único lugar)
  core/                 → piezas base reutilizables (no tocar seguido)
    ApiClient.js        → habla HTTP con Supabase (select/insert/update/upsert/remove/rpc)
    AuthClient.js       → login con Google vía Supabase Auth (tokens, renovación, salir)
    EventEmitter.js     → patrón observador (on/off/emit)
    Model.js            → base de modelos: estado + evento 'change'
    View.js             → base de vistas: template() + render() + onAction()
    Controller.js       → base de controladores: mount()/unmount()
    Router.js           → rutas por hash: #/ , #/libros/:id ...
  repositories/         → ÚNICA capa que conoce tablas y columnas de la base
  models/               → datos y reglas de negocio (no tocan el DOM)
  views/                → solo HTML y eventos de usuario (no tocan la base)
  controllers/          → conectan modelo ↔ vista para cada pantalla
  utils/                → helpers (esc() para escapar HTML)
supabase/               → migraciones SQL en orden (001_, 002_, ...), migrar.sh (aplica migraciones) y nivelar.sh (copia producción → desarrollo)
.github/workflows/      → publicar.yml (migraciones y web a cada entorno) y nivelar.yml (ver docs/ENTORNOS.md)
```

### Flujo de una pantalla

```
Usuario ─click─▶ View ─onAction─▶ Controller ─llama─▶ Model ─usa─▶ Repository ─▶ ApiClient ─▶ Supabase
                  ▲                                     │
                  └──────── render/update ◀── 'change' ─┘
```

### Agregar una pantalla nueva

1. `js/views/MiPantallaView.js` → `class MiPantallaView extends View` con `template(data)`.
   Botones con `data-action="algo"`; formularios con `<form data-action="algo">`.
2. `js/controllers/MiPantallaController.js` → `class ... extends Controller`, en `mount()` crea la vista,
   la dibuja y registra `view.onAction('algo', handler)`.
3. En `js/App.js` → `#registerRoutes()`: `this.router.add('/mi-pantalla', () => new MiPantallaController(...))`.

### Agregar una tabla nueva

1. Migración en `supabase/0NN_nombre.sql` (siempre con RLS y políticas, sin begin/commit propios). Se aplica sola:
   primero en desarrollo al llegar a `develop`, y en producción con el "ok" (ver `docs/ENTORNOS.md`).
2. `js/repositories/NombreRepository.js` con los métodos de lectura/escritura.
3. Instanciarlo en `App.js` dentro de `this.repos`.

## Login

- Solo **Google** (Supabase Auth → proveedor Google, credenciales en Google Cloud, proyecto OtraMano, ID `pasalibro`).
- `AuthClient.init()` corre antes del router: Google vuelve con `#access_token=...` en la URL.
- `SessionModel` decide el estado: `anonymous` → portada · `needs_school` → `#/unirme` (código) ·
  `needs_profile` → `#/bienvenida` (sede + WhatsApp, una sola vez) · `ready` → panel.

## Escuela, sede y datos de contacto

- Cada escuela tiene **sedes** (`campuses`; St John's: Pilar, Martínez, Puertos). Cada miembro elige su sede
  (`school_members.campus_id`, vía `set_my_campus()`).
- La primera vez que se entra a una escuela, `#/bienvenida` pide sede y WhatsApp. Después no se vuelven a pedir.
- Tocando el nombre de la escuela (arriba a la derecha) se abre el menú (`controllers/SchoolMenuController.js`):
  **Cambiar escuela** (entre las mías, o sumarse a otra con código en `#/unirme`), **Cambiar sede** y **Datos de contacto**.
- La escuela activa se recuerda en `localStorage` (`otramano.school`).
- En "Quién tiene tus libros" se ve la sede de cada vendedor, y el mensaje de WhatsApp incluye la sede del comprador.

## Ventanas propias (sin popups del navegador)

`views/Modal.js` exporta `modal`: `modal.confirm({...})` devuelve una promesa con true/false y `modal.open({...})`
muestra cualquier contenido. No usar `confirm()`, `alert()` ni `prompt()`.
- La app de Google está **En producción** (desde el 4/12/2026): puede entrar cualquier cuenta de Google.
  Solo pide nombre y email (permisos no sensibles), así que no necesita verificación de Google.
  Si algún día se le agrega un logo o permisos sensibles, hay que pedir la verificación.
- Política de privacidad: `privacidad.html` (link en el pie). Está cargada en Google Cloud → Información de la marca,
  junto con la página principal y el dominio autorizado `layerup-arg.github.io`.
  **Si cambia el dominio (ej. otramano.com.ar), actualizar esas tres cosas en Google y la URL en Supabase.**

## Administrar (#/admin)

Solo para quien tiene rol `admin` en `school_members`. Permite, por escuela:
- elegir el grado (pestañas) y crear grados nuevos;
- agregar libros de a uno o pegando una lista: una línea por libro, `título ; autor ; editorial ; precio`
  (solo el título es obligatorio; también acepta tabs si se pega desde una planilla, y el formato viejo `título ; precio`);
- editar título, autor, editorial y precio estimado, ocultar/mostrar a las familias y borrar.

Cada libro tiene idioma (`language`: `en` inglés 🇬🇧 / `es` castellano 🇦🇷, definido en `utils/language.js`). Todos los listados se ordenan primero por idioma y después por título.

La tarjeta de libro es igual en Administrar, Vendo, Compro y Coincidencias (`views/bookInfo.js`):
título arriba, autor · editorial abajo, precio de referencia a la derecha.

Archivos: `repositories/CatalogRepository.js` → `models/CatalogAdminModel.js` → `views/AdminView.js` → `controllers/AdminController.js`.

### Administrar › Uniformes (#/admin/uniformes)
Catálogo de artículos de uniforme de la escuela (primer paso del módulo de compra-venta de uniformes).
Cada artículo tiene **categoría** (ej. Diario, Educación física), **artículo** (ej. Chomba), **talles disponibles**
(se escriben separados por coma: `4, 6, 8, S, M`) y **precio de referencia** opcional.
- Arriba, el formulario **Agregar un artículo** (colapsable: abierto si todavía no hay artículos). Debajo, una
  sección colapsable por categoría; al agregar un artículo se abre su categoría.
- Se ven agrupados por categoría; al escribir la categoría se sugieren las que ya existen (y si se escribe con otras
  mayúsculas, se usa la existente para no partir el grupo).
- No se repite el mismo artículo en la misma categoría (la app avisa y la base lo bloquea).
- Editar, ocultar/mostrar a las familias y borrar, igual que los libros.

Archivos: `repositories/UniformRepository.js` → `models/UniformsAdminModel.js` → `views/UniformsAdminView.js` → `controllers/AdminUniformsController.js`.

### Administrar › Miembros (#/admin/miembros)
Lista de quienes entraron a la escuela (por nombre de Google), con buscador y botones **Hacer admin / Quitar admin**.
- La escuela nunca queda sin admin: la app deshabilita el botón y la base lo bloquea (`004_un_admin_minimo.sql`).
- Si un admin se quita el rol a sí mismo, vuelve al inicio sin la tarjeta Administrar.

Archivos: `repositories/MemberRepository.js` → `models/MembersAdminModel.js` → `views/MembersView.js` → `controllers/AdminMembersController.js` (+ `views/adminNav.js`).

## Vendo uniformes (#/uniformes/vendo)
Arriba, un botón **+ Publicar una prenda** abre un formulario compacto: se elige en orden **categoría → artículo
(con su precio de referencia) → talle (botones en grilla) → estado** (Nuevo / Muy bien / Bien); cada paso aparece
cuando se completó el anterior y cambiar uno borra los siguientes. Todos son obligatorios; con
**+ Agregar comentario (opcional)** se suma una nota de hasta 255 caracteres. Cada publicación es **una prenda de
un talle** (el talle tiene que ser uno de los que cargó el admin; la base lo valida).
Al publicar, el formulario se limpia y se cierra.
Abajo, **Prendas que vendo** (con el botón "¿Quién las necesita?" al lado), agrupados por categoría y colapsables, con Disponible / Reservado / Vendido
y Quitar (un solo click, sin confirmación, como en Vendo libros).

Archivos: `repositories/UniformOfferRepository.js` → `models/UniformsSellModel.js` → `views/UniformsSellView.js` → `controllers/UniformsSellController.js`.

## Compro uniformes (#/uniformes/compro)
Botón **+ Buscar una prenda** → categoría → artículo → talle (sin estado ni comentario). **A medida que se elige**, se
listan las prendas que ya publicaron los demás y coinciden: con la categoría, todas las de esa categoría; con el
artículo, las de ese artículo; con el talle, las de ese talle (primero las de mi sede). Si no hay nada: "No hay
artículos disponibles para esta búsqueda". Cada prenda tiene **💬 Contactar** (`contact_uniform_seller`: registra el
contacto, crea la conversación y abre WhatsApp). Con los tres pasos, **Publicar búsqueda** la guarda en
`uniform_wants` (no deja repetir prenda y talle) y entra en las coincidencias. Abajo, **Prendas que busco** (con el botón "¿Quién los tiene?" al lado) por
categoría, con Quitar.

Vendo y Compro uniformes comparten clases base (herencia): `UniformPickerModel` (catálogo, pasos en orden, formulario
que se abre y se cierra limpio, mis prendas por categoría), `UniformPickerView` (formulario y lista) y
`UniformPickerController` (sesión y acciones comunes). Cada pantalla suma lo suyo.

Archivos: `repositories/UniformWantRepository.js` → `models/UniformsBuyModel.js` → `views/UniformsBuyView.js` → `controllers/UniformsBuyController.js`.

## Vendo (#/vendo)

La mamá elige grado y toca **"Lo vendo"** en los libros del catálogo que quiere pasar.
- El WhatsApp ya se cargó en la bienvenida (`profile_contact`, privado; se normaliza a `549…` con `utils/phone.js`), así que Vendo no lo pide.
- Cada publicación tiene estado: **Disponible / Reservado / Vendido**, y se puede quitar.
- Si un libro ya se vendió, puede publicar otro ejemplar ("Vendo otro").
- Cada libro muestra cuántos usuarios lo quieren ("2 usuarios lo quieren"). Barra flotante con la cantidad publicada.

Archivos: `repositories/OfferRepository.js`, `WantRepository.js` → `models/SellModel.js` → `views/SellView.js` → `controllers/SellController.js`.

## Compro (#/compro)

La mamá elige grado y toca **"Lo quiero"** en los libros que necesita (igual que "Lo vendo" en Vendo).
- Cada click se guarda solo en `wants`; no hay botón Guardar. "Quitar" lo saca de la lista.
- Muestra cuántos OTROS usuarios tienen cada libro disponible.
- "Quiero todos" agrega de una todos los libros del grado que faltan (desaparece cuando ya están todos).

Archivos: `repositories/WantRepository.js` → `models/SearchModel.js` → `views/SearchView.js` → `controllers/SearchController.js`.

## Inicio: Publicá, Buscá y Coordiná (#/, #/publica, #/busca, #/coordina)

El inicio con sesión tiene solo el saludo y **3 tarjetas grandes** (las mismas 3 de la portada), cada una a su página:

| Tarjeta | Ruta | Qué tiene |
|---|---|---|
| 📖 **Publicá** — "Publicá lo que necesitás comprar o vender." | `#/publica` | una fila por categoría con **Compro** / **Vendo** |
| 🔎 **Buscá** — "Quién tiene lo que comprás y quién busca lo que vendés." | `#/busca` | **Tienen lo que buscás** y **Buscan lo que vendés**, cada uno con una fila por categoría y su contador |
| 🤝 **Coordiná** — "Contactá y seguí tus transacciones." (con globito de conversaciones abiertas) | `#/coordina` | todas las conversaciones **iniciadas** y el link a las **finalizadas** |

Las secciones (ícono, título y textos) están en `SECTIONS` de `views/HomeView.js`; las 4 rutas usan el mismo
`HomeController` con `section`. Los "← volver" llevan a la sección: Compro/Vendo → Publicá, coincidencias → Buscá,
conversaciones → Coordiná. El estado del sistema (solo admins) queda abajo del inicio.

## Coincidencias (Buscá y #/coincidencias/…)

En **Publicá** hay una fila por categoría (**📚 Libros** y **👕 Uniformes**), cada una con sus botones
**Compro** y **Vendo**. Las categorías y sus rutas están en un solo lugar: `js/categories.js`.

En **Buscá** hay dos títulos, **Tienen lo que buscás** y **Buscan lo que vendés**, y dentro de cada uno una fila
por categoría (📚 Libros, 👕 Uniformes) igual a las de Publicá, con la **cantidad de personas que coinciden**.
Cada fila lleva directo al listado completo de esa categoría (`models/HomeMatchesModel.js` junta los modelos de cada
categoría y da los contadores). Sumar una categoría: agregarla en `js/categories.js`, crear su modelo (hijo de `BaseMatchesModel`) en `App.js`
y sus textos en `views/matchTexts.js`. Pantallas completas:

| Sección | Ruta | Quiénes |
|---|---|---|
| 📗 Quién tiene tus libros | `#/coincidencias/tienen` | venden libros que yo busco |
| 📙 Quién necesita tus libros | `#/coincidencias/necesitan` | buscan libros que yo vendo |

- Ordenadas por cantidad de libros que coinciden (a igualdad, por monto de referencia).
- La pantalla completa tiene filtro por sede (cada sede + "Todas"). Entra con mi sede; si ahí no hay nadie, con "Todas".
- El panel muestra los libros que coinciden, los míos que no y sus otros libros, y el botón
  **Iniciar contacto por WhatsApp**: `contact_seller(ids)` (SQL `007`) cuando le escribo a quien vende,
  `contact_buyer(persona, ids)` (SQL `010`) cuando le escribo a quien busca. Ambas registran el contacto
  y recién ahí devuelven el WhatsApp privado.

**Links desde Compro / Vendo:** cada pantalla de compra tiene arriba el link **¿Quién tiene tus …?** y cada pantalla de
venta **¿Quién necesita tus …?**, a las coincidencias de su categoría (`views/matchLink.js`).

**Uniformes** (`#/uniformes/coincidencias/tienen` y `…/necesitan`): misma pantalla, pero coinciden **prenda y talle**
(mis `uniform_wants` contra las `uniform_offers` disponibles de los demás, y al revés). Cada renglón muestra la prenda,
la categoría, el talle y cómo está. El contacto usa `contact_uniform_seller` / `contact_uniform_buyer` (SQL `020`),
que registran en `uniform_contacts`, crean o suman a la conversación (SQL `021`) y devuelven el WhatsApp. Por ahora no aparecen en el inicio.

Código: `models/BaseMatchesModel.js` (filtro por sede, orden, contacto; genérico) con dos hijas,
`models/MatchesModel.js` (libros) y `models/UniformMatchesModel.js` (uniformes), un modelo por sentido → `views/MatchesView.js` (y su hija `UniformMatchesView.js`) y `views/HomeView.js`
(textos en `views/matchTexts.js`) → `controllers/MatchesController.js` y `controllers/HomeController.js`.

## Conversaciones (Coordiná, #/conversacion/:id, #/conversaciones/finalizadas)

- Se crean cuando cualquiera de los dos toca **Iniciar contacto** (`contact_seller` / `contact_buyer`).
  Si ya hay una conversación abierta entre ese comprador y ese vendedor, los libros nuevos se **suman** a esa.
- **Uniformes** (SQL `021`): mismo funcionamiento. `contact_uniform_seller` / `contact_uniform_buyer` suman las prendas
  (artículo + talle) a la conversación abierta entre los dos, así que una conversación puede tener libros y prendas.
  "Lo compré" saca la prenda de Compro uniformes (`uniform_wants`); "Lo vendí" pasa a vendida la publicación por la
  que se contactaron (o, si ya no está, otra igual del vendedor). Deshacer vuelve todo atrás.
- En **Coordiná** (`#/coordina`): **💬 Conversaciones iniciadas** (todas las abiertas) y debajo una fila
  **✅ Conversaciones finalizadas** con la cantidad, que lleva al historial completo.
- Cada tarjeta abierta dice **lo que hizo la otra persona**: "🔔 Caro cerró la conversación y marcó 2 libros como
  vendidos" (o "todavía no marcó nada"). Sale de `theirs` de cada artículo y del cierre de su lado (`otherClosedAt`).
- Detalle: cada uno marca **su** lado, libro por libro o todo junto, y puede desmarcar mientras esté abierta.
  - Comprador "Lo compré" → el libro sale de su lista de Compro (`wants`).
  - Vendedor "Lo vendí" → su publicación de ese libro pasa a vendida (`offers.status = 'sold'`).
  - Se ve, como información, lo que marcó la otra persona y si ya cerró su lado.
- **Cerrar conversación** cierra solo mi lado; los libros sin marcar quedan como *ignorados*. No se reabre
  (salvo que alguien vuelva a contactar por libros nuevos: ahí se reabre para los dos).
- Base: `conversations` + `conversation_books` (SQL `012`) + `conversation_uniforms` (SQL `021`), solo lectura por RLS
  para las dos personas; todo cambio pasa por `mark_conversation_book`, `mark_conversation_uniform`,
  `mark_conversation_all`, `close_conversation`, `conversation_contact`.
- En el modelo cada conversación tiene `items` (libros y prendas, con `kind` y `key`) y `counts`; la vista dibuja cada
  uno con `bookInfo` o `uniformInfo`.
- Código: `ConversationRepository` → `ConversationsModel` → `ConversationView` / `conversationCard` →
  `ConversationController` / `ConversationsListController`.

## Modelo de datos (Supabase)

Scripts en `supabase/`, se corren en orden en el SQL Editor: `001_base.sql`, `002_modelo.sql`, `003_datos_st_johns.sql`, `004_un_admin_minimo.sql`, `005_autor_editorial.sql`, `006_listas_2027.sql`, `007_contactar_vendedor.sql`, `008_idioma.sql`, `009_sedes.sql`, `010_contactar_comprador.sql`, `011_nombre_otramano.sql`, `012_conversaciones.sql`, `013_reporte_diario.sql` (reporte por notificación ntfy, ver `docs/REPORTE_DIARIO.md`), `014_reporte_4_veces.sql` (el reporte a las 10, 14, 18 y 22 h), `015_uniformes.sql` (catálogo de uniformes), `016_uniformes_st_johns.sql` (los 48 artículos de uniforme de St John's), `017_uniformes_correcciones.sql` (Darwin y Pantalón), `018_vendo_uniformes.sql` (publicaciones de uniformes), `019_compro_uniformes.sql` (uniformes que busca cada familia), `020_contacto_uniformes.sql` (contacto por WhatsApp en las coincidencias de uniformes), `021_conversaciones_uniformes.sql` (prendas en las conversaciones), `022_reporte_libros_sedes.sql`, `023_secundaria_st_johns.sql` (1° a 6° año), `024_uniformes_lista_nueva.sql` (reemplaza el catálogo de uniformes por la lista nueva de 52 artículos y borra lo que dependía del anterior).

| Tabla | Qué guarda | Quién escribe |
|---|---|---|
| `schools` | Escuela + código de invitación | admin (SQL) |
| `profiles` | Nombre de cada usuaria (se crea solo al entrar con Google) | la propia usuaria |
| `profile_contact` | WhatsApp — **privado**, solo lo ve la dueña | la propia usuaria |
| `campuses` | Sedes de cada escuela | admin |
| `school_members` | Quién pertenece a cada escuela, con qué rol (`admin`/`member`) y su sede (`campus_id`) | vía `join_school()` y `set_my_campus()` |
| `grades` | Grados de cada escuela | admin |
| `books` | Catálogo por grado: título, autor, editorial y precio estimado | admin |
| `uniform_items` | Catálogo de uniformes por escuela: categoría, artículo, talles (`text[]`) y precio de referencia | admin |
| `uniform_offers` | "Vendo uniformes": artículo + talle + estado (`new`/`very_good`/`good`) + nota (≤255) + disponibilidad | la vendedora |
| `uniform_wants` | "Compro uniformes": artículo + talle que busca cada familia (sin repetir) | la propia usuaria |
| `uniform_contacts` | registro de "Iniciar contacto" en coincidencias de uniformes | nadie directo (solo las funciones de `020`) |
| `offers` | "Vendo": libro del catálogo que ofrece una mamá (`available`/`reserved`/`sold`) | la vendedora |
| `wants` | "Busco": libros que necesita una mamá | la propia usuaria |
| `contacts` | Registro de cada contacto por publicación | vía `contact_seller()` / `contact_buyer()` |
| `conversations` / `conversation_books` | Conversaciones comprador-vendedor y el estado de cada libro de cada lado | vía funciones (SQL 012) |
| `conversation_uniforms` | Lo mismo para cada prenda (artículo + talle) de la conversación | vía funciones (SQL 021) |

**Reglas (RLS):**
- Grupo cerrado: todo se ve solo si sos miembro de esa escuela. Sin login no se ve nada.
- Grados, libros y artículos de uniforme: los ven los miembros, los editan solo admins.
- Cada mamá crea y borra solo sus propios "vendo" y "busco".
- El WhatsApp nunca se lee directo: `contact_offer(id)` registra el contacto y recién ahí lo devuelve.

**Funciones que llama la app (RPC):**
- `join_school(p_code)` → se une a la escuela con el código de invitación.
- `contact_offer(p_offer)` → "Me interesa": devuelve nombre y WhatsApp de la vendedora y el título.

**Hacer admin a alguien:** desde la app, Administrar › Miembros. O por SQL Editor:
```sql
update school_members set role = 'admin'
where user_id = (select id from auth.users where email = 'mail@ejemplo.com');
```

**Probar las reglas en local** (Postgres 16): `supabase/tests/run.sh`.

## Probar en local

Los módulos ES no funcionan abriendo el archivo con doble click (`file://`). Hay que servirlo:

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```
