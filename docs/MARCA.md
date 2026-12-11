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
Tres flechas que giran en círculo (dos verdes y una arena) alrededor de una pila de libros, una remera en su
percha y una pelota: las cosas del colegio que pasan de una familia a otra.
- `img/logo.svg` (fondo transparente, para la web), `img/logo-512.png`, `logo-180.png` (ícono del celular),
  `logo-120.png` (fondo blanco) y `img/favicon-64.png`.
- Sobre fondo oscuro se ve bien tal cual; para piezas chicas (menos de 32 px) se pierden la percha y la pelota.

## Colores (de `css/styles.css`, tomados del logo)
| Nombre | Hex | Uso |
|---|---|---|
| Papel | `#F7F6EF` | fondo principal |
| Papel 2 | `#ECEADF` | fondos secundarios, fondo de videos |
| Tinta | `#2D3830` | gris verdoso oscuro: textos, portada, barra de abajo |
| Tinta 2 | `#56625A` | textos secundarios |
| Verde hoja | `#557F3A` | acento principal ("Mano", botones, avisos). Texto blanco encima: contraste 4,7 |
| Verde hoja oscuro | `#3D5F28` | sombra de botones, texto verde sobre fondos claros |
| Salvia | `#9CB573` | detalles; versión clara `#B9D094` para destacar sobre tinta ("pasalo.") |
| Arena | `#CDBB9D` | acento cálido: sombras de tarjetas, "lo buscan / te faltan" |
| Gris verdoso | `#7A847B` | color del logo (libros, pelota); en la app, textos apagados `#7C847E` |
| Rojo ladrillo | `#B4442A` | solo errores y botones de borrar |

Fondos suaves: verde `#E6EFDB` (texto `#3B5E27`), arena `#F1E8D6` (texto `#7A5A2E`), gris verdoso `#EBEFEA`.
Los pares de texto y fondo pasan el contraste AA (4,5 o más), salvo los textos apagados de ayuda (`#7C847E`, como antes).

## Tipografías
- **Fraunces** (títulos, serif con carácter, pesos 600–800).
- **Nunito** (textos y botones, redondeada, 400–800).
Ambas de Google Fonts; para piezas offline están en npm (`@fontsource-variable/fraunces`, `@fontsource-variable/nunito`).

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
