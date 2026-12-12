# Historia del proyecto

Cronología de lo hecho, para no perder el hilo entre sesiones. Lo más nuevo abajo.
(El historial de git empezó de nuevo al renombrar el repo; lo anterior está resumido acá.)

## 2026 — Antes de PasaLibro
- Lucho ya había hecho con Claude un **Prode del Mundial 2026** con el mismo stack (GitHub Pages en
  `layerup-arg.github.io` + Supabase). PasaLibro arrancó copiando ese enfoque, con un proyecto de Supabase nuevo.

## Construcción de PasaLibro
1. Página base con las conexiones a GitHub y Supabase y un "Estado del sistema" (versión publicada + conexión a la base).
2. Código ordenado en **OOP + MVC** (pedido explícito: poder editarlo a mano, no todo en un `index.html`).
3. **Login con Google** (Supabase Auth + cliente OAuth en Google Cloud) y **código de invitación** para sumarse a la escuela.
4. Modelo de datos con RLS: escuelas, perfiles, miembros, grados, libros, ofertas, búsquedas, contactos (SQL 001–002).
5. Datos de St John's (SQL 003) y **regla de un admin mínimo** (SQL 004).
6. **Administrar:** catálogo por grado (de a uno o pegando listas), ocultar/mostrar, borrar; **Miembros** con hacer/quitar admin.
7. Libros con **autor y editorial** (SQL 005) y **listas 2027** cargadas desde los PDF del colegio con precios estimados (SQL 006).
8. **Vendo** con WhatsApp privado y estados Disponible/Reservado/Vendido.
9. **Busco** (después "Compro") y la primera pantalla de **coincidencias**, ordenadas para comprarle lo más posible a la misma familia.
10. **Contactar a la vendedora** registrando el contacto antes de revelar el WhatsApp (SQL 007).
11. Ajustes de Compro/Vendo: sin confirmaciones, "Lo vendo"/"Vendo otro", "Quitar" sin dejar rastro, contador
    "N usuarios lo tienen/quieren", "Lo quiero" de un click, "Quiero todos".
12. Detalle de coincidencias: libros que coinciden, los que no y "también vende" separado; botón de contacto que arma
    un WhatsApp con saludo + lista de libros. Solo el comprador inicia; en Vendo se sacó "Ver quién los necesita".
13. **Idioma del libro** con bandera y orden por idioma (SQL 008). Aviso de **precios de referencia**.
14. Se charló cómo sumar más colegios y el costo de superar los 100 usuarios del modo prueba (sin decidir).

## 3–4 dic 2026 — Rediseño, nuevo nombre y lanzamiento
15. **Backup** de la app y de la base antes de los cambios grandes (JSON descargado por Lucho; no está en el repo).
16. **Sedes** por escuela (Pilar, Martínez, Puertos), pantalla de **bienvenida** (sede + WhatsApp), menú de la escuela
    (cambiar escuela/sede/datos) y **ventanas propias** en lugar de popups (SQL 009).
17. **Inicio con coincidencias:** "Quién tiene tus libros" y "Quién necesita tus libros", 2 de mi sede + "Ver más" con
    filtro por sede; contacto también desde el vendedor (SQL 010).
18. Arreglo de **WhatsApp en celular** (página en blanco) con ventana propia y link "Abrir WhatsApp".
19. **Nuevo nombre: OtraMano.** Renombre de repo (`pasalibro` → `otramano`), URL, claves internas, tabla `app_config`
    (SQL 011), Supabase y Google Cloud (nombre visible; los IDs no se pueden cambiar).
20. Inicio más compacto en celular (Compro y Vendo en una fila; Administrar como ícono). "Quitar todos" / "Vendo todos".
    Sin nombre de escuela sobre el saludo ni en la portada.
21. **Conversaciones** comprador-vendedor: iniciadas y finalizadas en el inicio, detalle para marcar comprado/vendido
    y cerrar (SQL 012). Estado del sistema solo para admins. Nuevos textos de Compro y Vendo.
22. **Lanzamiento:** se limpiaron ofertas, búsquedas, contactos y conversaciones de prueba (copia en el esquema
    `backup_prelanzamiento`). Quedaron 9 usuarios, 1 escuela, 3 sedes, 6 grados y 75 libros.
23. **Política de privacidad** (`privacidad.html`, Ley 25.326) y Google Auth **En producción**.
24. **Dominio `otramano.com.ar`:** registrado en NIC.ar; Cloudflare con 4 registros A a GitHub Pages
    (185.199.108–111.153) y CNAME `www` → `layerup-arg.github.io`, todo DNS only. Delegación en NIC.ar a
    `edward.ns.cloudflare.com` y `meilani.ns.cloudflare.com` (esperando que NIC publique).
