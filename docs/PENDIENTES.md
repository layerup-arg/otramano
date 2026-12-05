# Pendientes

En orden de prioridad. Al terminar algo, moverlo a `HISTORIA.md`.

## 0. Entorno de desarrollo (en curso, 5/12/2026)
Código listo (ver `docs/ENTORNOS.md`). Falta la puesta en marcha, en este orden:
1. Lucho crea el proyecto Supabase `otramano-dev` y pasa URL + publishable key → Claude las pone en `js/config.js`.
2. Google login en dev (redirect URI en Google Cloud + Client ID/Secret en Supabase dev, los pega Lucho).
3. Cloudflare Pages `otramano-dev` desde la rama `develop` + dominio `dev.otramano.com.ar`.
4. Secretos de GitHub `DATABASE_URL_DEV` y `DATABASE_URL_PROD` (Session pooler), los carga Lucho.
5. Mergear el PR del sistema a `main` (con el ok de Lucho) y pasar GitHub Pages a "Source: GitHub Actions".
6. Crear la rama `develop` y nivelar por primera vez.

## 1. Dominio otramano.com.ar (en curso)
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

## 2. Mejoras opcionales
- **Reporte diario por ntfy:** SQL 013 corrido y tema cargado en el Vault (4/12/2026). Falta que Lucho y Laly
  se suscriban en la app ntfy (pasos en `docs/REPORTE_DIARIO.md`).
- **Cache-busting:** que las familias no tengan que hacer Cmd+Shift+R después de cada publicación
  (versionar los imports o un `?v=` en `main.js`).
- Borrar el esquema `backup_prelanzamiento` en Supabase cuando ya no haga falta.
- Logo/ícono de la app (también sirve para redes y para la verificación de Google).
- Voz del video: si se quiere más natural, grabar el guion con voz humana y reemplazar el audio.

## 3. Crecimiento (ideas, sin decidir)
- Sumar otras escuelas (el modelo ya lo soporta: escuela + código + sedes + grados + catálogo).
- Difusión en St John's: grupos de WhatsApp de cada grado, video "Cómo funciona", flyer.
- Métricas simples para admins: familias activas, libros publicados, contactos, conversaciones cerradas.
