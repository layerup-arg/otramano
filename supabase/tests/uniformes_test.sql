-- Escenario de uniformes (015): A admin, B miembro, C de otra escuela.
-- ERROR esperados: duplicado (mayúsculas distintas), B crea artículo, categoría vacía.
\set ON_ERROR_STOP 0
insert into auth.users (id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','a@x','{"full_name":"Admin A"}'),
 ('00000000-0000-0000-0000-00000000000b','b@x','{"full_name":"Familia B"}'),
 ('00000000-0000-0000-0000-00000000000c','c@x','{"full_name":"Familia C"}');
insert into school_members (school_id,user_id,role) select id,'00000000-0000-0000-0000-00000000000a','admin' from schools;
insert into school_members (school_id,user_id,role) select id,'00000000-0000-0000-0000-00000000000b','member' from schools;

set role authenticated; set request.uid='00000000-0000-0000-0000-00000000000a';
insert into uniform_items (school_id,category,name,sizes,reference_price)
  select id,'Diario','Chomba',array['4','6','8','S','M'],18000 from schools;
insert into uniform_items (school_id,category,name) select id,'diario','CHOMBA' from schools;   -- duplicado: falla
insert into uniform_items (school_id,category,name) select id,'  ','Buzo' from schools;        -- categoría vacía: falla
update uniform_items set reference_price = 19000;
select 'A ve y edita', count(*), max(reference_price) from uniform_items;

set request.uid='00000000-0000-0000-0000-00000000000b';
select 'B ve', count(*) from uniform_items;
insert into uniform_items (school_id,category,name) select id,'Diario','Hack' from schools;    -- no admin: falla
update uniform_items set reference_price = 1;
delete from uniform_items;
select 'B no cambió nada', count(*), max(reference_price) from uniform_items;

set request.uid='00000000-0000-0000-0000-00000000000c';
select 'C no ve', count(*) from uniform_items;
reset role;
