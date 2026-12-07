-- 017 · Correcciones de tipeo en los uniformes de St John's (cargados en 016), pedidas por Lucho el 7/12/2026:
--   - House "Darwing" → "Darwin" (remera común y entallada)
--   - Categorías "Pantalon" → "Pantalón" y "Pantalon Gimnasia" → "Pantalón Gimnasia"
-- Se puede volver a correr: si ya está corregido, no cambia nada.

update public.uniform_items
set name = replace(name, 'Darwing', 'Darwin')
where name like '%Darwing%'
  and school_id in (select id from public.schools where name = 'St John''s');

update public.uniform_items
set category = case category when 'Pantalon' then 'Pantalón' else 'Pantalón Gimnasia' end
where category in ('Pantalon', 'Pantalon Gimnasia')
  and school_id in (select id from public.schools where name = 'St John''s');
