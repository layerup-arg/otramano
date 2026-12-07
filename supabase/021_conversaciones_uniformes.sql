-- 021 · Conversaciones también con uniformes.
-- Misma mecánica que los libros (012): una conversación por comprador y vendedor, y "Iniciar contacto"
-- (contact_uniform_seller / contact_uniform_buyer, de 020) crea la conversación o le suma prendas.
-- Si ya hay una conversación abierta entre los dos (por libros o por uniformes), se suma a ESA:
-- una conversación puede tener libros y prendas.
-- Cada lado marca SUS prendas y cierra SU lado:
--   comprador marca "lo compré" → la prenda (artículo + talle) sale de Compro uniformes (uniform_wants)
--   vendedor  marca "lo vendí"  → su publicación de esa prenda pasa a vendida (uniform_offers.status = 'sold')
-- Desmarcar (antes de cerrar) deshace eso.

create table public.conversation_uniforms (
  conversation_id  bigint not null references public.conversations(id) on delete cascade,
  item_id          bigint not null references public.uniform_items(id) on delete cascade,
  size             text   not null,
  buyer_status     text   not null default 'pending' check (buyer_status  in ('pending', 'bought')),
  seller_status    text   not null default 'pending' check (seller_status in ('pending', 'sold')),
  offer_id         bigint references public.uniform_offers(id) on delete set null,  -- publicación por la que se contactaron
  seller_offer_id  bigint references public.uniform_offers(id) on delete set null,  -- publicación que se marcó vendida
  added_at         timestamptz not null default now(),
  primary key (conversation_id, item_id, size)
);

alter table public.conversation_uniforms enable row level security;

-- Solo las dos personas de la conversación la ven. Nadie escribe directo: todo pasa por las funciones.
create policy "conversaciones: ver mis prendas" on public.conversation_uniforms
  for select to authenticated using (exists (
    select 1 from public.conversations c
    where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)));

-- ---------------------------------------------------------------------
-- Internas: buscar/crear la conversación abierta, y reabrirla cuando se suman cosas
-- ---------------------------------------------------------------------
create or replace function public._open_conversation(p_school uuid, p_buyer uuid, p_seller uuid)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  select id into v_id
  from conversations
  where school_id = p_school and buyer_id = p_buyer and seller_id = p_seller
    and (buyer_closed_at is null or seller_closed_at is null)
  order by updated_at desc
  limit 1;
  if v_id is null then
    insert into conversations (school_id, buyer_id, seller_id) values (p_school, p_buyer, p_seller)
    returning id into v_id;
  end if;
  return v_id;
end $$;

create or replace function public._reopen_conversation(p_conv bigint)
returns void
language sql security definer set search_path = public as $$
  update conversations set updated_at = now(), buyer_closed_at = null, seller_closed_at = null where id = p_conv;
$$;

-- Libros: misma función de 012, ahora usando las internas de arriba
create or replace function public._add_to_conversation(p_school uuid, p_buyer uuid, p_seller uuid, p_books bigint[])
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_id    bigint := _open_conversation(p_school, p_buyer, p_seller);
  v_added int;
begin
  insert into conversation_books (conversation_id, book_id)
  select v_id, b from unnest(p_books) as b
  on conflict do nothing;
  get diagnostics v_added = row_count;
  if v_added > 0 then perform _reopen_conversation(v_id); end if;   -- hay libros nuevos: abierta para los dos
  return v_id;
end $$;

-- Uniformes: suma las prendas (artículo + talle) de estas publicaciones
create or replace function public._add_uniforms_to_conversation(p_school uuid, p_buyer uuid, p_seller uuid, p_offers bigint[])
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_id    bigint := _open_conversation(p_school, p_buyer, p_seller);
  v_added int;
begin
  insert into conversation_uniforms (conversation_id, item_id, size, offer_id)
  select distinct on (o.item_id, o.size) v_id, o.item_id, o.size, o.id
  from uniform_offers o where o.id = any(p_offers)
  order by o.item_id, o.size, o.id
  on conflict do nothing;
  get diagnostics v_added = row_count;
  if v_added > 0 then perform _reopen_conversation(v_id); end if;
  return v_id;
end $$;

