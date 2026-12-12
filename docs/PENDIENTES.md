# Pendientes

En orden de prioridad. Al terminar algo, moverlo a `HISTORIA.md`.

## 1. Uniformes y secundaria: listos en `develop`, esperando que Lucho pida producción
Uniformes completo (catálogo, Vendo, Compro con filtro progresivo, coincidencias, conversaciones mixtas, inicio
por categoría; SQL 015–021, catálogo reemplazado por la lista nueva de 52 artículos con SQL 024) y grilla de secundaria (SQL 023). **Testing completo hecho el 8/12/2026** (ver HISTORIA):
todo OK. Al pasar a producción se crean solas las tablas, los artículos y los grados.

## 1b. Libros de secundaria (en `develop`, 8/12/2026)
1° a 6° año ya están como grados en dev (SQL 023). Falta: cargar los libros de cada año desde Administrar
(o pasar las listas para cargarlas por SQL) y probar en https://dev.otramano.com.ar.

## 1c. Al pasar dev a producción (cuando Lucho lo pida, no antes)
En ese mismo paso: migrar producción de GitHub Pages a Cloudflare Pages (como ya está dev) y poner privado el repo
`otramano`. Motivo: GitHub Pages gratis no publica desde un repo privado. El JS que corre en el navegador igual es
visible; lo que quedaría privado es el historial, los docs y las migraciones. La seguridad de los datos sigue
estando en Supabase (RLS). Decidido por Lucho el 12/12/2026.

## 2. Dominio y marca en Google: listos
`otramano.com.ar` con HTTPS, Supabase apuntando al dominio, marca verificada en Google (el login dice "OtraMano").
Detalle en HISTORIA.

## 3. Mejoras opcionales
- **Reporte por ntfy:** anda (4 veces por día + "Libros por sede"; Lucho y Laly suscriptos). Desde el 8/12/2026
  ntfy.sh a veces rechaza con 429 (límite diario por IP compartida de Supabase). Propuesto: cuenta ntfy con token en
  el Vault; falta que Lucho decida. Más adelante: reportes por escuela y con uniformes.
- **Cache-busting:** que las familias no tengan que hacer Cmd+Shift+R después de cada publicación
  (versionar los imports o un `?v=` en `main.js`).
- Borrar el esquema `backup_prelanzamiento` en Supabase cuando ya no haga falta.
- Video "Cómo funciona" (`herramientas/video/gfx.py`): todavía usa los colores, la tipografía y el logo viejos; actualizar
  antes de generar uno nuevo.
- Voz del video: si se quiere más natural, grabar el guion con voz humana y reemplazar el audio.

## 4. Crecimiento (ideas, sin decidir)
- Sumar otras escuelas (el modelo ya lo soporta: escuela + código + sedes + grados + catálogo). Antes de la segunda
  escuela: en Uniformes, "Prendas que vendo" y "Prendas que busco" muestran también las de otras escuelas si la familia
  está en dos (los `getMine` de `uniform_offers`/`uniform_wants` no filtran por escuela; visto en el testing del
  8/12/2026, Lucho decidió dejarlo para ese momento). También: reportes diarios por escuela.
- Difusión en St John's: grupos de WhatsApp de cada grado, video "Cómo funciona", flyer.
- Métricas simples para admins: familias activas, libros publicados, contactos, conversaciones cerradas.
