# Decisiones de producto y técnicas

Qué se decidió y por qué. Lo más nuevo arriba dentro de cada sección. Si una decisión cambia, se tacha o se
reescribe dejando el motivo.

## Producto

- **Uniformes (7/12/2026, pedido de Lucho):** se suma la compra-venta de uniformes. Primer paso: en Administrar,
  una sección **Uniformes** al lado de Libros donde el admin da de alta los artículos que las familias van a poder
  elegir. Mismo criterio que los libros: **las familias no cargan artículos libres**, eligen del catálogo.
  Cada artículo: categoría, artículo, talles disponibles y precio de referencia (opcional).
  - Catálogo **por escuela** (no por grado ni por sede): el uniforme es el mismo para toda la escuela.
    Principio general (Lucho, 7/12/2026): **todo se organiza por comunidad** (hoy, la escuela). Los artículos
    (libros, uniformes y los que vengan) son los mismos para toda la comunidad; **la sede es solo un filtro**
    para priorizar coincidencias cercanas, nunca separa catálogos.
  - La **categoría es un texto del artículo** (no una tabla aparte): se agrupan por ese texto y se sugieren las ya
    usadas. Si más adelante hace falta ordenarlas a mano, se pasa a tabla.
  - Los **talles son una lista por artículo** (`text[]`), en el orden en que los escribe el admin, porque mezclan
    números y letras (4, 6, 8… S, M, L) y cada prenda tiene los suyos.
- **Nombre: OtraMano** (dic 2026). "PasaLibro" ya existía. Lema: *"Los libros también pasan de grado."*
- **Solo el comprador inicia desde "Quién tiene tus libros"**; el vendedor también puede escribir a quien necesita
  sus libros desde "Quién necesita tus libros" (`contact_buyer`). En Vendo se sacó "Ver quién los necesita":
  Vendo solo muestra "N usuarios lo quieren".
- **La coordinación final (precio, entrega) sigue por WhatsApp.** La app solo arma el contacto y el mensaje
  (saludo + lista de libros + sede).
- **Precios de referencia:** cada libro tiene un precio estimado que carga el admin. En Compro, Vendo y
  coincidencias hay un aviso de que son referenciales: el precio final lo acuerdan las familias.
- **Conversaciones** (registro de cada contacto comprador-vendedor):
  - Si vuelven a contactarse el mismo comprador y vendedor, los libros nuevos **se suman a la misma** conversación
    (y si estaba cerrada, se reabre para los dos).
  - Cada uno marca su lado ("Lo compré" / "Lo vendí"), puede desmarcar mientras esté abierta.
  - Se ve lo que marcó la otra persona, como información.
  - Cerrar cierra solo mi lado; lo no marcado queda ignorado.
  - "Lo compré" saca el libro de Compro; "Lo vendí" pasa la publicación a vendida.
- **Vendo uniformes (7/12/2026, definido por Lucho):** se elige en orden categoría → artículo → talle → estado
  (Nuevo / Muy bien / Bien), todos obligatorios, más una nota libre de hasta 255 caracteres. **Una publicación =
  una prenda de un talle.** Carga arriba y mis publicaciones abajo, agrupadas por categoría y colapsables.
  Disponible / Reservado / Vendido y Quitar como en Vendo libros (un click, sin confirmar).
  Formulario compacto (Lucho): se abre con el botón "Publicar una prenda", talles y estado con botones, comentario
  detrás de "+ Agregar comentario", y al publicar se limpia y se cierra.
- **Compro uniformes (7/12/2026, Lucho):** igual que Vendo pero sin estado ni comentario (categoría → artículo →
  talle). No se puede buscar dos veces la misma prenda y talle. Código compartido por herencia (`UniformPicker*`).
- **Coincidencias de uniformes (7/12/2026, Lucho):** cada pantalla de compra tiene el link "¿Quién tiene tus …?" y
  cada una de venta "¿Quién necesita tus …?", a las coincidencias de SU categoría (libros o uniformes). En uniformes
  coinciden la **misma prenda y el mismo talle**. El inicio por ahora no cambia: Lucho va a rediseñarlo para varias
  categorías.
- **Compro uniformes muestra lo publicado mientras elegís (8/12/2026, Lucho):** la lista se va filtrando por
  categoría, artículo y talle, y se puede contactar directo desde ahí. "Publicar búsqueda" (con los 3 campos)
  guarda la búsqueda para las coincidencias, como antes.
- **Inicio con coincidencias por categoría (7/12/2026, diseño de Lucho):** dos bloques, "Tienen lo que buscás" y
  "Buscan lo que vendés", con una pestaña por categoría y su cantidad. "Buscan lo que vendés" muestra solo cuántas
  necesita (no "de tantas"). Se abre la primera categoría con coincidencias hasta que la persona elija.
