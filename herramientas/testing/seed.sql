update schools set invite_code='SJ-PRUEBA' ;
insert into schools(id,name,invite_code) values ('bbbbbbbb-0000-0000-0000-000000000002','Colegio Ejemplo','EJ-PRUEBA');
insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111','ana@ejemplo.test','{"full_name":"Ana Prueba"}'),
 ('22222222-2222-2222-2222-222222222222','beto@ejemplo.test','{"full_name":"Beto Prueba"}'),
 ('33333333-3333-3333-3333-333333333333','caro@ejemplo.test','{"full_name":"Caro Prueba"}'),
 ('44444444-4444-4444-4444-444444444444','dani@ejemplo.test','{"full_name":"Dani Nuevo"}'),
 ('55555555-5555-5555-5555-555555555555','eli@ejemplo.test','{"full_name":"Eli OtraEscuela"}'),
 ('66666666-6666-6666-6666-666666666666','fede@ejemplo.test','{"full_name":"Fede DosEscuelas"}');
