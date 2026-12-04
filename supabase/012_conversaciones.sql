-- OtraMano · 012 · Conversaciones entre comprador y vendedor.
--
-- Una conversación se crea (o se le suman libros) cuando cualquiera de los dos toca "Iniciar contacto".
-- Cada lado marca SUS libros (comprador: "lo compré" · vendedor: "lo vendí") y cierra SU lado;
-- lo del otro solo se muestra como información.
--   comprador marca "lo compré" → el libro sale de su lista de Compro (wants)
--   vendedor  marca "lo vendí"  → su publicación de ese libro pasa a vendida (offers.status = 'sold')
-- Desmarcar (antes de cerrar) deshace eso. Al cerrar, los libros sin marcar quedan como "ignorados".
-- Se puede volver a correr.

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------
create table if not exists public.conversations (
  id                bigint generated always as identity primary key,
  school_id         uuid not null references public.schools(id) on delete cascade,
  buyer_id          uuid not null references public.profiles(id) on delete cascade,
  seller_id         uuid not null references public.profiles(id) on delete cascade,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  buyer_closed_at   timestamptz,          -- el comprador la dio por terminada
  seller_closed_at  timestamptz,          -- el vendedor la dio por terminada
  check (buyer_id <> seller_id)
);
create index if not exists conversations_buyer_idx  on public.conversations (buyer_id);
create index if not exists conversations_seller_idx on public.conversations (seller_id);

create table if not exists public.conversation_books (
  conversation_id  bigint not null references public.conversations(id) on delete cascade,
  book_id          bigint not null references public.books(id) on delete cascade,
  buyer_status     text   not null default 'pending' check (buyer_status  in ('pending', 'bought')),
  seller_status    text   not null default 'pending' check (seller_status in ('pending', 'sold')),
  seller_offer_id  bigint references public.offers(id) on delete set null,  -- publicación que marcó vendida
  added_at         timestamptz not null default now(),
  primary key (conversation_id, book_id)
);

alter table public.conversations      enable row level security;
alter table public.conversation_books enable row level security;

-- Solo las dos personas de la conversación la ven. Nadie escribe directo: todo pasa por las funciones.
drop policy if exists "conversaciones: ver las mías" on public.conversations;
create policy "conversaciones: ver las mías" on public.conversations
  for select to authenticated using (auth.uid() in (buyer_id, seller_id));

drop policy if exists "conversaciones: ver mis libros" on public.conversation_books;
create policy "conversaciones: ver mis libros" on public.conversation_books
  for select to authenticated using (exists (
    select 1 from public.conversations c
    where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)));

-- ---------------------------------------------------------------------
-- Interna: crea la conversación o le suma libros (si hay una abierta entre los dos)
-- ---------------------------------------------------------------------
create or replace function public._add_to_conversation(p_school uuid, p_buyer uuid, p_seller uuid, p_books bigint[])
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_id    bigint;
  v_added int;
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

  insert into conversation_books (conversation_id, book_id)
  select v_id, b from unnest(p_books) as b
  on conflict do nothing;
  get diagnostics v_added = row_count;

  -- Si hay libros nuevos, la conversación vuelve a estar abierta para los dos
  if v_added > 0 then
    update conversations set updated_at = now(), buyer_closed_at = null, seller_closed_at = null where id = v_id;
  end if;
  return v_id;
end $$;

