-- Escenario de contacto de uniformes (020). Corre después de compro_uniformes_test.sql.
-- B busca Chomba M · A busca Chomba 4 · A publica Chomba S (disponible) · B publica Chomba 8 (reservada).
-- ERROR esperados: B contacta una reservada, A ofrece a B una talla que no busca, contactarse a sí mismo, C no es miembro.
\set ON_ERROR_STOP 0
set role authenticated; set request.uid='00000000-0000-0000-0000-00000000000a';
insert into uniform_offers (item_id,size,condition) select id,'M','good' from uniform_items where name='Chomba';
select 'A ofrece a B su M', buyer_name from contact_uniform_buyer('00000000-0000-0000-0000-00000000000b',
  array(select id from uniform_offers where size='M'));
select contact_uniform_buyer('00000000-0000-0000-0000-00000000000b',
  array(select id from uniform_offers where size='S'));                                         -- B no busca S: falla
select contact_uniform_seller(array(select id from uniform_offers where size='M'));             -- propia: falla

set request.uid='00000000-0000-0000-0000-00000000000b';
select 'B contacta a A', seller_name from contact_uniform_seller(array(select id from uniform_offers where size in ('M','S')));
select contact_uniform_seller(array(select id from uniform_offers where size='8'));             -- reservada (y propia): falla
select 'B ve sus contactos', count(*) from uniform_contacts;

set request.uid='00000000-0000-0000-0000-00000000000c';
select contact_uniform_seller(array[1::bigint]);                                                -- no es miembro: falla
select 'C no ve', count(*) from uniform_contacts;
reset role;
