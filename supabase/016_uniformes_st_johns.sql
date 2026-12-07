-- 016 · Catálogo de uniformes de St John's (lista que pasó Lucho el 7/12/2026, 48 artículos).
-- Datos, no estructura: carga los artículos en uniform_items (ver 015). Talles en el orden de la lista.
-- Se puede volver a correr sin duplicar: si el artículo ya está en esa categoría, no se toca.
-- Si en una base no existe la escuela "St John's", no inserta nada.

insert into public.uniform_items (school_id, category, name, sizes, reference_price)
select s.id, u.category, u.name, u.sizes, u.reference_price
from public.schools s
cross join (values
  ('Abrigo', 'Campera Deporte Entallada Saint Johns', array['32', '34', '36', '38', '40', '42'], 30000),
  ('Abrigo', 'Campera Polar Saint Johns', array['2', '4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 22000),
  ('Bermuda', 'Bermuda Gabardina Beige', array['10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'], 22000),
  ('Bermuda', 'Bermuda Sarga Gris', array['4', '6', '8', '10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54'], 22000),
  ('Buzo', 'Buzo con Cierre Secundaria Saint Johns', array['12', '14', '16', 'S', 'M', 'L', 'XL', '2XL'], 30000),
  ('Buzo', 'Buzo Primaria St Johns', array['6', '8', '10', '12', '14', '16'], 20000),
  ('Camisa', 'Camisa Blanca Manga Larga', array['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Camisa', 'Camisa Blanca Manga Corta Saint Johns', array['6', '8', '10', '12', '14', '16', '38', '40'], 20000),
  ('Chomba', 'Chomba Blanca Entallada Saint Johns', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Chomba', 'Chomba Blanca Recta Saint Johns', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Chomba', 'Chomba Celeste Saint Johns', array['5', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Chomba', 'Chomba Oro Deporte Saint Johns', array['5', '6', '8', '10', '12', '14', '16'], 15000),
  ('Chomba', 'Chomba Oro Entallada Deporte Saint Johns', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Deporte', 'Camiseta Atletismo Saint Johns', array['12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Deporte', 'Camiseta Entallada Atletismo Saint Johns', array['32', '34', '36', '38', '40', '42'], 20000),
  ('Deporte', 'Camiseta Hockey Saint Johns', array['28', '30', '32', '34', '36', '38', '40', '42'], 20000),
  ('Deporte', 'Camiseta Polideportivo Entallada Saint Johns', array['28', '30', '32', '34', '36', '38', '40', '42'], 20000),
  ('Deporte', 'Camiseta Polideportivo Saint Johns', array['8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Deporte', 'Camiseta Rugby Saint Johns', array['8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Deporte', 'Pollera con Calza Saint Johns', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Deporte', 'Remera Entallada House Saint Johns - Canning', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Deporte', 'Remera Entallada House Saint Johns - Darwing', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Deporte', 'Remera Entallada House Saint Johns - Fitzroy', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Deporte', 'Remera Entallada House Saint Johns - Hudson', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Deporte', 'Remera House Saint Johns - Canning', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Deporte', 'Remera House Saint Johns - Darwing', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Deporte', 'Remera House Saint Johns - Fitzroy', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Deporte', 'Remera House Saint Johns - Hudson', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Deporte', 'Bolso Deporte', array['Unico'], 16000),
  ('Deporte', 'Traje de Baño Mujer Saint Johns', array['8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 10000),
  ('Deporte', 'Traje de Baño Varón Saint Johns', array['10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 10000),
  ('Kinder', 'Bolso Arte Kinder', array['Unico'], 16000),
  ('Pantalon', 'Pantalón Gabardina Beige', array['6', '8', '10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56', '58', '60', '62'], 25000),
  ('Pantalon', 'Pantalón Gris Invierno', array['4', '6', '8', '10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'], 25000),
  ('Pantalon', 'Pantalón Gris Verano', array['12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'], 25000),
  ('Pantalon Gimnasia', 'Jogging Bordó Saint John''s', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Pantalon Gimnasia', 'Pantalón de Deporte Secundaria Saint Johns', array['12', '14', '16', 'S', 'M', 'L', 'XL', '2XL'], 20000),
  ('Pollera', 'Pollera Saint Johns', array['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 30000),
  ('Short', 'Short Gabardina Saint Johns', array['2', '4', '6', '8', '10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'], 10000),
  ('Short', 'Short Microfibra Saint Johns', array['2', '4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 10000),
  ('Sweater', 'Sweater Saint Johns', array['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 25000),
  ('Kinder', 'Buzo Kinder Invierno Saint Johns', array['0', '2', '4', '6', '8'], 20000),
  ('Kinder', 'Campera Verano Kinder Saint Johns', array['0', '2', '4', '6', '8'], 20000),
  ('Kinder', 'Chomba Celeste Entallada Kinder Saint Johns', array['23', '24', '25', '26'], 15000),
  ('Kinder', 'Chomba Celeste Kinder Saint Johns', array['1', '2', '3', '4', '5', '6'], 15000),
  ('Kinder', 'Chomba Celeste Manga Larga Saint Johns', array['1', '2', '3', '4', '5', '6'], 16000),
  ('Kinder', 'Jogging Kinder St Johns Invierno', array['0', '2', '4', '6', '8'], 15000),
  ('Kinder', 'Pantalón Kinder Verano Saint Johns', array['0', '2', '4', '6', '8'], 15000)
) as u(category, name, sizes, reference_price)
where s.name = 'St John''s'
on conflict (school_id, lower(category), lower(name)) do nothing;