revoke execute on function public._add_to_conversation(uuid, uuid, uuid, bigint[]) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Contactar (las de 007 y 010, ahora además crean/suman a la conversación)
-- ---------------------------------------------------------------------
create or replace function public.contact_seller(p_offers bigint[])
returns table (seller_name text, whatsapp text)
language plpgsql security definer set search_path = public as $$
declare
  v_sellers uuid[];
  v_count   int;
  v_school  uuid;
  v_books   bigint[];
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  if p_offers is null or cardinality(p_offers) = 0 then raise exception 'Elegí al menos un libro'; end if;

  select array_agg(distinct o.seller_id), count(*), min(book_school(o.book_id)::text)::uuid, array_agg(o.book_id)
    into v_sellers, v_count, v_school, v_books
  from offers o
  where o.id = any(p_offers)
    and o.status = 'available'
    and is_member(book_school(o.book_id));

  if v_count <> (select count(distinct x) from unnest(p_offers) as x) then
    raise exception 'Alguno de los libros ya no está disponible. Actualizá la página.';
  end if;
  if cardinality(v_sellers) <> 1 then raise exception 'Los libros tienen que ser del mismo vendedor'; end if;
  if v_sellers[1] = auth.uid() then raise exception 'Son tus propias publicaciones'; end if;

  insert into contacts (offer_id, buyer_id)
  select x, auth.uid() from unnest(p_offers) as x
  on conflict do nothing;

  perform _add_to_conversation(v_school, auth.uid(), v_sellers[1], v_books);

  return query
    select p.full_name, pc.whatsapp
    from profiles p
    left join profile_contact pc on pc.user_id = p.id
    where p.id = v_sellers[1];
end $$;

revoke execute on function public.contact_seller(bigint[]) from public, anon;
grant  execute on function public.contact_seller(bigint[]) to authenticated;

create or replace function public.contact_buyer(p_buyer uuid, p_offers bigint[])
returns table (buyer_name text, whatsapp text)
language plpgsql security definer set search_path = public as $$
declare
  v_ok     int;
  v_school uuid;
  v_books  bigint[];
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  if p_buyer = auth.uid() then raise exception 'No podés contactarte a vos'; end if;
  if p_offers is null or cardinality(p_offers) = 0 then raise exception 'Elegí al menos un libro'; end if;

  select count(*), min(book_school(o.book_id)::text)::uuid, array_agg(o.book_id)
    into v_ok, v_school, v_books
  from offers o
  join wants w on w.book_id = o.book_id and w.user_id = p_buyer
  where o.id = any(p_offers)
    and o.seller_id = auth.uid()
    and o.status = 'available'
    and is_member(book_school(o.book_id));

  if v_ok <> (select count(distinct x) from unnest(p_offers) as x) then
    raise exception 'Algún libro ya no está disponible o esa persona ya no lo busca. Actualizá la página.';
  end if;

  insert into contacts (offer_id, buyer_id)
  select x, p_buyer from unnest(p_offers) as x
  on conflict do nothing;

  perform _add_to_conversation(v_school, p_buyer, auth.uid(), v_books);

  return query
    select p.full_name, pc.whatsapp
    from profiles p
    left join profile_contact pc on pc.user_id = p.id
    where p.id = p_buyer;
end $$;

revoke execute on function public.contact_buyer(uuid, bigint[]) from public, anon;
grant  execute on function public.contact_buyer(uuid, bigint[]) to authenticated;

