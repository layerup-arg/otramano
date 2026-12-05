-- OtraMano · Datos de PRUEBA para el entorno de desarrollo (proyecto Supabase "otramano-dev").
-- ⚠️  NUNCA correr en producción. Lo corre solo el proceso automático en la base de desarrollo.
-- Todo es inventado: nombres, mails (@example.com) y WhatsApps (+54 9 11 0000-000X).
-- Se puede volver a correr sin duplicar.

-- 1. Tres familias inventadas (el trigger on_auth_user_created les crea el perfil)
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'ana.prueba@example.com',    '{"full_name": "Ana Prueba"}'),
  ('00000000-0000-4000-8000-00000000000b', 'beto.ejemplo@example.com',  '{"full_name": "Beto Ejemplo"}'),
  ('00000000-0000-4000-8000-00000000000c', 'carla.inventada@example.com','{"full_name": "Carla Inventada"}')
on conflict (id) do nothing;

insert into public.profile_contact (user_id, whatsapp) values
  ('00000000-0000-4000-8000-00000000000a', '+54 9 11 0000-0001'),
  ('00000000-0000-4000-8000-00000000000b', '+54 9 11 0000-0002'),
  ('00000000-0000-4000-8000-00000000000c', '+54 9 11 0000-0003')
on conflict (user_id) do nothing;

-- 2. Las tres son miembros de la escuela (Ana es admin, así nunca falta uno)
insert into public.school_members (school_id, user_id, role)
select s.id, u.id::uuid, u.role
from public.schools s
cross join (values
  ('00000000-0000-4000-8000-00000000000a', 'admin'),
  ('00000000-0000-4000-8000-00000000000b', 'member'),
  ('00000000-0000-4000-8000-00000000000c', 'member')
) as u(id, role)
where s.name = 'St John''s'
on conflict (school_id, user_id) do nothing;

-- 3. Algunas publicaciones (Vendo) y búsquedas (Compro) sobre los primeros libros del catálogo
with libros as (
  select b.id, row_number() over (order by g.sort_order, b.id) as n
  from public.books b
  join public.grades g on g.id = b.grade_id
  join public.schools s on s.id = g.school_id and s.name = 'St John''s'
  where b.active
)
insert into public.offers (book_id, seller_id)
select l.id, case when l.n % 2 = 0 then '00000000-0000-4000-8000-00000000000a'::uuid
                  else '00000000-0000-4000-8000-00000000000b'::uuid end
from libros l
where l.n <= 12
  and not exists (select 1 from public.offers o where o.book_id = l.id
                  and o.seller_id in ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b'));

with libros as (
  select b.id, row_number() over (order by g.sort_order, b.id) as n
  from public.books b
  join public.grades g on g.id = b.grade_id
  join public.schools s on s.id = g.school_id and s.name = 'St John''s'
  where b.active
)
insert into public.wants (user_id, book_id)
select '00000000-0000-4000-8000-00000000000c'::uuid, l.id
from libros l
where l.n between 5 and 15
on conflict do nothing;

-- 4. En desarrollo, quien se une a la escuela con su cuenta real (Lucho, Claude probando) entra como admin,
--    para poder probar todo. Las familias inventadas (@example.com) quedan como están.
create or replace function public.dev_auto_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from auth.users where id = new.user_id and email like '%@example.com') then
    new.role := 'admin';
  end if;
  return new;
end $$;
revoke execute on function public.dev_auto_admin() from public, anon, authenticated;

drop trigger if exists school_members_dev_auto_admin on public.school_members;
create trigger school_members_dev_auto_admin
  before insert on public.school_members
  for each row execute function public.dev_auto_admin();
