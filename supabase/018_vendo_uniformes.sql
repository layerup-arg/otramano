-- 018 · Vendo uniformes: publicaciones de las familias (uniform_offers).
-- Cada publicación es UNA prenda: artículo del catálogo (015) + un talle de los que cargó el admin
-- + estado de la prenda (nuevo / muy bien / bien) + nota libre opcional (hasta 255 caracteres).
-- Igual que con los libros: los miembros de la escuela ven las publicaciones; cada familia crea,
-- cambia y borra solo las suyas. La disponibilidad (disponible / reservado / vendido) es como en offers.

create table public.uniform_offers (
  id          bigint generated always as identity primary key,
  item_id     bigint not null references public.uniform_items(id) on delete cascade,
  seller_id   uuid   not null default auth.uid() references public.profiles(id) on delete cascade,
  size        text   not null check (btrim(size) <> ''),
  condition   text   not null check (condition in ('new', 'very_good', 'good')),
  note        text   check (note is null or char_length(note) <= 255),
  status      text   not null default 'available' check (status in ('available', 'reserved', 'sold')),
  created_at  timestamptz not null default now()
);
create index on public.uniform_offers (item_id);
create index on public.uniform_offers (seller_id);

-- Escuela de un artículo (para las políticas, sin chocar con RLS).
create or replace function public.uniform_item_school(p_item bigint)
returns uuid language sql stable security definer set search_path = public as $$
  select school_id from uniform_items where id = p_item;
$$;

-- El talle tiene que ser uno de los del artículo, y no se puede publicar un artículo oculto.
create or replace function public.uniform_offers_validar()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_item uniform_items;
begin
  select * into v_item from uniform_items where id = new.item_id;
  if v_item.id is null then
    raise exception 'El artículo no existe.';
  end if;
  if tg_op = 'INSERT' and not v_item.active then
    raise exception 'Ese artículo ya no está disponible para publicar.';
  end if;
  if tg_op = 'INSERT' or new.size is distinct from old.size or new.item_id is distinct from old.item_id then
    if not (new.size = any (v_item.sizes)) then
      raise exception 'Ese talle no está entre los del artículo.';
    end if;
  end if;
  return new;
end $$;

create trigger uniform_offers_validar
  before insert or update on public.uniform_offers
  for each row execute function public.uniform_offers_validar();

alter table public.uniform_offers enable row level security;

create policy "vendo uniformes: ver" on public.uniform_offers
  for select to authenticated using (is_member(uniform_item_school(item_id)));
create policy "vendo uniformes: crear" on public.uniform_offers
  for insert to authenticated with check (seller_id = auth.uid() and is_member(uniform_item_school(item_id)));
create policy "vendo uniformes: editar las mías" on public.uniform_offers
  for update to authenticated using (seller_id = auth.uid()) with check (seller_id = auth.uid());
create policy "vendo uniformes: borrar las mías" on public.uniform_offers
  for delete to authenticated using (seller_id = auth.uid());

grant select, insert, update, delete on public.uniform_offers to authenticated;
