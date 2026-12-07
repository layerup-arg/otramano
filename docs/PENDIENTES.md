# Pendientes

En orden de prioridad. Al terminar algo, moverlo a `HISTORIA.md`.

## 1. Uniformes: compra-venta (en curso, pedido de Lucho 7/12/2026)
Hecho: **paso 1**, Administrar › Uniformes (catálogo de artículos: categoría, artículo, talles, precio de referencia),
en `develop`; inicio con filas Libros / Uniformes y botones Compro / Vendo (los de uniformes, por ahora a una
pantalla "Muy pronto"). Falta, en este orden:
1. Pruebas en https://dev.otramano.com.ar (los 48 artículos reales de St John's ya están cargados con el SQL 016).
   Producción, cuando Lucho lo pida: ahí se crean la tabla y los artículos solos.
2. **Vendo uniformes:** la familia elige artículo + talle (y estado: nuevo / usado) de lo que cargó el admin.
3. **Compro uniformes:** la familia marca artículo + talle que necesita.
4. Coincidencias por artículo y talle en el inicio, y contacto por WhatsApp como con los libros (conversaciones).
Para definir con Lucho: ¿se publica una prenda por talle o varias juntas?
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
4. Google Cloud (proyecto OtraMano) → Información de la marca: página principal `https://otramano.com.ar/`,
   privacidad `https://otramano.com.ar/privacidad.html`, dominio autorizado `otramano.com.ar`.
5. Verificar el dominio en **Google Search Console** (registro TXT en Cloudflare).
6. Pedir la **verificación de la marca** en Google (2–3 días hábiles), opcionalmente con logo. Objetivo: que la
   pantalla de Google diga "OtraMano" en vez de `ncodklvyclrcshlxeqqp.supabase.co`.
   (Alternativa más cara: dominio propio en Supabase Auth, plan pago.)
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
