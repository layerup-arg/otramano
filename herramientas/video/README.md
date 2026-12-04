# Video "Cómo funciona" (vertical 1080×1920, ~56 s, con voz)

Graba la app real con **datos inventados** (Supabase simulado con Playwright), arma escenas con textos y
toques, y le pone una voz sintética argentina generada **offline**.

Todos los scripts trabajan en `/tmp/film/` (carpeta de trabajo, no se sube al repo).

## Preparar (una vez por máquina)
```bash
pip install playwright pillow numpy "sherpa-onnx<1.13" && playwright install chromium
mkdir -p /tmp/film/shots /tmp/film/gfx && cp captions.json /tmp/film/
# Tipografías de la marca
mkdir -p /tmp/fontsdl && cd /tmp/fontsdl && npm pack @fontsource-variable/nunito @fontsource-variable/fraunces \
  && for f in *.tgz; do tar xzf $f && mv package ${f%%-5*}; done
# Voz argentina (Piper es_AR "daniela", ~115 MB)
mkdir -p /tmp/sh && cd /tmp/sh && curl -L -o d.tar.bz2 \
  https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-es_AR-daniela-high.tar.bz2 && tar xjf d.tar.bz2
```
> sherpa-onnx 2.x ya no trae el conversor de texto a fonemas para Piper: usar `<1.13`.

## Generar
Desde la raíz del repo, con la app servida en el puerto 8765:
```bash
python3 -m http.server 8765 &        # en la raíz del repo
python3 herramientas/video/film.py   # 1. capturas de pantalla (shots/) + texto del WhatsApp + posiciones de toques
python3 herramientas/video/gfx.py    # 2. textos (captions.json), chat ilustrativo y placa final
python3 herramientas/video/render.py # 3. escenas y video mudo → /tmp/film/OtraMano_como_funciona.mp4
python3 herramientas/video/tts.py    # 4. voz, una frase por escena (vo_*.wav, vo.json)
```
```bash
python3 herramientas/video/mezcla.py  # 5. voz + video → /tmp/film/OtraMano_como_funciona_con_voz.mp4
```

## Cambiar cosas
- **Textos en pantalla:** `captions.json` → correr `gfx.py` y `render.py`.
- **Frases de la voz:** `tts.py` (diccionario `lines`). Escribir como se pronuncia: "Gúguel", "guásap",
  "Otra Mano"; evitar "St John's" (la voz lo lee mal).
- **Duración de cada toma:** lista `scenes` en `render.py` (la escena debe durar más que su frase + 0,5 s).
- **Datos de ejemplo** (familias, libros, ofertas): arriba de `film.py`. Siempre nombres inventados.
- `film.py` también sirve como base para **probar cualquier pantalla** sin tocar la base real.
