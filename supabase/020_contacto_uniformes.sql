-- 020 · Coincidencias de uniformes: "Quién tiene tus uniformes" y "Quién necesita tus uniformes".
-- Coinciden una publicación (uniform_offers) y una búsqueda (uniform_wants) del MISMO artículo y talle.
-- Igual que con los libros (012), el WhatsApp es privado: solo se entrega con estas funciones, que dejan
-- registrado el contacto en uniform_contacts. Por ahora los uniformes no crean conversaciones.

create table public.uniform_contacts (
  id          bigint generated always as identity primary key,
  offer_id    bigint not null references public.uniform_offers(id) on delete cascade,
  buyer_id    uuid   not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (offer_id, buyer_id)
);
create index on public.uniform_contacts (buyer_id);

alter table public.uniform_contacts enable row level security;

-- Los ven el comprador y el dueño de la publicación. Nadie escribe directo: todo pasa por las funciones.
create policy "contactos de uniformes: ver los míos" on public.uniform_contacts
  for select to authenticated using (
    buyer_id = auth.uid()
    or exists (select 1 from public.uniform_offers o where o.id = offer_id and o.seller_id = auth.uid()));

-- Comprador → vendedor: publicaciones disponibles de UNA misma persona.
create or replace function public.contact_uniform_seller(p_offers bigint[])
returns table (seller_name text, whatsapp text)
language plpgsql security definer set search_path = public as $$
declare
  v_sellers uuid[];
  v_count   int;
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  if p_offers is null or cardinality(p_offers) = 0 then raise exception 'Elegí al menos una prenda'; end if;

  select array_agg(distinct o.seller_id), count(*)
    into v_sellers, v_count
  from uniform_offers o
  where o.id = any(p_offers)
    and o.status = 'available'
    and is_member(uniform_item_school(o.item_id));

  if v_count <> (select count(distinct x) from unnest(p_offers) as x) then
    raise exception 'Alguna de las prendas ya no está disponible. Actualizá la página.';
  end if;
  if cardinality(v_sellers) <> 1 then raise exception 'Las prendas tienen que ser de la misma persona'; end if;
  if v_sellers[1] = auth.uid() then raise exception 'Son tus propias publicaciones'; end if;

  insert into uniform_contacts (offer_id, buyer_id)
  select x, auth.uid() from unnest(p_offers) as x
  on conflict do nothing;

  return query
    select p.full_name, pc.whatsapp
    from profiles p
    left join profile_contact pc on pc.user_id = p.id
    where p.id = v_sellers[1];
end $$;

revoke execute on function public.contact_uniform_seller(bigint[]) from public, anon;
grant  execute on function public.contact_uniform_seller(bigint[]) to authenticated;

-- Vendedor → comprador: mis publicaciones disponibles que esa persona busca (mismo artículo y talle).
create or replace function public.contact_uniform_buyer(p_buyer uuid, p_offers bigint[])
returns table (buyer_name text, whatsapp text)
language plpgsql security definer set search_path = public as $$
declare
  v_ok int;
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  if p_buyer = auth.uid() then raise exception 'No podés contactarte a vos'; end if;
  if p_offers is null or cardinality(p_offers) = 0 then raise exception 'Elegí al menos una prenda'; end if;

  select count(*) into v_ok
  from uniform_offers o
  where o.id = any(p_offers)
    and o.seller_id = auth.uid()
    and o.status = 'available'
    and is_member(uniform_item_school(o.item_id))
    and exists (select 1 from uniform_wants w
                where w.user_id = p_buyer and w.item_id = o.item_id and w.size = o.size);

  if v_ok <> (select count(distinct x) from unnest(p_offers) as x) then
    raise exception 'Alguna prenda ya no está disponible o esa persona ya no la busca. Actualizá la página.';
  end if;

  insert into uniform_contacts (offer_id, buyer_id)
  select x, p_buyer from unnest(p_offers) as x
  on conflict do nothing;

  return query
    select p.full_name, pc.whatsapp
    from profiles p
    left join profile_contact pc on pc.user_id = p.id
    where p.id = p_buyer;
end $$;

revoke execute on function public.contact_uniform_buyer(uuid, bigint[]) from public, anon;
grant  execute on function public.contact_uniform_buyer(uuid, bigint[]) to authenticated;
