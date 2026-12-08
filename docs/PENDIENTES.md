# Pendientes

En orden de prioridad. Al terminar algo, moverlo a `HISTORIA.md`.

## 1. Uniformes: compra-venta (en curso, pedido de Lucho 7/12/2026)
Hecho, en `develop`: Administrar › Uniformes (catálogo, 48 artículos reales de St John's con SQL 016/017),
inicio con filas Libros / Uniformes, **Vendo uniformes** (SQL 018), **Compro uniformes** (SQL 019) y
**Quién tiene / necesita tus uniformes** por prenda y talle, con contacto por WhatsApp (SQL 020), con links desde
Compro y Vendo, **conversaciones** con prendas (SQL 021) e **inicio con pestañas por categoría**. Falta:
1. Pruebas en https://dev.otramano.com.ar. Producción, cuando Lucho lo pida: ahí se crean las tablas y los artículos solos.
(Sedes: definido, no se distinguen; ver DECISIONES.)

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
4. **Verificación de marca en Google** (en curso desde 8/12/2026). Hecho: `terminos.html`, links a Privacidad y
   Términos en todos los pies, portada con texto visible sin JavaScript (para el revisor de Google) y logo
   `img/logo-120.png` (120×120). Falta, lo hace Lucho:
   a. ✅ Páginas en producción (PR #24, 8/12/2026).
   b. ✅ Dominio verificado en Google Search Console (propiedad de Dominio, TXT `google-site-verification` en
      Cloudflare, cuenta layerup.arg, 8/12/2026). No borrar ese registro TXT.
   Bloqueo: Google Cloud pide activar la **verificación en 2 pasos** en la cuenta layerup.arg antes de entrar a la consola.
   c. Google Cloud (proyecto OtraMano) → Google Auth Platform → **Desarrollo de la marca**: nombre `OtraMano`,
      logo 120×120, página principal `https://otramano.com.ar/`, privacidad `https://otramano.com.ar/privacidad.html`,
      términos `https://otramano.com.ar/terminos.html`, dominio autorizado `otramano.com.ar` → Guardar.
   d. **Centro de verificación** → Verificar la marca. Tarda 2–3 días hábiles (con logo puede tardar más).
      Objetivo: que la pantalla de Google diga "Ir a OtraMano" en vez de `ncodklvyclrcshlxeqqp.supabase.co`.
   (Alternativa paga descartada: dominio propio en Supabase Auth.)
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
- Sumar otras escuelas (el modelo ya lo soporta: escuela + código + sedes + grados + catálogo).
- Difusión en St John's: grupos de WhatsApp de cada grado, video "Cómo funciona", flyer.
- Métricas simples para admins: familias activas, libros publicados, contactos, conversaciones cerradas.
