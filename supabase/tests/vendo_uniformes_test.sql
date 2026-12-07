-- Escenario de Vendo uniformes (018). Corre después de uniformes_test.sql (A admin, B miembro, C de otra escuela).
-- ERROR esperados: talle que no existe, estado inválido, nota > 255, C publica, B edita lo de A, artículo oculto.
\set ON_ERROR_STOP 0
set role authenticated; set request.uid='00000000-0000-0000-0000-00000000000b';
insert into uniform_offers (item_id,size,condition,note) select id,'8','very_good','Poco uso' from uniform_items where name='Chomba';
insert into uniform_offers (item_id,size,condition) select id,'99','good' from uniform_items where name='Chomba';        -- talle mal: falla
insert into uniform_offers (item_id,size,condition) select id,'8','roto' from uniform_items where name='Chomba';        -- estado mal: falla
insert into uniform_offers (item_id,size,condition,note) select id,'8','good',repeat('x',256) from uniform_items where name='Chomba'; -- nota larga: falla
update uniform_offers set status='reserved';
select 'B publicó', count(*), max(status) from uniform_offers;

set request.uid='00000000-0000-0000-0000-00000000000a';
insert into uniform_offers (item_id,size,condition) select id,'S','new' from uniform_items where name='Chomba';
update uniform_offers set note='hack' where seller_id='00000000-0000-0000-0000-00000000000b';
select 'A ve todo, no tocó lo de B', count(*), count(*) filter (where note='hack') from uniform_offers;
update uniform_items set active=false where name='Chomba';
insert into uniform_offers (item_id,size,condition) select id,'M','new' from uniform_items where name='Chomba';          -- oculto: falla
update uniform_items set active=true where name='Chomba';

set request.uid='00000000-0000-0000-0000-00000000000c';
select 'C no ve', count(*) from uniform_offers;
insert into uniform_offers (item_id,size,condition) values (1,'8','good');   -- no es miembro: falla por RLS
reset role;
