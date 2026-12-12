# Marca OtraMano — para marketing, redes y piezas

## Nombre y lema
- **OtraMano** (una palabra, M mayúscula). Escrito: "Otra" en tinta y "Mano" en verde hoja.
- Portada de la app (desde 8/12/2026): **"Si está bueno, *pasalo.*"** + "Dale una segunda oportunidad a las cosas
  que tus hijos ya no usan y encontrá lo que necesitan, entre familias de tu comunidad escolar."
  Se usa porque la app ya no es solo de libros (también uniformes).
- Lema original, para piezas de libros: **"Los libros también pasan de grado."**
- Idea: los libros del colegio pasan de una familia a otra, de un grado al siguiente. Se ahorra plata y se reusa.
- Antes se llamó PasaLibro (no usar: ese nombre es de otro).

## Logo (desde 11/12/2026)
Tres flechas que giran en círculo (en petróleo, verde agua y celeste grisáceo) alrededor de una pila de libros,
una remera en su percha y una pelota: las cosas del colegio que pasan de una familia a otra.
- `img/logo.svg` (fondo transparente, para la web), `img/logo-512.png`, `logo-180.png` (ícono del celular),
  `logo-120.png` (fondo blanco) y `img/favicon-64.png`.
- El primer dibujo vino en verdes y arena; se recoloreó a la paleta de abajo (Lucho prefirió estos tonos).
- Para piezas chicas (menos de 32 px) se pierden la percha y la pelota.

## Colores (de `css/styles.css`, desde 11/12/2026)
Tomados de la pieza "marcalo en la app" que eligió Lucho: petróleo, verde agua y azul pizarra.
| Nombre | Hex | Uso |
|---|---|---|
| Papel | `#F7F9F9` | fondo principal (blanco apenas frío) |
| Papel 2 / Burbuja | `#E5EDF0` | fondos secundarios, globos de texto, fondo de videos |
| Tinta (azul pizarra) | `#0F3B41` | textos, portada, barra de abajo |
| Tinta 2 | `#4A666B` | textos secundarios |
| Petróleo | `#2F7A87` | acento principal ("Mano", botones, números). Texto blanco encima: contraste 4,9 |
| Petróleo oscuro | `#1F5F68` | sombra de botones, texto sobre fondos claros |
| Verde agua | `#71AAB1` | manchas y detalles decorativos |
| Bruma | `#B1CDD0` | sombras de tarjetas, bordes suaves; versión clara `#9FD0D4` para destacar sobre tinta ("pasalo.") |
| Rojo ladrillo | `#B4442A` | solo errores y botones de borrar |

Fondos suaves: petróleo `#E2F0F1` (texto `#1F5F68`), gris azulado `#EDF1F3` (texto `#4A5F66`).
Los pares de texto y fondo pasan el contraste AA (4,5 o más), salvo los textos apagados de ayuda (`#71898D`).
El verde de WhatsApp (`#25D366`) se mantiene en su botón.

## Tipografía
- **Plus Jakarta Sans** en toda la interfaz (desde 12/12/2026): más profesional, limpia y minimalista.
  Versión variable WOFF2 alojada en `fonts/` (licencia OFL, en `fonts/OFL-PlusJakartaSans.txt`), sin Google Fonts.
  Familia: `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`.
- **Logotipo "OtraMano":** sigue en **Lexend 800** (archivo mínimo `fonts/lexend-logo.woff2`, solo esas letras).
  Para piezas offline está en npm: `@fontsource-variable/lexend` y `@fontsource-variable/plus-jakarta-sans`.
- **Pesos:** 400 lectura · 500 jerarquía intermedia · 600 títulos, nombres y acciones · 700 solo en el lema de la portada y en Publicá / Buscá / Coordiná (excepción, ver abajo).
  Nada de 800/900, ni mayúsculas sostenidas, ni espaciado extra entre letras, ni sombras en textos.
- **Escala** (px en celular; en el CSS van en rem para respetar el tamaño de letra del teléfono).
  Está centralizada en `css/styles.css` (`:root`): cada componente usa un rol con `font: var(--type-…)`.
  Achicada para celular el 12/12/2026 (antes título 28, texto 15, botones 14). Botones, filtros y selectores
  conservan el alto de antes (su renglón queda en 1.1375rem) para no achicar la superficie táctil.

