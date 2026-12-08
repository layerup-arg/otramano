# Pendientes

En orden de prioridad. Al terminar algo, moverlo a `HISTORIA.md`.

## 1. Uniformes: compra-venta (en curso, pedido de Lucho 7/12/2026)
Hecho, en `develop`: Administrar › Uniformes (catálogo, 48 artículos reales de St John's con SQL 016/017),
inicio con filas Libros / Uniformes, **Vendo uniformes** (SQL 018), **Compro uniformes** (SQL 019) y
**Quién tiene / necesita tus uniformes** por prenda y talle, con contacto por WhatsApp (SQL 020), con links desde
Compro y Vendo, **conversaciones** con prendas (SQL 021) e **inicio con pestañas por categoría**. Falta:
1. Pruebas en https://dev.otramano.com.ar. Producción, cuando Lucho lo pida: ahí se crean las tablas y los artículos solos.
(Sedes: definido, no se distinguen; ver DECISIONES.)

## 1b. Libros de secundaria (en `develop`, 8/12/2026)
1° a 6° año ya están como grados en dev (SQL 023). Falta: cargar los libros de cada año desde Administrar
(o pasar las listas para cargarlas por SQL) y probar en https://dev.otramano.com.ar.

## 2. Dominio otramano.com.ar (en curso)
Hecho: registro en NIC.ar, registros DNS en Cloudflare, delegación en NIC.ar a Cloudflare (4/12/2026).
Hecho el 4/12/2026: delegación publicada, dominio en GitHub Pages con **HTTPS forzado** (http y github.io redirigen
a `https://otramano.com.ar/`), Supabase con Site URL `https://otramano.com.ar/` y Redirect URLs del dominio nuevo y de
github.io. Login con Google probado de punta a punta en https. Pasos 1, 2 y 3: **listos**.
Falta, en este orden:
1. Confirmar que NIC.ar publicó la delegación (`https://dns.google/resolve?name=otramano.com.ar&type=NS` debe
   devolver los nameservers de Cloudflare) y que Cloudflare marca el sitio como **Active**.
2. GitHub → repo `otramano` → Settings → Pages → Custom domain: `otramano.com.ar` → esperar el chequeo DNS →
   **Enforce HTTPS**. (Eso agrega un archivo `CNAME` al repo; hacer `git pull` después.)
   Ojo: no hacerlo antes de que el DNS funcione, porque la URL vieja pasa a redirigir al dominio nuevo.
3. Supabase → Authentication → URL Configuration: Site URL `https://otramano.com.ar/` y redirect
   `https://otramano.com.ar/**` (dejar también la de github.io por un tiempo).
4. ✅ **Marca verificada y publicada en Google** (8/12/2026). Probado por Lucho: el login dice "OtraMano".
7. Actualizar README, CLAUDE.md, textos y el mensaje de WhatsApp con la URL nueva; probar el login de punta a punta.

## 3. Mejoras opcionales
- **Reporte diario por ntfy:** SQL 013 corrido y tema cargado en el Vault (4/12/2026). Falta que Lucho y Laly
  se suscriban en la app ntfy (pasos en `docs/REPORTE_DIARIO.md`).
- **Cache-busting:** que las familias no tengan que hacer Cmd+Shift+R después de cada publicación
  (versionar los imports o un `?v=` en `main.js`).
- Borrar el esquema `backup_prelanzamiento` en Supabase cuando ya no haga falta.
- Logo/ícono de la app (también sirve para redes y para la verificación de Google).
- Voz del video: si se quiere más natural, grabar el guion con voz humana y reemplazar el audio.

## 4. Crecimiento (ideas, sin decidir)
- Sumar otras escuelas (el modelo ya lo soporta: escuela + código + sedes + grados + catálogo). Antes de la segunda
  escuela: en Uniformes, "Mis prendas" y "Uniformes que busco" muestran también las de otras escuelas si la familia
  está en dos (los `getMine` de `uniform_offers`/`uniform_wants` no filtran por escuela; visto en el testing del
  8/12/2026, Lucho decidió dejarlo para ese momento). También: reportes diarios por escuela.
- Difusión en St John's: grupos de WhatsApp de cada grado, video "Cómo funciona", flyer.
- Métricas simples para admins: familias activas, libros publicados, contactos, conversaciones cerradas.
