-- Escenario de conversaciones de uniformes (021). Corre después de contacto_uniformes_test.sql.
-- A publica Chomba S y Chomba M (disponibles); B busca Chomba M.
\set ON_ERROR_STOP 0
set role authenticated; set request.uid='00000000-0000-0000-0000-00000000000b';
select 'B contacta a A', seller_name from contact_uniform_seller(array(select id from uniform_offers where size='M' and status='available'));
select 'conversación', count(*) from conversations;
select 'prendas', item_id is not null, size, buyer_status, seller_status from conversation_uniforms;

select mark_conversation_uniform((select id from conversations), (select id from uniform_items where name='Chomba'), 'M', true);
select 'B compró: ya no la busca', count(*) from uniform_wants where user_id='00000000-0000-0000-0000-00000000000b' and size='M';
select mark_conversation_uniform((select id from conversations), (select id from uniform_items where name='Chomba'), 'M', false);
select 'B deshizo: la vuelve a buscar', count(*) from uniform_wants where user_id='00000000-0000-0000-0000-00000000000b' and size='M';

set request.uid='00000000-0000-0000-0000-00000000000a';
select 'A ve la conversación', count(*) from conversation_uniforms;
select mark_conversation_all((select id from conversations), true);
select 'A vendió: publicación vendida', status from uniform_offers where size='M';
select 'estado', buyer_status, seller_status from conversation_uniforms;
select mark_conversation_uniform((select id from conversations), (select id from uniform_items where name='Chomba'), 'M', false);
select 'A deshizo: disponible otra vez', status from uniform_offers where size='M';
select contact_uniform_buyer('00000000-0000-0000-0000-00000000000b', array(select id from uniform_offers where size='M'));
select 'A le escribe a B: misma conversación', count(*) from conversations;
select close_conversation((select id from conversations));
select mark_conversation_uniform((select id from conversations), (select id from uniform_items where name='Chomba'), 'M', true);  -- cerrada: falla

set request.uid='00000000-0000-0000-0000-00000000000c';
select 'C no ve', count(*) from conversation_uniforms;
select mark_conversation_uniform(1, 1, 'M', true);                                                -- no es suya: falla
reset role;