25. **Video "Cómo funciona"** (56 s, vertical, con voz sintética argentina) generado con `herramientas/video/`.
26. Documentación para trabajar con Claude Code y Proyectos: `CLAUDE.md` y `docs/`.
27. **Reporte diario por WhatsApp** a las 21 h con las métricas sumadas (SQL 013, `docs/REPORTE_DIARIO.md`).
28. **Dominio conectado:** `otramano.com.ar` cargado en GitHub Pages y en las Redirect URLs de Supabase; login
    probado en el dominio nuevo. HTTPS forzado y Site URL de Supabase en el dominio nuevo.
29. **Reporte diario pasa a ntfy** (notificación push en el celular) en vez de WhatsApp/CallMeBot; SQL 013 y
    `docs/REPORTE_DIARIO.md` actualizados. SQL 013 corrido en Supabase, tema en el Vault y prueba enviada (ntfy respondió 200).
30. **Reporte 4 veces por día** (10, 14, 18 y 22 h) en vez de solo a las 21 h, a pedido de Lucho (SQL 014, ya corrido).
31. **Entorno de desarrollo (5/12/2026):** `js/config.js` elige la base según la dirección, cartel "Entorno de PRUEBA",
    `supabase/migrar.sh` (migraciones con registro y todo-o-nada), `supabase/nivelar.sh` (copia producción →
    desarrollo), GitHub Actions `publicar.yml` y `nivelar.yml` y `docs/ENTORNOS.md`.
    Puesta en marcha el mismo día: Supabase `otramano-dev`, login de Google, Cloudflare Pages (`dev.otramano.com.ar`),
    secretos en GitHub, GitHub Pages por Actions, PR #6 mergeado y primera nivelación OK.
32. **Uniformes, paso 1 (7/12/2026):** Administrar › Uniformes (alta, edición, ocultar y borrar artículos con
    categoría, talles y precio de referencia). Tabla `uniform_items` con RLS (`015_uniformes.sql`), probada en
    Postgres local (`supabase/tests/uniformes_test.sql`). Primero en `develop`.
33. **Uniformes de St John's (7/12/2026):** los 48 artículos de la lista de Lucho (13 categorías) cargados con
    `016_uniformes_st_johns.sql`, que se puede volver a correr sin duplicar. Primero en `develop`.
    Correcciones de tipeo (Darwing → Darwin, Pantalon → Pantalón) en `017_uniformes_correcciones.sql`.
    Administrar › Uniformes: alta arriba y categorías colapsables.
34. **Inicio por categorías (7/12/2026):** filas Libros y Uniformes con Compro / Vendo; los de uniformes llevan a
    una pantalla provisoria "Muy pronto". Primero en `develop`.
35. **Vendo uniformes (7/12/2026):** pantalla `#/uniformes/vendo` y tabla `uniform_offers` con RLS y validación del
    talle (`018_vendo_uniformes.sql`, probado en Postgres local). Primero en `develop`.
    Mismo día: formulario compacto (botón que lo abre, talles en grilla, se limpia y cierra al publicar).
36. **Compro uniformes (7/12/2026):** pantalla `#/uniformes/compro` y tabla `uniform_wants` (`019_compro_uniformes.sql`).
    Vendo y Compro uniformes pasan a compartir clases base (`UniformPickerModel/View/Controller`). Primero en `develop`.
37. **Quién tiene / necesita tus uniformes (7/12/2026):** pantallas `#/uniformes/coincidencias/tienen` y `…/necesitan`
    (coinciden prenda y talle) y contacto por WhatsApp (`020_contacto_uniformes.sql`). Links "¿Quién tiene tus …?" en
    Compro y "¿Quién necesita tus …?" en Vendo, de libros y de uniformes. Las coincidencias pasan a una base común
    (`BaseMatchesModel`) con una hija por categoría. El inicio todavía no muestra uniformes. Primero en `develop`.
38. **Conversaciones con uniformes (7/12/2026):** "Iniciar contacto" por uniformes crea o suma a la conversación
    (tabla `conversation_uniforms`, `021_conversaciones_uniformes.sql`). Una conversación puede tener libros y
    prendas; "Lo compré" / "Lo vendí" funcionan igual. Primero en `develop`.
