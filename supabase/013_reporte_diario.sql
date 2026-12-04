-- 013 · Reporte diario por notificación (ntfy, solo cantidades)
-- Todos los días a las 21 h de Argentina (00:00 UTC) arma un resumen de uso y lo publica en un "tema"
-- de ntfy (https://ntfy.sh). Lucho y Laly están suscriptos a ese tema en la app ntfy y les llega como push.
--
-- El nombre del tema funciona como contraseña (quien lo sabe, lee el reporte): NO va en este repo.
-- Vive en el Vault de Supabase, en un secreto llamado "reporte_ntfy_tema". Ver docs/REPORTE_DIARIO.md.
--
-- Las funciones son security definer y no se dan a anon ni a authenticated: solo las corre el cron.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Texto del reporte (cantidades sumadas, nunca datos de personas)
create or replace function public.reporte_diario_texto()
returns text
language sql stable security definer set search_path = public as $$
  with hoy as (select (now() at time zone 'America/Argentina/Buenos_Aires')::date as d),
  sedes as (
    select string_agg(format('%s %s', coalesce(c.name, 'Sin sede'), n), ' · '
                      order by c.sort_order nulls last) as txt
    from (select campus_id, count(*) as n from school_members group by campus_id) m
    left join campuses c on c.id = m.campus_id
  )
  select format(
    E'👨‍👩‍👧 Familias: %s (+%s hoy)\n'
    '📱 Con WhatsApp: %s\n'
    '🔎 Libros buscados: %s\n'
    '📚 Libros en venta: %s\n'
    '💬 Conversaciones: %s (+%s hoy)\n'
    '✅ Libros comprados: %s\n\n'
    '📍 %s',
    (select count(*) from school_members),
    (select count(*) from school_members
      where (joined_at at time zone 'America/Argentina/Buenos_Aires')::date = (select d from hoy)),
    (select count(*) from profile_contact),
    (select count(*) from wants),
    (select count(*) from offers where status = 'available'),
    (select count(*) from conversations),
    (select count(*) from conversations
      where (created_at at time zone 'America/Argentina/Buenos_Aires')::date = (select d from hoy)),
    (select count(*) from conversation_books where buyer_status = 'bought'),
    coalesce((select txt from sedes), 'Sin familias todavía')
  );
$$;

-- Publica el reporte en el tema de ntfy guardado en el Vault
create or replace function public.enviar_reporte_diario()
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_tema text;
begin
  select decrypted_secret into v_tema
    from vault.decrypted_secrets
   where name = 'reporte_ntfy_tema';
  if v_tema is null then
    return 0;  -- todavía no se cargó el tema en el Vault
  end if;

  perform net.http_post(
    url     := 'https://ntfy.sh/',
    body    := jsonb_build_object(
                 'topic',   v_tema,
                 'title',   format('📊 OtraMano · %s',
                              to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'DD/MM')),
                 'message', public.reporte_diario_texto(),
                 'tags',    jsonb_build_array('books')),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return 1;  -- 1 = publicado, 0 = falta el tema
end $$;

-- Por si quedó del plan anterior (CallMeBot): ya no se usa
-- Borrar a mano en Project Settings → Vault los secretos "reporte_whatsapp_*", si se llegaron a cargar.

revoke all on function public.reporte_diario_texto()  from public, anon, authenticated;
revoke all on function public.enviar_reporte_diario() from public, anon, authenticated;

-- Programarlo: 00:00 UTC = 21:00 en Argentina (no hay horario de verano). Si ya existía, se reemplaza.
select cron.schedule('reporte-diario-otramano', '0 0 * * *', 'select public.enviar_reporte_diario()');