-- ---------------------------------------------------------------------
-- Marcar un libro (lo compré / lo vendí) — solo cambia MI lado
-- ---------------------------------------------------------------------
create or replace function public.mark_conversation_book(p_conv bigint, p_book bigint, p_done boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  c        conversations;
  r        conversation_books;
  v_offer  bigint;
begin
  select * into c from conversations where id = p_conv;
  if not found or auth.uid() is null or auth.uid() not in (c.buyer_id, c.seller_id) then
    raise exception 'No encontramos esa conversación';
  end if;
  select * into r from conversation_books where conversation_id = p_conv and book_id = p_book;
  if not found then raise exception 'Ese libro no está en la conversación'; end if;

  if auth.uid() = c.buyer_id then
    if c.buyer_closed_at is not null then raise exception 'Ya cerraste esta conversación'; end if;
    update conversation_books set buyer_status = case when p_done then 'bought' else 'pending' end
    where conversation_id = p_conv and book_id = p_book;
    if p_done then
      delete from wants where user_id = auth.uid() and book_id = p_book;          -- sale de Compro
    else
      insert into wants (user_id, book_id) values (auth.uid(), p_book) on conflict do nothing;  -- vuelve
    end if;
  else
    if c.seller_closed_at is not null then raise exception 'Ya cerraste esta conversación'; end if;
    if p_done and r.seller_status = 'pending' then
      select id into v_offer from offers
      where seller_id = auth.uid() and book_id = p_book and status <> 'sold'
      order by created_at desc limit 1;
      if v_offer is not null then update offers set status = 'sold' where id = v_offer; end if;   -- sale de Vendo
      update conversation_books set seller_status = 'sold', seller_offer_id = v_offer
      where conversation_id = p_conv and book_id = p_book;
    elsif not p_done and r.seller_status = 'sold' then
      -- vuelve a disponible la publicación que habíamos marcado (si no publicó otra mientras tanto)
      if r.seller_offer_id is not null and not exists (
           select 1 from offers where seller_id = auth.uid() and book_id = p_book and status <> 'sold') then
        update offers set status = 'available' where id = r.seller_offer_id and status = 'sold';
      end if;
      update conversation_books set seller_status = 'pending', seller_offer_id = null
      where conversation_id = p_conv and book_id = p_book;
    end if;
  end if;

  update conversations set updated_at = now() where id = p_conv;
end $$;

revoke execute on function public.mark_conversation_book(bigint, bigint, boolean) from public, anon;
grant  execute on function public.mark_conversation_book(bigint, bigint, boolean) to authenticated;

-- Marcar / desmarcar todos los libros de la conversación (mi lado)
create or replace function public.mark_conversation_all(p_conv bigint, p_done boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare
  b bigint;
begin
  for b in select book_id from conversation_books where conversation_id = p_conv loop
    perform mark_conversation_book(p_conv, b, p_done);
  end loop;
end $$;

revoke execute on function public.mark_conversation_all(bigint, boolean) from public, anon;
grant  execute on function public.mark_conversation_all(bigint, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- Cerrar mi lado (pasa a "Conversaciones finalizadas")
-- ---------------------------------------------------------------------
create or replace function public.close_conversation(p_conv bigint)
returns void
language plpgsql security definer set search_path = public as $$
declare
  c conversations;
begin
  select * into c from conversations where id = p_conv;
  if not found or auth.uid() is null or auth.uid() not in (c.buyer_id, c.seller_id) then
    raise exception 'No encontramos esa conversación';
  end if;
  if auth.uid() = c.buyer_id then
    update conversations set buyer_closed_at = coalesce(buyer_closed_at, now()), updated_at = now() where id = p_conv;
  else
    update conversations set seller_closed_at = coalesce(seller_closed_at, now()), updated_at = now() where id = p_conv;
  end if;
end $$;

revoke execute on function public.close_conversation(bigint) from public, anon;
grant  execute on function public.close_conversation(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- WhatsApp de la otra persona (para volver a escribirle desde la conversación)
-- ---------------------------------------------------------------------
create or replace function public.conversation_contact(p_conv bigint)
returns table (name text, whatsapp text)
language plpgsql security definer set search_path = public as $$
declare
  c       conversations;
  v_other uuid;
begin
  select * into c from conversations where id = p_conv;
  if not found or auth.uid() is null or auth.uid() not in (c.buyer_id, c.seller_id) then
    raise exception 'No encontramos esa conversación';
  end if;
  v_other := case when auth.uid() = c.buyer_id then c.seller_id else c.buyer_id end;
  return query
    select p.full_name, pc.whatsapp
    from profiles p left join profile_contact pc on pc.user_id = p.id
    where p.id = v_other;
end $$;

revoke execute on function public.conversation_contact(bigint) from public, anon;
grant  execute on function public.conversation_contact(bigint) to authenticated;
