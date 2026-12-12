-- 024 · Lista nueva de uniformes de St John's (la pasó Lucho el 11/12/2026, 52 artículos, 5 categorías:
-- Campera, Deporte, Formal, Houses y Kinder). REEMPLAZA el catálogo de 016/017.
-- Pedido explícito de Lucho: borrar el catálogo anterior y TODO lo que dependía de él:
--   - publicaciones de Vendo uniformes (uniform_offers) y de Compro uniformes (uniform_wants)
--   - contactos de uniformes (uniform_contacts) y prendas dentro de conversaciones (conversation_uniforms)
--   - las conversaciones que tenían SOLO uniformes (las mixtas conservan sus libros, que no se tocan)
-- Las publicaciones y prendas se van solas al borrar los artículos (on delete cascade, ver 018–021).
-- Igual que en 017, "Darwing" se carga como "Darwin". Solo afecta a la escuela "St John's".
-- Muestra cuántos registros borró y cargó (solo cantidades: los logs del repo son públicos).

do $$
declare
  v_school uuid;
  n_items int; n_offers int; n_wants int; n_contacts int; n_conv_items int; n_convs int; n_nuevos int;
begin
  select id into v_school from schools where name = 'St John''s';
  if v_school is null then
    return;   -- base sin St John's: nada que hacer
  end if;

  select count(*) into n_offers   from uniform_offers o   join uniform_items i on i.id = o.item_id where i.school_id = v_school;
  select count(*) into n_wants    from uniform_wants w    join uniform_items i on i.id = w.item_id where i.school_id = v_school;
  select count(*) into n_contacts from uniform_contacts c join uniform_offers o on o.id = c.offer_id
                                    join uniform_items i on i.id = o.item_id where i.school_id = v_school;
  select count(*) into n_conv_items from conversation_uniforms cu join uniform_items i on i.id = cu.item_id where i.school_id = v_school;

  -- 1) Conversaciones que quedarían vacías: tienen prendas de esta escuela y ningún libro
  delete from conversations c
  where c.school_id = v_school
    and exists     (select 1 from conversation_uniforms cu where cu.conversation_id = c.id)
    and not exists (select 1 from conversation_books    cb where cb.conversation_id = c.id);
  get diagnostics n_convs = row_count;

  -- 2) Catálogo anterior (arrastra publicaciones, búsquedas, contactos y prendas de conversaciones)
  delete from uniform_items where school_id = v_school;
  get diagnostics n_items = row_count;

  -- 3) Catálogo nuevo
  insert into uniform_items (school_id, category, name, sizes, reference_price)
  select v_school, u.category, u.name, u.sizes, u.reference_price
  from (values
  ('Campera', 'Campera Deporte Entallada St Johns', array['30', '32', '34', '36', '38', '40'], 30000),
  ('Campera', 'Campera Invierno Bordo', array['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 30000),
  ('Campera', 'Campera Invierno Bordo con interior de polar', array['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 30000),
  ('Campera', 'Campera Polar St Johns', array['2', '4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 22000),
  ('Campera', 'Campera Verano Azul St Johns', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 25000),
  ('Campera', 'Campera Verano Bordo y Oro St Johns', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 25000),
  ('Deporte', 'Bolso Deporte', array['Unico'], 16000),
  ('Deporte', 'Buzo con Cierre Secundaria St Johns', array['12', '14', '16', 'S', 'M', 'L', 'XL', '2XL'], 30000),
  ('Deporte', 'Buzo Bordó Primaria St Johns', array['6', '8', '10', '12', '14', '16'], 20000),
  ('Deporte', 'Camiseta Atletismo St Johns', array['12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Deporte', 'Camiseta Entallada Atletismo St Johns', array['32', '34', '36', '38', '40', '42'], 20000),
  ('Deporte', 'Camiseta Hockey St Johns', array['28', '30', '32', '34', '36', '38', '40', '42'], 20000),
  ('Deporte', 'Camiseta Polideportivo Entallada St Johns', array['28', '30', '32', '34', '36', '38', '40', '42'], 20000),
  ('Deporte', 'Camiseta Polideportivo St Johns', array['8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Deporte', 'Camiseta Rugby St Johns', array['8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Deporte', 'Chomba Oro Deporte St Johns', array['5', '6', '8', '10', '12', '14', '16'], 15000),
  ('Deporte', 'Chomba Oro Entallada Deporte St Johns', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Deporte', 'Jogging Bordó St John''s', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Deporte', 'Pantalón de Deporte Secundaria St Johns', array['12', '14', '16', 'S', 'M', 'L', 'XL', '2XL'], 20000),
  ('Deporte', 'Pollera con Calza St Johns', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Deporte', 'Short Gabardina St Johns', array['2', '4', '6', '8', '10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'], 10000),
  ('Deporte', 'Short Microfibra St Johns', array['2', '4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 10000),
  ('Deporte', 'Traje de Baño Mujer St Johns', array['8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 10000),
  ('Deporte', 'Traje de Baño Varón St Johns', array['10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 10000),
  ('Formal', 'Bermuda Gabardina Beige', array['10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'], 22000),
  ('Formal', 'Bermuda Sarga Gris', array['4', '6', '8', '10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54'], 22000),
  ('Formal', 'Camisa Blanca Manga Corta St Johns', array['6', '8', '10', '12', '14', '16', '38', '40'], 20000),
  ('Formal', 'Camisa Blanca Manga Larga', array['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 20000),
  ('Formal', 'Chomba Blanca Entallada St Johns', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Formal', 'Chomba Blanca Recta St Johns', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Formal', 'Chomba Celeste St Johns', array['5', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Formal', 'Pantalón Gabardina Beige', array['6', '8', '10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56', '58', '60', '62'], 25000),
  ('Formal', 'Pantalón Gris Invierno', array['4', '6', '8', '10', '12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'], 25000),
  ('Formal', 'Pantalón Gris Verano', array['12', '14', '16', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'], 25000),
  ('Formal', 'Pollera St Johns', array['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 30000),
  ('Formal', 'Sweater St Johns', array['4', '6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 25000),
  ('Houses', 'Remera Entallada House St Johns - Canning', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Houses', 'Remera Entallada House St Johns - Darwin', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Houses', 'Remera Entallada House St Johns - Fitzroy', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Houses', 'Remera Entallada House St Johns - Hudson', array['26', '28', '30', '32', '34', '36', '38', '40', '42'], 15000),
  ('Houses', 'Remera House St Johns - Canning', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Houses', 'Remera House St Johns - Darwin', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Houses', 'Remera House St Johns - Fitzroy', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Houses', 'Remera House St Johns - Hudson', array['6', '8', '10', '12', '14', '16', 'S', 'M', 'L', 'XL'], 15000),
  ('Kinder', 'Bolso Arte Kinder', array['Unico'], 16000),
  ('Kinder', 'Buzo Kinder Invierno St Johns', array['0', '2', '4', '6', '8'], 20000),
  ('Kinder', 'Campera Verano Kinder St Johns', array['0', '2', '4', '6', '8'], 20000),
  ('Kinder', 'Chomba Celeste Entallada Kinder St Johns', array['23', '24', '25', '26'], 15000),
  ('Kinder', 'Chomba Celeste Kinder St Johns', array['1', '2', '3', '4', '5', '6'], 15000),
  ('Kinder', 'Chomba Celeste Manga Larga St Johns', array['1', '2', '3', '4', '5', '6'], 16000),
  ('Kinder', 'Jogging Kinder St Johns Invierno', array['0', '2', '4', '6', '8'], 15000),
  ('Kinder', 'Pantalón Kinder Verano St Johns', array['0', '2', '4', '6', '8'], 15000)
  ) as u(category, name, sizes, reference_price);
  get diagnostics n_nuevos = row_count;

  raise warning 'Uniformes St John''s · borrados: % artículos, % publicaciones Vendo, % búsquedas Compro, % contactos, % prendas en conversaciones, % conversaciones solo de uniformes · cargados: % artículos',
    n_items, n_offers, n_wants, n_contacts, n_conv_items, n_convs, n_nuevos;
end $$;
