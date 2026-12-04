# Reporte diario por WhatsApp

Todos los días a las **21 h (Argentina)** Supabase arma un resumen de uso (solo cantidades) y lo manda por
WhatsApp a quien esté anotado. Lo hace el SQL `supabase/013_reporte_diario.sql`, sin servidores extra:
**Supabase Cron** (pg_cron) dispara la función y **pg_net** llama a **CallMeBot**, un servicio gratis que
manda mensajes de WhatsApp a tu propio número.

Ejemplo del mensaje (datos inventados):

```
📊 *OtraMano* · 04/12

👨‍👩‍👧 Familias: 40 (+12 hoy)
📱 Con WhatsApp: 28
🔎 Libros buscados: 139
📚 Libros en venta: 39
💬 Conversaciones: 8 (+3 hoy)
✅ Libros comprados: 10

📍 Pilar 5 · Martínez 10 · Puertos 21 · Sin sede 4
```

## Cómo se activa (lo hace Lucho, una sola vez)

1. **Cada persona que quiera recibirlo** (Lucho, Laly) activa CallMeBot desde su WhatsApp: en
   https://www.callmebot.com, sección WhatsApp, están el número del bot y el mensaje que hay que mandarle.
   El bot responde con una **apikey** (un número).
2. **Supabase → SQL Editor:** correr `supabase/013_reporte_diario.sql`. Si pide habilitar las extensiones
   `pg_cron` o `pg_net`, habilitarlas en Database → Extensions y volver a correrlo.
3. **Cargar cada destinatario en el Vault** (no va en el repo). En el SQL Editor, una vez por persona:
   ```sql
   select vault.create_secret('5491100000000|APIKEY', 'reporte_whatsapp_lucho');
   ```
   Teléfono con código de país, sin `+` ni espacios (Argentina celular: `549` + área + número).
   El nombre tiene que empezar con `reporte_whatsapp_`.
4. **Probar ya:** `select public.enviar_reporte_diario();` devuelve cuántos mensajes mandó y en unos segundos
   llega el WhatsApp.

## Cambiar algo
- **Hora:** el cron está en UTC. 21 h Argentina = `0 0 * * *`. Para otra hora, volver a correr
  `select cron.schedule('reporte-diario-otramano', '<min> <hora UTC> * * *', 'select public.enviar_reporte_diario()');`
- **Sacar a alguien:** borrar su secreto en Project Settings → Vault.
- **Apagarlo:** `select cron.unschedule('reporte-diario-otramano');`
- **Ver si corrió:** `select * from cron.job_run_details order by start_time desc limit 5;`
  y la respuesta de CallMeBot en `select * from net._http_response order by created desc limit 5;`
