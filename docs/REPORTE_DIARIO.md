# Reporte diario por notificación (ntfy)

Todos los días a las **10, 14, 18 y 22 h (Argentina)** Supabase arma un resumen de uso (solo cantidades) y lo manda como
**notificación push** al celular de quien esté suscripto. Lo hace el SQL `supabase/013_reporte_diario.sql`,
sin servidores extra: **Supabase Cron** (pg_cron) dispara la función y **pg_net** publica el mensaje en
**ntfy** (https://ntfy.sh), un servicio gratis y sin cuenta para mandarse notificaciones.

ntfy funciona con **temas**: quien publica y quien está suscripto usan el mismo nombre de tema. No hay
contraseña: el nombre del tema **es** la contraseña, por eso es largo y aleatorio y **no va en este repo**
(vive en el Vault de Supabase y lo tiene Lucho).

Ejemplo de la notificación (datos inventados):

```
📊 OtraMano · 04/12
👨‍👩‍👧 Familias: 40 (+12 hoy)
📱 Con WhatsApp: 28
🔎 Libros buscados: 139
📚 Libros en venta: 39
💬 Conversaciones: 8 (+3 hoy)
✅ Libros comprados: 10

📍 Pilar 5 · Martínez 10 · Puertos 21 · Sin sede 4
```

## Cómo se activa (lo hace Lucho, una sola vez)

1. **Supabase → SQL Editor:** correr `supabase/013_reporte_diario.sql`. Si pide habilitar las extensiones
   `pg_cron` o `pg_net`, habilitarlas en Database → Extensions y volver a correrlo.
2. **Cargar el tema en el Vault** (no va en el repo). En el SQL Editor:
   ```sql
   select vault.create_secret('NOMBRE-DEL-TEMA', 'reporte_ntfy_tema');
   ```
3. **Probar ya:** `select public.enviar_reporte_diario();` devuelve `1` si publicó (`0` si falta el tema)
   y en unos segundos llega la notificación.

## Cómo recibirlo en el celular (cada persona: Lucho, Laly…)

1. Instalar **ntfy** desde la App Store (o Google Play). Es gratis y no pide cuenta.
2. Abrirla, aceptar las notificaciones y tocar **+** (suscribirse a un tema).
3. Pegar el **nombre del tema** (pedírselo a Lucho), dejar el servidor por defecto (`ntfy.sh`) y tocar
   **Subscribe**.

## Cambiar algo
- **Horarios:** el cron está en UTC (Argentina = UTC − 3). Hoy: `0 1,13,17,21 * * *` = 22, 10, 14 y 18 h
  (SQL 014). Para cambiarlos, volver a correr
  `select cron.schedule('reporte-diario-otramano', '<min> <horas UTC> * * *', 'select public.enviar_reporte_diario()');`
- **Correr uno ya:** `select public.enviar_reporte_diario();`
- **Sumar a alguien:** que instale ntfy y se suscriba al mismo tema.
- **Si el tema se filtró:** inventar uno nuevo, cambiarlo en Project Settings → Vault
  (`reporte_ntfy_tema`) y volver a suscribirse con el nuevo.
- **Apagarlo:** `select cron.unschedule('reporte-diario-otramano');`
- **Ver si corrió:** `select * from cron.job_run_details order by start_time desc limit 5;`
  y la respuesta de ntfy en `select * from net._http_response order by created desc limit 5;`

## Segundo reporte: libros por sede (18 h)

Todos los días a las **18 h (Argentina)** llega otra notificación, **📚 Libros por sede**, al mismo tema de ntfy.
Lo hace el SQL `supabase/022_reporte_libros_sedes.sql` (tarea de cron `reporte-libros-sedes`, `0 21 * * *`).
Por cada sede y cada grado dice cuántos libros se **buscan** (Compro) y cuántos hay **en venta** (Vendo, solo los
disponibles). La sede de un libro es la que eligió la familia que lo busca o lo vende; si no eligió, va en
"Sin sede". Solo cantidades, nunca nombres.

Ejemplo (datos inventados):

```
📚 Libros por sede · 07/12
📍 Pilar (🔎 12 · 📚 9)
• Grade 1: 🔎 5 · 📚 3
• Grade 2: 🔎 7 · 📚 6

📍 Sin sede (🔎 2 · 📚 0)
• Grade 1: 🔎 2 · 📚 0

🔎 buscados (Compro) · 📚 en venta (Vendo)
```

- **Correr uno ya:** `select public.enviar_reporte_libros_sedes();` (ver el texto sin mandarlo:
  `select public.reporte_libros_sedes_texto();`)
- **Apagarlo:** `select cron.unschedule('reporte-libros-sedes');`