- **Conversaciones con uniformes (7/12/2026, Lucho: "es la misma mecánica"):** iniciar contacto por uniformes crea o
  suma a la conversación como con los libros. Se eligió **una sola conversación por comprador y vendedor**, con libros
  y prendas juntos, en vez de conversaciones separadas por categoría: es la misma relación entre dos familias.
- **Inicio con una fila por categoría (7/12/2026, diseño de Lucho):** el espacio de Compro/Vendo libros pasa a ser
  una fila por categoría (Libros, Uniformes) con sus botones Compro y Vendo. Sumar una categoría = sumar una fila.
- **Inicio = coincidencias:** arriba las filas Compro/Vendo por categoría, después
  "Conversaciones iniciadas", "Quién tiene tus libros", "Quién necesita tus libros" (2 primeros de mi sede, "Ver más")
  y "Conversaciones finalizadas". "Estado del sistema" solo lo ven los admins.
- **Sedes:** cada escuela tiene sedes; cada familia elige la suya (preferencia, no restricción). Las coincidencias
  priorizan la propia sede y se pueden filtrar por sede o "Todas".
- **Bienvenida:** la primera vez se piden sede y WhatsApp (una sola vez). Se editan desde el menú del nombre de la escuela
  (Cambiar escuela / Cambiar sede / Datos de contacto). Administrar es un ícono 🛠️ al lado de ese menú.
- **Sin nombre de escuela** arriba del saludo ni en la portada antes de entrar.
- **Compro y Vendo funcionan igual:** un click en "Lo quiero" / "Lo vendo" guarda al instante, sin botón Guardar y
  sin confirmaciones. Hay "Quiero todos"/"Vendo todos" y "Quitar todos" por grado.
  Antes se llamaba "Busco"; se cambió a "Compro". "Lo tengo" pasó a "Lo vendo" y "Tengo otro" a "Vendo otro".
- **Quitar ≠ vender:** "Quitar" deja el libro como si nunca se hubiera cargado. Solo si se marcó vendido aparece "Vendo otro".
- **Idioma del libro** (🇬🇧 inglés / 🇦🇷 castellano): bandera antes del título; listados ordenados por idioma y después por título.
- **Datos del libro:** grado, título, autor, editorial, precio estimado, idioma. El admin los carga de a uno o pegando
  una lista (`título ; autor ; editorial ; precio`, también con tabs desde una planilla).
- **Mínimos datos:** no se carga en qué grado están los hijos; cada familia solo marca qué compra y qué vende.
- **Grupos cerrados por escuela con código de invitación.** Cada familia solo ve las escuelas a las que se sumó.
  Pensado para crecer a más escuelas sin cambiar el modelo.
- **La escuela nunca queda sin admin** (lo bloquea la base, SQL 004).
- **Se probó y se descartó** una columna "Buscados" y el título "Precio de Referencia" como columna en Vendo:
  a Lucho no le gustó, se revirtió.

- **Escuelas aisladas (Lucho, 7/12/2026):** cada escuela es un mundo aparte; nada se mezcla entre escuelas. Una
  familia en varias escuelas ve solo lo de la escuela elegida en el menú.
- **Textos generales (8/12/2026):** portada, pasos, título, Privacidad y Términos hablan de "libros y uniformes",
  no solo de libros.

## Técnicas

- **Reporte diario por notificación con Supabase Cron + pg_net + ntfy** (dic 2026). Todo dentro de Supabase,
  gratis y sin servidor. Primero se pensó WhatsApp con CallMeBot, pero Lucho eligió **ntfy** porque es más simple:
  una app gratis, sin cuenta ni registro por persona. ntfy solo recibe cantidades sumadas; el nombre del tema
  (que hace de contraseña) vive en el Vault, no en el repo.

- **Sin frameworks ni build:** módulos ES servidos tal cual por GitHub Pages, para que Lucho pueda editar a mano.
- **OOP + MVC** con clases base propias (`core/`): Model (EventEmitter), View, Controller, Router por hash.
- **Supabase** como única base, con RLS en todas las tablas y funciones `security definer` para lo sensible
  (contactos, conversaciones). Proyecto separado del Prode.
- **Ventanas propias** (`views/Modal.js`) en lugar de popups del navegador.
- **WhatsApp en celular:** abrir `wa.me` desde una ventana propia con un link real ("Abrir WhatsApp"), porque abrir
  una pestaña desde código dejaba una página en blanco en el celular. En compu se pre-abre la pestaña.
- **Renombre completo a OtraMano:** repo, URL, claves de localStorage y tabla `app_config` (SQL 011). Los usuarios
  tuvieron que volver a entrar; se aceptó porque era antes del lanzamiento.
- **Google en producción sin verificación:** solo nombre y email (no sensibles) y sin logo. Agregar un logo obliga
  a pedir verificación.
- **Dominio con Cloudflare solo como DNS** (nube gris, "DNS only"), porque GitHub Pages emite el certificado HTTPS
  y el proxy de Cloudflare lo impediría.
