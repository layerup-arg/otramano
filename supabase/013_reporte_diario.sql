-- 013 · Reporte diario por WhatsApp (solo cantidades)
-- Todos los días a las 21 h de Argentina (00:00 UTC) arma un resumen de uso y lo manda por WhatsApp
-- a cada destinatario cargado en el Vault de Supabase, usando CallMeBot (https://www.callmebot.com).
--
-- Los teléfonos y las claves de CallMeBot NO van en este repo: viven en el Vault, un secreto por persona,
-- con nombre que empieza con "reporte_whatsapp_" y valor "telefono|apikey" (ej. "5491100000000|123456").
-- Ver docs/REPORTE_DIARIO.md.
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
    E'📊 *OtraMano* · %s\n\n'
    '👨‍👩‍👧 Familias: %s (+%s hoy)\n'
    '📱 Con WhatsApp: %s\n'
    '🔎 Libros buscados: %s\n'
    '📚 Libros en venta: %s\n'
    '💬 Conversaciones: %s (+%s hoy)\n'
    '✅ Libros comprados: %s\n\n'
    '📍 %s',
    to_char((select d from hoy), 'DD/MM'),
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

-- Manda el reporte a cada destinatario del Vault
create or replace function public.enviar_reporte_diario()
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_texto text := public.reporte_diario_texto();
  v_n     int  := 0;
  r       record;
begin
  for r in select decrypted_secret as valor
             from vault.decrypted_secrets
            where name like 'reporte_whatsapp_%'
  loop
    perform net.http_get(
      url    := 'https://api.callmebot.com/whatsapp.php',
      params := jsonb_build_object(
                  'phone',  split_part(r.valor, '|', 1),
                  'apikey', split_part(r.valor, '|', 2),
                  'text',   v_texto)
    );
    v_n := v_n + 1;
  end loop;
  return v_n;  -- cuántos mensajes se mandaron
end $$;

revoke all on function public.reporte_diario_texto()  from public, anon, authenticated;
revoke all on function public.enviar_reporte_diario() from public, anon, authenticated;

-- Programarlo: 00:00 UTC = 21:00 en Argentina (no hay horario de verano). Si ya existía, se reemplaza.
select cron.schedule('reporte-diario-otramano', '0 0 * * *', 'select public.enviar_reporte_diario()');
