-- 015 · Uniformes, primer paso: catálogo de artículos que carga el admin (Administrar › Uniformes).
-- Cada artículo es de una escuela y tiene: categoría (ej. "Diario", "Educación física"), artículo (ej. "Chomba"),
-- talles disponibles (lista de textos: "4", "6", "S", "M"…) y un precio de referencia opcional.
-- Igual que los libros: los ven los miembros de la escuela y los editan solo los admins.
-- La compra-venta entre familias (publicar / buscar un talle) viene en un paso siguiente.

create table public.uniform_items (
  id               bigint generated always as identity primary key,
  school_id        uuid not null references public.schools(id) on delete cascade,
  category         text not null check (btrim(category) <> ''),
  name             text not null check (btrim(name) <> ''),
  sizes            text[] not null default '{}',
  reference_price  numeric(12,2) check (reference_price is null or reference_price >= 0),
  active           boolean not null default true,
  created_at       timestamptz not null default now()
);
-- El mismo artículo no puede estar dos veces en la misma categoría (sin importar mayúsculas).
create unique index uniform_items_unico on public.uniform_items (school_id, lower(category), lower(name));

alter table public.uniform_items enable row level security;

create policy "uniformes: ver" on public.uniform_items
  for select to authenticated using (is_member(school_id));
create policy "uniformes: admin edita" on public.uniform_items
  for all to authenticated using (is_admin(school_id)) with check (is_admin(school_id));

grant select, insert, update, delete on public.uniform_items to authenticated;
