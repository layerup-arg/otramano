-- 022 · Reporte diario de libros por sede (ntfy, solo cantidades)
-- Todos los días a las 18 h de Argentina (21:00 UTC) manda una segunda notificación al mismo tema de ntfy
-- que el reporte de uso (ver 013 y docs/REPORTE_DIARIO.md), con:
--   por sede → por grado: cuántos libros se buscan (Compro) y cuántos hay publicados en venta (Vendo).
-- La sede de un libro es la sede que eligió la familia que lo busca o lo vende (school_members.campus_id).
-- Nunca nombres ni datos de personas: solo cantidades.
--
-- Las funciones son security definer y no se dan a anon ni a authenticated: solo las corre el cron.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Texto del reporte
create or replace function public.reporte_libros_sedes_texto()
returns text
language sql stable security definer set search_path = public as $$
  with
  -- Cada libro buscado o publicado, con su grado y la sede de la familia
  items as (
    select 'compro' as tipo, g.id as grade_id, m.campus_id
      from wants w
      join books b  on b.id = w.book_id
      join grades g on g.id = b.grade_id
      left join school_members m on m.school_id = g.school_id and m.user_id = w.user_id
    union all
    select 'vendo', g.id, m.campus_id
      from offers o
      join books b  on b.id = o.book_id
      join grades g on g.id = b.grade_id
      left join school_members m on m.school_id = g.school_id and m.user_id = o.seller_id
     where o.status = 'available'
  ),
  por_grado as (
    select campus_id, grade_id,
           count(*) filter (where tipo = 'compro') as compro,
           count(*) filter (where tipo = 'vendo')  as vendo
      from items
     group by campus_id, grade_id
  ),
  por_sede as (
    select p.campus_id,
           sum(p.compro) as compro,
           sum(p.vendo)  as vendo,
           string_agg(format('• %s: 🔎 %s · 📚 %s', g.name, p.compro, p.vendo), E'\n'
                      order by g.sort_order, g.name) as grados
      from por_grado p
      join grades g on g.id = p.grade_id
     group by p.campus_id
  )
  select coalesce(
    (select string_agg(
              format(E'📍 %s (🔎 %s · 📚 %s)\n%s', coalesce(c.name, 'Sin sede'), s.compro, s.vendo, s.grados),
              E'\n\n' order by c.sort_order nulls last, c.name)
       from por_sede s
       left join campuses c on c.id = s.campus_id),
    'Todavía no hay libros buscados ni publicados.'
  ) || E'\n\n🔎 buscados (Compro) · 📚 en venta (Vendo)';
$$;

-- Lo publica en el mismo tema de ntfy del reporte de uso (secreto "reporte_ntfy_tema" del Vault)
create or replace function public.enviar_reporte_libros_sedes()
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_tema text;
begin
  select decrypted_secret into v_tema
    from vault.decrypted_secrets
   where name = 'reporte_ntfy_tema';
  if v_tema is null then
    return 0;  -- falta el tema en el Vault (por ejemplo, en la base de desarrollo)
  end if;

  perform net.http_post(
    url     := 'https://ntfy.sh/',
    body    := jsonb_build_object(
                 'topic',   v_tema,
                 'title',   format('📚 Libros por sede · %s',
                              to_char(now() at time zone 'America/Argentina/Buenos_Aires', 'DD/MM')),
                 'message', public.reporte_libros_sedes_texto(),
                 'tags',    jsonb_build_array('books')),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return 1;  -- 1 = publicado, 0 = falta el tema
end $$;

revoke all on function public.reporte_libros_sedes_texto()  from public, anon, authenticated;
revoke all on function public.enviar_reporte_libros_sedes() from public, anon, authenticated;

-- 21:00 UTC = 18:00 en Argentina (UTC-3 todo el año). Si ya existía, se reemplaza.
select cron.schedule('reporte-libros-sedes', '0 21 * * *', 'select public.enviar_reporte_libros_sedes()');