revoke execute on function public._open_conversation(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public._reopen_conversation(bigint) from public, anon, authenticated;
revoke execute on function public._add_to_conversation(uuid, uuid, uuid, bigint[]) from public, anon, authenticated;
revoke execute on function public._add_uniforms_to_conversation(uuid, uuid, uuid, bigint[]) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Contactar (las de 020, ahora además crean/suman a la conversación)
-- ---------------------------------------------------------------------
create or replace function public.contact_uniform_seller(p_offers bigint[])
returns table (seller_name text, whatsapp text)
language plpgsql security definer set search_path = public as $$
declare
  v_sellers uuid[];
  v_count   int;
  v_school  uuid;
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  if p_offers is null or cardinality(p_offers) = 0 then raise exception 'Elegí al menos una prenda'; end if;

  select array_agg(distinct o.seller_id), count(*), min(uniform_item_school(o.item_id)::text)::uuid
    into v_sellers, v_count, v_school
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

  perform _add_uniforms_to_conversation(v_school, auth.uid(), v_sellers[1], p_offers);

  return query
    select p.full_name, pc.whatsapp
    from profiles p
    left join profile_contact pc on pc.user_id = p.id
    where p.id = v_sellers[1];
end $$;

create or replace function public.contact_uniform_buyer(p_buyer uuid, p_offers bigint[])
returns table (buyer_name text, whatsapp text)
language plpgsql security definer set search_path = public as $$
declare
  v_ok     int;
  v_school uuid;
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  if p_buyer = auth.uid() then raise exception 'No podés contactarte a vos'; end if;
  if p_offers is null or cardinality(p_offers) = 0 then raise exception 'Elegí al menos una prenda'; end if;

  select count(*), min(uniform_item_school(o.item_id)::text)::uuid into v_ok, v_school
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

  perform _add_uniforms_to_conversation(v_school, p_buyer, auth.uid(), p_offers);

  return query
    select p.full_name, pc.whatsapp
    from profiles p
    left join profile_contact pc on pc.user_id = p.id
    where p.id = p_buyer;
end $$;

-- ---------------------------------------------------------------------
-- Marcar una prenda (lo compré / lo vendí) — solo cambia MI lado
-- ---------------------------------------------------------------------
create or replace function public.mark_conversation_uniform(p_conv bigint, p_item bigint, p_size text, p_done boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  c        conversations;
  r        conversation_uniforms;
  v_offer  bigint;
begin
  select * into c from conversations where id = p_conv;
  if not found or auth.uid() is null or auth.uid() not in (c.buyer_id, c.seller_id) then
    raise exception 'No encontramos esa conversación';
  end if;
  select * into r from conversation_uniforms where conversation_id = p_conv and item_id = p_item and size = p_size;
  if not found then raise exception 'Esa prenda no está en la conversación'; end if;

  if auth.uid() = c.buyer_id then
    if c.buyer_closed_at is not null then raise exception 'Ya cerraste esta conversación'; end if;
    update conversation_uniforms set buyer_status = case when p_done then 'bought' else 'pending' end
    where conversation_id = p_conv and item_id = p_item and size = p_size;
    if p_done then
      delete from uniform_wants where user_id = auth.uid() and item_id = p_item and size = p_size;   -- sale de Compro
    else
      insert into uniform_wants (user_id, item_id, size) values (auth.uid(), p_item, p_size) on conflict do nothing;
    end if;
  else
    if c.seller_closed_at is not null then raise exception 'Ya cerraste esta conversación'; end if;
    if p_done and r.seller_status = 'pending' then
      -- la publicación por la que se contactaron; si ya no está, otra mía de la misma prenda y talle
      select id into v_offer from uniform_offers
      where seller_id = auth.uid() and item_id = p_item and size = p_size and status <> 'sold'
      order by (id = r.offer_id) desc, created_at desc limit 1;
      if v_offer is not null then update uniform_offers set status = 'sold' where id = v_offer; end if;   -- sale de Vendo
      update conversation_uniforms set seller_status = 'sold', seller_offer_id = v_offer
      where conversation_id = p_conv and item_id = p_item and size = p_size;
    elsif not p_done and r.seller_status = 'sold' then
      -- la publicación que marcamos vuelve a disponible
      if r.seller_offer_id is not null then
        update uniform_offers set status = 'available' where id = r.seller_offer_id and status = 'sold';
      end if;
      update conversation_uniforms set seller_status = 'pending', seller_offer_id = null
      where conversation_id = p_conv and item_id = p_item and size = p_size;
    end if;
  end if;

  update conversations set updated_at = now() where id = p_conv;
end $$;

revoke execute on function public.mark_conversation_uniform(bigint, bigint, text, boolean) from public, anon;
grant  execute on function public.mark_conversation_uniform(bigint, bigint, text, boolean) to authenticated;

-- "Compré todo" / "Vendí todo": ahora también las prendas
create or replace function public.mark_conversation_all(p_conv bigint, p_done boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  b bigint;
  u record;
begin
  for b in select book_id from conversation_books where conversation_id = p_conv loop
    perform mark_conversation_book(p_conv, b, p_done);
  end loop;
  for u in select item_id, size from conversation_uniforms where conversation_id = p_conv loop
    perform mark_conversation_uniform(p_conv, u.item_id, u.size, p_done);
  end loop;
end $$;
