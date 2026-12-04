-- PasaLibro · 009 · Sedes de cada escuela y sede preferida de cada miembro.
-- Se puede volver a correr.

-- Sedes (ej. St John's: Pilar, Martínez, Puertos)
create table if not exists public.campuses (
  id          bigint generated always as identity primary key,
  school_id   uuid not null references public.schools(id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now(),
  unique (school_id, name)
);

alter table public.campuses enable row level security;

drop policy if exists "sedes: ver" on public.campuses;
create policy "sedes: ver" on public.campuses
  for select to authenticated using (is_member(school_id));

drop policy if exists "sedes: admin edita" on public.campuses;
create policy "sedes: admin edita" on public.campuses
  for all to authenticated using (is_admin(school_id)) with check (is_admin(school_id));

-- Sede preferida de cada miembro (por escuela)
alter table public.school_members
  add column if not exists campus_id bigint references public.campuses(id) on delete set null;

-- Cada miembro elige SU sede (las políticas de school_members solo dejan a los admins hacer update)
create or replace function public.set_my_campus(p_school uuid, p_campus bigint)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  if not exists (select 1 from campuses where id = p_campus and school_id = p_school) then
    raise exception 'Esa sede no es de tu escuela';
  end if;
  update school_members set campus_id = p_campus
  where school_id = p_school and user_id = auth.uid();
  if not found then raise exception 'No sos miembro de esa escuela'; end if;
end $$;

revoke execute on function public.set_my_campus(uuid, bigint) from public, anon;
grant  execute on function public.set_my_campus(uuid, bigint) to authenticated;

-- St John's: una sola escuela con tres sedes
update public.schools set name = 'St John''s' where name = 'St John''s Pilar';

insert into public.campuses (school_id, name, sort_order)
select s.id, v.name, v.ord
from public.schools s
cross join (values ('Pilar', 1), ('Martínez', 2), ('Puertos', 3)) as v(name, ord)
where s.name = 'St John''s'
on conflict (school_id, name) do nothing;
