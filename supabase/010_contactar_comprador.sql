-- PasaLibro · 010 · "Quién necesita mis libros": el vendedor inicia contacto con alguien que busca sus libros.
-- Valida que las publicaciones sean mías y estén disponibles, y que esa persona busque esos libros.
-- Registra un contacto por libro y devuelve el nombre y el WhatsApp de quien busca.
-- Se puede volver a correr.

create or replace function public.contact_buyer(p_buyer uuid, p_offers bigint[])
returns table (buyer_name text, whatsapp text)
language plpgsql security definer set search_path = public as $$
declare
  v_ok int;
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  if p_buyer = auth.uid() then raise exception 'No podés contactarte a vos'; end if;
  if p_offers is null or cardinality(p_offers) = 0 then raise exception 'Elegí al menos un libro'; end if;

  select count(*) into v_ok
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

  return query
    select p.full_name, pc.whatsapp
    from profiles p
    left join profile_contact pc on pc.user_id = p.id
    where p.id = p_buyer;
end $$;

revoke execute on function public.contact_buyer(uuid, bigint[]) from public, anon;
grant  execute on function public.contact_buyer(uuid, bigint[]) to authenticated;
