-- 019 · Compro uniformes: prendas que busca cada familia (uniform_wants).
-- Igual que Vendo uniformes (018) pero sin estado ni comentario: artículo del catálogo + un talle.
-- Los miembros de la escuela las ven (para armar coincidencias); cada familia crea y borra solo las suyas.

create table public.uniform_wants (
  id          bigint generated always as identity primary key,
  item_id     bigint not null references public.uniform_items(id) on delete cascade,
  user_id     uuid   not null default auth.uid() references public.profiles(id) on delete cascade,
  size        text   not null check (btrim(size) <> ''),
  created_at  timestamptz not null default now(),
  unique (user_id, item_id, size)
);
create index on public.uniform_wants (item_id);

-- Mismas reglas que al publicar: talle del artículo y artículo visible (función de 018).
create trigger uniform_wants_validar
  before insert or update on public.uniform_wants
  for each row execute function public.uniform_offers_validar();

alter table public.uniform_wants enable row level security;

create policy "compro uniformes: ver" on public.uniform_wants
  for select to authenticated using (is_member(uniform_item_school(item_id)));
create policy "compro uniformes: crear" on public.uniform_wants
  for insert to authenticated with check (user_id = auth.uid() and is_member(uniform_item_school(item_id)));
create policy "compro uniformes: borrar los míos" on public.uniform_wants
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.uniform_wants to authenticated;
