\pset footer off
\set E '''55555555-5555-5555-5555-555555555555'''
\set B '''22222222-2222-2222-2222-222222222222'''
\set F '''66666666-6666-6666-6666-666666666666'''
\set D '''44444444-4444-4444-4444-444444444444'''
begin; set local role authenticated;
select set_config('request.uid', :E, true);
select 'ELI(Ejemplo) ve de St Johns' caso,
 (select count(*) from books b join grades g on g.id=b.grade_id where g.school_id<>'bbbbbbbb-0000-0000-0000-000000000002') libros,
 (select count(*) from offers o join books b on b.id=o.book_id join grades g on g.id=b.grade_id where g.school_id<>'bbbbbbbb-0000-0000-0000-000000000002') ofertas,
 (select count(*) from wants w join books b on b.id=w.book_id join grades g on g.id=b.grade_id where g.school_id<>'bbbbbbbb-0000-0000-0000-000000000002') wants,
 (select count(*) from uniform_items where school_id<>'bbbbbbbb-0000-0000-0000-000000000002') prendas_cat,
 (select count(*) from uniform_offers uo join uniform_items i on i.id=uo.item_id where i.school_id<>'bbbbbbbb-0000-0000-0000-000000000002') u_ofertas,
 (select count(*) from uniform_wants uw join uniform_items i on i.id=uw.item_id where i.school_id<>'bbbbbbbb-0000-0000-0000-000000000002') u_wants,
 (select count(*) from conversations where school_id<>'bbbbbbbb-0000-0000-0000-000000000002') convs,
 (select count(*) from school_members where school_id<>'bbbbbbbb-0000-0000-0000-000000000002') miembros,
 (select count(*) from profiles) perfiles_visibles,
 (select count(*) from profile_contact) whatsapps_visibles,
 (select count(*) from campuses where school_id<>'bbbbbbbb-0000-0000-0000-000000000002') sedes;
rollback;
begin; set local role authenticated; select set_config('request.uid', :B, true);
select 'BETO ve' caso, (select count(*) from profile_contact) whatsapps, (select count(*) from conversations where buyer_id<>auth.uid() and seller_id<>auth.uid()) convs_ajenas,
  (select count(*) from contacts) contactos, (select count(*) from schools) escuelas, (select count(*) from uniform_offers where item_id=49) prendas_ejemplo;
rollback;
-- Eli intenta publicar en St John's
begin; set local role authenticated; select set_config('request.uid', :E, true);
insert into uniform_wants(user_id,item_id,size) values (auth.uid(),6,'8');
rollback;
begin; set local role authenticated; select set_config('request.uid', :E, true);
insert into offers(book_id,seller_id) values (7, auth.uid());
rollback;
begin; set local role authenticated; select set_config('request.uid', :E, true);
select * from contact_uniform_seller(array(select id from uniform_offers where item_id=6));
rollback;
begin; set local role authenticated; select set_config('request.uid', :E, true);
select * from contact_seller(array(select id from offers where book_id=8));
rollback;
begin; set local role authenticated; select set_config('request.uid', :E, true);
select set_my_campus('a4307f72-6c3b-4f5d-ad7e-9af7c3bb0b2f', 1);
rollback;
begin; set local role authenticated; select set_config('request.uid', :B, true);
select set_my_campus('a4307f72-6c3b-4f5d-ad7e-9af7c3bb0b2f', (select id from campuses where name='Sede Única'));
rollback;
-- Beto intenta vender con seller_id de otro / editar oferta ajena
begin; set local role authenticated; select set_config('request.uid', :B, true);
insert into offers(book_id,seller_id) values (10, :D);
rollback;
begin; set local role authenticated; select set_config('request.uid', :B, true);
with u as (update uniform_offers set status='sold' where seller_id<>auth.uid() returning 1) select 'beto edita prendas ajenas' caso, count(*) from u;
with u as (delete from wants where user_id<>auth.uid() returning 1) select 'beto borra wants ajenos' caso, count(*) from u;
with u as (update profile_contact set whatsapp='0' where user_id<>auth.uid() returning 1) select 'beto cambia whatsapp ajeno' caso, count(*) from u;
rollback;
-- Fede (dos escuelas): mezcla al contactar? Fede busca libro 8 en SJ; vende en EJ
begin; set local role authenticated; select set_config('request.uid', :F, true);
select 'fede uniform_offers propias' caso, count(*) filter (where i.school_id='bbbbbbbb-0000-0000-0000-000000000002') ej, count(*) filter (where i.school_id<>'bbbbbbbb-0000-0000-0000-000000000002') sj from uniform_offers uo join uniform_items i on i.id=uo.item_id where seller_id=auth.uid();
rollback;
-- anon
begin; set local role anon;
select 'ANON ve' caso, (select count(*) from books) libros, (select count(*) from uniform_items) prendas, (select count(*) from profiles) perfiles;
rollback;
-- reportes
select left(reporte_diario_texto(), 600) reporte_diario;
select left(reporte_libros_sedes_texto(), 600) reporte_sedes;
