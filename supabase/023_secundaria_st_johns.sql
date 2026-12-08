-- 023 · Años de secundaria (1° a 6° año) para los libros de St John's (pedido de Lucho, 8/12/2026).
-- Datos, no estructura: suma 6 "grados" más, después de 6° grado (sort_order 7 a 12).
-- En la grilla de la app se ven como 1P..6P (primaria) y 1S..6S (secundaria) (ver js/utils/grades.js).
-- Los libros de cada año los carga un admin desde Administrar.
-- Se puede volver a correr sin duplicar. Si en una base no existe la escuela "St John's", no inserta nada.

insert into public.grades (school_id, name, sort_order)
select s.id, g.name, g.ord
from public.schools s
cross join (values
  ('1° año', 7), ('2° año', 8), ('3° año', 9),
  ('4° año', 10), ('5° año', 11), ('6° año', 12)
) as g(name, ord)
where s.name = 'St John''s'
on conflict (school_id, name) do nothing;
