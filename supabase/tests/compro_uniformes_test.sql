-- Escenario de Compro uniformes (019). Corre después de vendo_uniformes_test.sql.
-- ERROR esperados: talle que no existe, duplicado, C crea, B borra lo de A.
\set ON_ERROR_STOP 0
set role authenticated; set request.uid='00000000-0000-0000-0000-00000000000b';
insert into uniform_wants (item_id,size) select id,'M' from uniform_items where name='Chomba';
insert into uniform_wants (item_id,size) select id,'99' from uniform_items where name='Chomba';   -- talle mal: falla
insert into uniform_wants (item_id,size) select id,'M' from uniform_items where name='Chomba';    -- duplicado: falla
select 'B busca', count(*) from uniform_wants;

set request.uid='00000000-0000-0000-0000-00000000000a';
insert into uniform_wants (item_id,size) select id,'4' from uniform_items where name='Chomba';
delete from uniform_wants where user_id='00000000-0000-0000-0000-00000000000b';                -- no borra lo ajeno
select 'A ve las dos', count(*) from uniform_wants;

set request.uid='00000000-0000-0000-0000-00000000000c';
select 'C no ve', count(*) from uniform_wants;
insert into uniform_wants (item_id,size) values (1,'8');                                        -- no es miembro: falla
reset role;