| Rol (`--type-…`) | Tamaño / peso / interlineado | Dónde |
|---|---|---|
| `title` | 24 / 600 / 1.25 | título de cada pantalla |
| `greeting` | 20 / 500 / 1.25 | «¡Hola, Ana!» |
| `person-title` | 20 / 600 / 1.3 | nombre de la persona en una conversación |
| `headline` | 20 / 600 / 1.25 | modales, panel «Publicar una prenda» |
| `nav-title` | 16 / **700** / 1.35 | tarjetas Publicá / Buscá / Coordiná del inicio (descripción: `desc`, 13 / 400) |
| `section` | 16 / 600 / 1.35 | títulos de sección, grado, «Libros solicitados» |
| `subhead` | 15 / 600 / 1.4 | grupos, categorías (Libros, Uniformes, Campera…) |
| `person` | 15 / 600 / 1.4 | nombres de personas |
| `item` | 14 / 500 / 1.45 | libros y prendas |
| `price` | 14 / 600 / 1.4 | precios (números tabulares) |
| `body` | 14 / 400 / 1.5 | texto general |
| `desc` | 13 / 400 / 1.5 | descripciones, instrucciones, sin resultados |
| `action` / `action-secondary` | 13 / 600 y 500 / 1.3 | botones |
| `chip` | 13 / 600 / 1.3 | filtros y selectores de categoría |
| `option` | 13 / 500 / 1.3 | grado, talle, condición (600 al elegirlo) |
| `link` | 13 / 600 / 1.4 | enlaces y acciones de texto (Ver más, Quitar) |
| `label` | 13 / 500 / 1.4 | etiquetas de campos, talle |
| `meta` | 13 / 400 / 1.4 | información secundaria, editorial y autor |
| `tag` | 12 / 500 / 1.4 | estados y etiquetas chicas, sede, Disponible/Reservado/Vendido |
| `counter` | 18 / 600 / 1.15 | contadores destacados (números tabulares) |
| `bubble` | 12 / 600 / 1.2 | contadores dentro de burbujas |
| `legal` | 12 / 400 / 1.5 | footer, «Se guarda solo» |
| `input` | 16 / 400 / 1.4 | campos y selectores (16 evita el zoom de Safari en iPhone) |

- **Excepción intencional (12/12/2026):** los títulos Publicá, Buscá y Coordiná van en **Bold 700**, color tinta `#0F3B41`,
  para destacar las tres acciones principales de OtraMano. Es el único texto de la interfaz (además del lema) en 700;
  ningún otro título debe copiarlo.
- Nombres largos (libros, prendas, personas) pasan de línea: nunca se achican ni se cortan con «…».

## Tono
- Español rioplatense, cercano, con voseo ("tocás", "marcá", "entrás").
- Simple y práctico: frases cortas, verbos de acción. Nada de tecnicismos.
- Habla a **familias** (en la práctica, mayormente mamás de la escuela).
- Ícono de la app: el logo (antes era el emoji 📚, que sigue para la categoría Libros). Secciones: 📗 Quién tiene tus libros · 📙 Quién necesita tus libros · 💬 Conversaciones.

## Mensajes clave
1. Comprá los libros del colegio a otras familias, y vendé los que ya usaron tus hijos.
2. Solo libros de la lista oficial de cada grado: no hay que publicar nada, solo marcar.
3. Ves primero las familias de tu sede y quién tiene más de los libros que necesitás.
4. Un toque y se abre WhatsApp con el mensaje listo.
5. Grupo cerrado: solo familias de la escuela, entrando con un código.
6. Precios de referencia: el precio final lo acuerdan entre ustedes. Sin comisiones.

## Guion del video "Cómo funciona" (≈50 s)
> Otra Mano: las familias del colegio se pasan los libros de un grado al otro. Entrás con tu cuenta de Google y,
> la primera vez, elegís tu sede y dejás tu WhatsApp. En Compro, tocás "lo quiero" en los libros que necesitás,
> o "quiero todos". En Vendo, marcás los libros que ya usaste y querés pasar. En el inicio, ves quién tiene tus
> libros y quién necesita los tuyos, primero los de tu sede. Abrís una familia, ves qué libros coinciden, y tocás
> el botón verde. Se abre WhatsApp con el mensaje listo, y la lista de libros. La charla queda en Conversaciones:
> marcás lo que compraste y, al terminar, la cerrás. Otra Mano. Los libros también pasan de grado.

## Cuidados
- No usar el logo ni el escudo de St John's sin permiso del colegio; nombrarlo como texto está bien.
- En capturas y videos, siempre datos inventados (nunca nombres o teléfonos reales de familias).
- Formatos habituales de LayerUp: Instagram 1080×1350 (carrusel) o 1080×1080, historias/reels 1080×1920,
  flyers para WhatsApp.