- **Videos y voz offline:** la voz se genera con sherpa-onnx + voz Piper `es_AR-daniela-high` (desde GitHub
  releases), sin mandar texto a servicios externos.
- **Entorno de desarrollo separado de producción (5/12/2026, aprobado por Lucho):** rama `develop` publicada en
  `dev.otramano.com.ar` (Cloudflare Pages) con un 2º proyecto Supabase gratis `otramano-dev`. Lucho prefirió que la
  base de prueba sea una **copia de producción** y no datos inventados: cuando pide "nivelá" se copia producción a
  desarrollo y se aplican las migraciones pendientes, para probar la migración con datos reales.
  Pasaje a producción solo con el "ok" de Lucho: merge `develop → main`, GitHub Actions aplica las migraciones
  (todas en una transacción, registradas en `migraciones.aplicadas`) y recién después publica. Se eligió por costo
  $0; se descartó Supabase Branching (plan Pro, ~US$25/mes). Detalle en `docs/ENTORNOS.md`.

## Costos y escala (consultado, sin decidir)

- Se charló el costo de salir del "modo prueba" para más de 100 usuarios y cómo sumar más colegios.
  Hoy todo corre en planes gratis (GitHub Pages, Supabase free, Cloudflare free). El dominio .com.ar se paga
  anualmente en NIC.ar.

## Secundaria (8/12/2026)

- Los años de secundaria son "grados" más del mismo catálogo de la escuela (`grades`, nombres "1° año".."6° año",
  orden 7–12). No hace falta otra tabla: coincidencias, conversaciones y reportes funcionan igual por libro.
- En la grilla se ven como **1°P..6°P** (primaria) y **1°S..6°S** (secundaria); el título usa el nombre completo
  ("6° grado", "2° año"). Pedido de Lucho.

- **Portada (8/12/2026):** el texto de la portada antes de entrar pasa a "Si está bueno, *pasalo.*" + "Dale una segunda oportunidad a las cosas que tus hijos ya no usan…", porque la app ya no es solo de libros (uniformes). Pedido de Lucho.
- **Inicio en 3 secciones (11/12/2026):** el inicio con sesión muestra solo 3 tarjetas: **Publicá** ("Publicá lo que
  necesitás comprar o vender"), **Buscá** ("Buscá lo que necesitás y mirá quién lo tiene") y **Coordiná** ("Contactá y
  seguí tus transacciones"), cada una a su página. Son los mismos 3 pasos de la portada, para que la app se entienda
  igual antes y después de entrar. Pedido de Lucho porque el inicio había quedado demasiado complicado.
- **Buscá sin resumen (11/12/2026):** en vez de las 2 primeras personas con pestañas, una fila por categoría con el
  contador de coincidencias, que lleva al listado completo. Más simple y igual a Publicá. Pedido de Lucho.

## Forma de trabajo (8/12/2026)
- PRs a `develop`: Claude los mergea directo, sin preguntar. A `main` (producción): solo con el "ok" de Lucho, y Claude
  nunca propone pasar a producción.

## Tipografía Plus Jakarta Sans (12/12/2026)
- Cambio solo tipográfico pedido por Lucho para una estética más profesional, moderna y minimalista: Plus Jakarta Sans
  en toda la interfaz; colores, logo, íconos, botones, márgenes y textos quedan igual.
- El logotipo "OtraMano" sigue en Lexend 800 (es parte de la identidad).
- Fuente alojada en el repo (WOFF2 variable, ~27 KB) en vez de Google Fonts: carga más rápido y no depende de terceros.
- Escala centralizada en roles (`--type-…`, ver `docs/MARCA.md`) en rem, para respetar el tamaño de letra del teléfono.
- Ese mismo día Lucho la achicó para celular (título 24, texto 14, botones 13, contadores 18): la primera escala
  resultaba demasiado grande en mobile. Pesos, interlineados, inputs (16) y logo no cambian; los botones mantienen su alto.
- El aviso de confirmación (barra «✓ Publicaste…») queda en 14/500 como el resto de los avisos, en vez de 20/600:
  es el mismo componente en toda la app y a 20 px ocupaba dos o tres renglones.

## Logo, colores y tipografía nuevos (11/12/2026)
- Logo nuevo que eligió Lucho: flechas en círculo con libros, remera y pelota. Dice mejor que OtraMano ya no es solo
  libros y que las cosas "circulan" entre familias.
- Paleta: primero se probó la del logo original (verdes y arena) y a Lucho no le gustó. Quedó la de la pieza
  "marcalo en la app": petróleo, verde agua y azul pizarra; el logo se recoloreó a esos tonos.
- Tipografía: Lexend en toda la app (antes Fraunces + Nunito), igual de estilo que esa pieza.
- El rojo queda solo para errores y borrar; el verde de WhatsApp no cambia. Botones con contraste AA.
