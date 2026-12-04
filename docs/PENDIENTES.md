# Pendientes

En orden de prioridad. Al terminar algo, moverlo a `HISTORIA.md`.

## 1. Dominio otramano.com.ar (en curso)
Hecho: registro en NIC.ar, registros DNS en Cloudflare, delegación en NIC.ar a Cloudflare (4/12/2026).
Hecho el 4/12/2026: delegación publicada (pasos 1), dominio cargado en GitHub Pages con DNS check OK (paso 2,
falta **Enforce HTTPS** cuando GitHub emita el certificado) y en Supabase se agregaron las Redirect URLs
`https://otramano.com.ar/**` y, **temporal**, `http://otramano.com.ar/**` (sacarla cuando HTTPS esté forzado).
Login con Google probado de punta a punta en el dominio nuevo. La URL de github.io ya redirige al dominio.
Falta del paso 3: cambiar la Site URL a `https://otramano.com.ar/` cuando ande HTTPS.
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
- **Activar el reporte diario por WhatsApp:** CallMeBot para Lucho y Laly, correr SQL 013 y cargar el Vault
  (pasos en `docs/REPORTE_DIARIO.md`).
- **Cache-busting:** que las familias no tengan que hacer Cmd+Shift+R después de cada publicación
  (versionar los imports o un `?v=` en `main.js`).
- Borrar el esquema `backup_prelanzamiento` en Supabase cuando ya no haga falta.
- Logo/ícono de la app (también sirve para redes y para la verificación de Google).
- Voz del video: si se quiere más natural, grabar el guion con voz humana y reemplazar el audio.

## 3. Crecimiento (ideas, sin decidir)
- Sumar otras escuelas (el modelo ya lo soporta: escuela + código + sedes + grados + catálogo).
- Difusión en St John's: grupos de WhatsApp de cada grado, video "Cómo funciona", flyer.
- Métricas simples para admins: familias activas, libros publicados, contactos, conversaciones cerradas.