39. **Inicio con coincidencias por categoría (7/12/2026):** bloques "Tienen lo que buscás" y "Buscan lo que vendés"
    con pestañas Libros / Uniformes (`HomeMatchesModel`, categorías en `js/categories.js`). Primero en `develop`.
40. **Verificación de marca en Google, preparación (8/12/2026):** página `terminos.html`, links Privacidad · Términos
    en los pies, portada con texto estático (visible sin JavaScript) y logo `img/logo.svg` / `logo-120.png` / `logo-512.png`.
    Los pasos en Google Cloud y Search Console los hace Lucho (ver PENDIENTES).
41. **Marca verificada en Google (8/12/2026):** términos y logo en producción (PR #24), dominio verificado en
    Search Console (TXT en Cloudflare), Información de la marca completa en Google Cloud (dominios autorizados:
    otramano.com.ar y los dos de Supabase; se sacó github.io), verificación automática aprobada y marca publicada.
    Para entrar a Google Cloud hubo que activar la verificación en 2 pasos en la cuenta layerup.arg.
40. **Compro uniformes con lo publicado (8/12/2026):** mientras se elige categoría, artículo y talle se listan las
    prendas publicadas que coinciden, con "Contactar"; con los 3 campos, "Publicar búsqueda". Primero en `develop`.
41. **Libros de secundaria (8/12/2026):** St John's suma 1° a 6° año (SQL 023, después de 6° grado). La grilla de
    Compro, Vendo y Administrar muestra 1°P..6°P y 1°S..6°S (en el celular, primaria arriba y secundaria abajo); el título
    dice "N° grado" o "N° año". Primero en `develop`. Los libros de cada año los carga un admin.
42. **Testing completo antes de producción (8/12/2026):** base local con las 23 migraciones y la app de `develop`,
    con familias inventadas en 2 escuelas: login, libros, uniformes, coincidencias, conversaciones, admin, sedes,
    permisos (RLS) y celular/compu. Todo OK salvo la mezcla de escuelas en "Mis prendas" de Uniformes (anotada en
    PENDIENTES, para la segunda escuela).
43. **Portada y textos para libros y uniformes (8/12/2026):** portada "Si está bueno, pasalo.", pasos, título,
    descripción, Privacidad y Términos ya hablan de libros y uniformes (PR 34).
44. **Herramienta de testing local (8/12/2026):** `herramientas/testing/` (base local + shim con RLS + Playwright).
    Reglas de trabajo anotadas en CLAUDE.md: PRs a `develop` se mergean directo; escuelas totalmente aisladas.
45. **Uniformes: botón de coincidencias junto a la lista (9/12/2026):** en Compro uniformes la lista pasa a
    "Prendas que busco" con el botón "¿Quién los tiene?" al lado; en Vendo, "Prendas que vendo" con "¿Quién las necesita?".
    En celular el botón se achica para entrar en la misma línea. "+ Buscar una prenda" y "+ Publicar una prenda" pasan
    arriba; el cartel de precios de referencia solo se ve con el formulario abierto, debajo de su título.
46. **Rediseño del inicio: Publicá, Buscá y Coordiná (11/12/2026):** el inicio quedó demasiado cargado, así que pasa a
    tener solo el saludo y 3 tarjetas grandes (las mismas 3 de la portada), cada una a su página: **Publicá**
    (`#/publica`, filas Compro/Vendo de libros y uniformes), **Buscá** (`#/busca`, "Tienen lo que buscás" y "Buscan lo que
    vendés") y **Coordiná** (`#/coordina`, conversaciones iniciadas y finalizadas). Los "← volver" llevan a la sección
    correspondiente. Pedido de Lucho.
47. **Buscá con filas por categoría (11/12/2026):** en Buscá ya no está el resumen con pestañas y las 2 primeras personas.
    Quedan los dos títulos ("Tienen lo que buscás" / "Buscan lo que vendés") con una fila por categoría (Libros,
    Uniformes) como las de Publicá, con el contador de personas que coinciden; cada fila lleva al listado completo.
    Pedido de Lucho.
48. **Coordiná más simple (11/12/2026):** quedan todas las conversaciones iniciadas y, debajo, solo una fila que lleva
    a las finalizadas (con la cantidad). Cada tarjeta abierta muestra lo que hizo la otra persona ("cerró la
    conversación", "marcó 3 libros como vendidos" o "todavía no marcó nada"). Pedido de Lucho.
49. **Logo, colores y tipografía nuevos (11/12/2026):** el logo de flechas en círculo con libros, remera y pelota
    reemplaza a la pila de libros en el encabezado, la portada, el ícono de la pestaña y el del celular. Primero se
    probó la paleta verde del logo; a Lucho no le gustó y quedó petróleo, verde agua y azul pizarra (logo recoloreado),
    con Lexend como tipografía. Detalle en `docs/MARCA.md`. Pedido de Lucho.
50. **Lista nueva de uniformes (11/12/2026):** Lucho pasó una lista nueva (52 artículos en 5 categorías: Campera,
    Deporte, Formal, Houses y Kinder). `024_uniformes_lista_nueva.sql` borra el catálogo anterior de St John's y todo lo
    que colgaba de él (publicaciones de Vendo y Compro, contactos, prendas en conversaciones y las conversaciones que
    eran solo de uniformes; las mixtas conservan sus libros) y carga la lista nueva ("Darwing" queda "Darwin", como en
    017). Primero en `develop`. Pedido de Lucho.
51. **Texto de Buscá (12/12/2026):** la tarjeta y el encabezado de Buscá dicen "Quién tiene lo que comprás y quién busca lo que vendés." Pedido de Lucho.
52. **Diagrama del modelo de datos (7/12/2026):** `docs/MODELO_DATOS.md` con el diagrama entidad-relación (mermaid)
    de todas las tablas hasta `024`, incluido uniformes, y una explicación corta por partes.
53. **Textos de Publicá, Buscá y Coordiná (12/12/2026):** para no repetir palabras, las tarjetas del inicio y el encabezado de cada sección dicen "Lo que querés comprar o vender.", "Quién lo tiene o quién lo necesita." y "El intercambio directamente por WhatsApp." Pedido de Lucho.
54. **Texto de Coordiná (12/12/2026):** queda "El intercambio por WhatsApp." (sin "directamente"). Pedido de Lucho.
55. **Tipografía Plus Jakarta Sans (12/12/2026):** toda la interfaz pasa de Lexend a Plus Jakarta Sans (variable, alojada en `fonts/`),
    con una escala tipográfica centralizada en `css/styles.css` (roles `--type-…`, detalle en `docs/MARCA.md`). Pesos 400–600
    (700 solo el lema), sin mayúsculas sostenidas, números tabulares en precios y contadores. El logotipo sigue en Lexend.
    Se sacó Google Fonts. Probado con datos inventados en iPhone 17 (402 px), 360 px y compu: sin desbordes ni textos cortados. Pedido de Lucho.
56. **Escala tipográfica más chica para celular (12/12/2026):** título 24, saludo 22, sección 16, artículos y texto 14,
    descripciones y botones 13, contadores 18 (detalle en `docs/MARCA.md`). Botones, filtros y selectores conservan su alto.
    Probado en iPhone 17, 360 px y con letra del sistema al 125 %: sin desbordes. Pedido de Lucho.
57. **Inicio más liviano (12/12/2026):** Publicá, Buscá y Coordiná usan un rol propio `--type-nav-title` (16 px, peso 500)
    y el saludo baja a 20 px, peso 500. Modales y demás roles sin cambios. Pedido de Lucho.
58. **Publicá, Buscá y Coordiná en Bold (12/12/2026):** `--type-nav-title` pasa a peso 700 (16 px, 1.35, tinta), como excepción
    documentada en `docs/MARCA.md` para destacar las tres acciones principales. Pedido de Lucho.
59. **Lo que no coincide va plegado (12/12/2026):** en el detalle de cada persona de Buscá (libros y uniformes, comprador y
    vendedor) se ve solo lo que coincide; "De tu lista no tiene" y "También vende/busca" quedan plegados y se abren con un toque
    (`views/matchBox.js`, `<details>`). La conversación suma abajo, plegado, "Lo demás de …": lo de tu lista que la otra persona
    no tiene y lo otro que vende o busca. Lo abierto sigue abierto al redibujar (`View.render`). Pedido de Lucho.
60. **Buscá con botones Qué compro / Qué vendo (12/12/2026):** una tarjeta por categoría (como Publicá) con dos botones, "Qué compro" (quién tiene lo que busco) y "Qué vendo" (quién busca lo que vendo), cada uno con el contador de personas. Se van los dos títulos y el texto "x personas". En celular los botones van debajo del nombre. Pedido de Lucho.
61. **Buscá: contadores más chicos (12/12/2026):** los números de Qué compro / Qué vendo bajan de tamaño. Pedido de Lucho.
62. **Buscá igual a Publicá (12/12/2026):** los botones pasan a "Compro" / "Vendo", en la misma línea que la categoría también en celular, con el contador como burbujita en la esquina. Pedido de Lucho.
