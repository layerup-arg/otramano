const { open, go, shot, text, done } = require('./h.js');
const sql = q => require('child_process').execSync(`PGPASSWORD=pg psql -h localhost -U postgres -d e2e -Atc "${q}"`).toString().trim();
const c = async (pg, sel, w = 700) => { await pg.locator(sel).first().click(); await pg.waitForTimeout(w); };
const sel = async (pg, field, v, w = 600) => { await pg.locator(`select[data-field=${field}]`).selectOption(v); await pg.waitForTimeout(w); };
const opts = async (pg, field) => pg.locator(`[data-action=pick][data-field=${field}]`).evaluateAll(es => es.map(e => e.dataset.value + (e.classList.contains('on') ? '*' : '')).join(' '));
(async () => {
  // CARO vende uniformes
  let pc = await open('caro');
  await go(pc, '#/uniformes/vendo'); console.log('VENDO UNIF caro:\n', (await text(pc)).slice(60, 500)); await shot(pc, '30_vendo_unif');
  await c(pc, '[data-action=open-form]');
  console.log('categorías:', await pc.locator('select[data-field=category] option').allInnerTexts());
  await sel(pc, 'category', 'Buzo'); console.log('artículos Buzo:', await pc.locator('select[data-field=itemId] option').allInnerTexts());
  await sel(pc, 'itemId', '6'); console.log('talles:', await opts(pc, 'size'), '| precio:', await pc.locator('.ref-price').innerText().catch(()=>'-'));
  console.log('submit habilitado sin talle?', await pc.locator('button[type=submit]').isEnabled());
  await c(pc, '[data-field=size][data-value="10"]'); console.log('talle 10:', await opts(pc, 'size'));
  await c(pc, '[data-field=size][data-value="10"]'); console.log('re-toque desmarca:', await opts(pc, 'size'));
  await c(pc, '[data-field=size][data-value="10"]');
  console.log('estados:', await opts(pc, 'condition'), '| submit sin estado?', await pc.locator('button[type=submit]').isEnabled());
  const cond = (await opts(pc, 'condition')).split(' ')[1].replace('*','');
  await c(pc, `[data-field=condition][data-value="${cond}"]`);
  await c(pc, '[data-action=show-note]'); await pc.locator('textarea, input[name=note]').first().fill('Poco uso, <b>sin manchas</b>');
  await shot(pc, '31_vendo_unif_form');
  await c(pc, 'button[type=submit]', 1200);
  console.log('publicado:', sql("select item_id||' t'||size||' '||condition||' '||coalesce(note,'') from uniform_offers"), '| form tras publicar:', (await text(pc)).includes('Elegí una categoría') ? 'sigue abierto' : 'cerrado');
  // segunda: chomba 11 talle M
  if (!(await pc.locator('select[data-field=category]').count())) await c(pc, '[data-action=open-form]');
  await sel(pc, 'category', 'Chomba'); await sel(pc, 'itemId', '11'); await c(pc, '[data-field=size][data-value="M"]'); await c(pc, `[data-field=condition][data-value="${cond}"]`); await c(pc, 'button[type=submit]', 1200);
  // mismo de nuevo (duplicado)
  if (!(await pc.locator('select[data-field=category]').count())) await c(pc, '[data-action=open-form]');
  await sel(pc, 'category', 'Chomba'); await sel(pc, 'itemId', '11'); await c(pc, '[data-field=size][data-value="M"]'); await c(pc, `[data-field=condition][data-value="${cond}"]`); await c(pc, 'button[type=submit]', 1200);
  console.log('ofertas caro:', sql("select count(*)||' -> '||string_agg(item_id||'/'||size,',') from uniform_offers"));
  // cerrar formulario a medias, salir y volver
  if (!(await pc.locator('select[data-field=category]').count())) await c(pc, '[data-action=open-form]');
  await sel(pc, 'category', 'Buzo'); await c(pc, '[data-action=close-form]');
  await go(pc, '#/'); await go(pc, '#/uniformes/vendo'); console.log('al volver, form:', await pc.locator('select[data-field=category]').count() ? 'ABIERTO' : 'cerrado');
  await c(pc, '[data-action=open-form]'); console.log('cat elegida al reabrir:', await pc.locator('select[data-field=category]').inputValue());
  console.log('MIS PRENDAS caro:\n', (await text(pc)).split('Mis')[1]?.slice(0, 500)); await shot(pc, '32_vendo_unif_lista');
  // también vende libro 8 (lo quiere ana... y beto)
  sql("insert into offers(book_id,seller_id) values (13,'33333333-3333-3333-3333-333333333333')");
  sql("insert into wants(user_id,book_id) values ('22222222-2222-2222-2222-222222222222',13)");
  // BETO compra uniformes
  let pb = await open('beto');
  await go(pb, '#/uniformes/compro'); await c(pb, '[data-action=open-form]');
  await sel(pb, 'category', 'Buzo'); console.log('BETO cat Buzo ->', (await text(pb)).match(/Publicadas[^\n]*\n[^\n]*/)?.[0]);
  await sel(pb, 'itemId', '5'); console.log('item 5 ->', (await text(pb)).match(/Publicadas[^\n]*\n[^\n]*/)?.[0]);
  await sel(pb, 'itemId', '6'); console.log('item 6 ->', (await text(pb)).match(/Publicadas[^\n]*\n[^\n]*/)?.[0]);
  await c(pb, '[data-field=size][data-value="8"]'); console.log('talle 8 ->', (await text(pb)).match(/Publicadas[^\n]*\n[^\n]*/)?.[0]);
  await c(pb, '[data-field=size][data-value="8"]'); console.log('desmarca talle ->', (await text(pb)).match(/Publicadas[^\n]*\n[^\n]*/)?.[0], await opts(pb, 'size'));
  await c(pb, '[data-field=size][data-value="10"]'); console.log('talle 10 ->', (await text(pb)).match(/Publicadas[^\n]*\n[^\n]*/)?.[0]);
  await shot(pb, '33_compro_unif_filtro');
  console.log('nota escapada?', await pb.locator('.sell-note-text').first().innerHTML().catch(()=>'-'));
  // cambiar categoría resetea artículo/talle?
  await sel(pb, 'category', 'Chomba'); console.log('cambio a Chomba: artículo=', await pb.locator('select[data-field=itemId]').inputValue(), 'talles visibles=', await pb.locator('[data-field=size]').count(), (await text(pb)).match(/Publicadas[^\n]*\n[^\n]*/)?.[0]);
  await sel(pb, 'category', ''); console.log('categoría vacía: lista=', (await text(pb)).includes('Publicadas'));
  // contactar desde la lista
  await sel(pb, 'category', 'Buzo'); await c(pb, '[data-action=contact]', 1500);
  console.log('contacto uniforme:', sql("select c.id||' b='||(buyer_id::text like '2222%')||' s='||(seller_id::text like '3333%') from conversations c where seller_id::text like '3333%'"), sql("select string_agg(item_id||'/'||size,',') from conversation_uniforms"));
  // publicar búsqueda chomba 11 talle M
  await go(pb, '#/'); await go(pb, '#/uniformes/compro'); await c(pb, '[data-action=open-form]');
  await sel(pb, 'category', 'Chomba'); await sel(pb, 'itemId', '11'); await c(pb, '[data-field=size][data-value="M"]');
  const order = await pb.locator('form.uniform-sell').evaluate(f => [...f.querySelectorAll('.size-grid, button[type=submit], .offers-found')].map(e => e.className.split(' ')[0] || e.type));
  console.log('orden en form:', order.join(' > '));
  await c(pb, 'button[type=submit]', 1200); console.log('búsqueda publicada:', sql("select string_agg(item_id||'/'||size,',') from uniform_wants"));
  console.log('form tras publicar:', await pb.locator('select[data-field=category]').count() ? 'abierto, cat=' + await pb.locator('select[data-field=category]').inputValue() : 'cerrado');
  await shot(pb, '34_compro_unif_publicada');
  // coincidencias uniformes y contacto conjunto
  await go(pb, '#/uniformes/coincidencias/tienen', 1300); console.log('UNIF TIENEN beto:\n', (await text(pb)).slice(150, 700)); await shot(pb, '35_unif_tienen');
  await c(pb, '[data-action=toggle]'); await c(pb, '[data-action=contact]', 1500);
  await go(pb, '#/coincidencias', 1300); await c(pb, '[data-action=toggle]'); await c(pb, '[data-action=contact]', 1500);
  console.log('conversaciones beto-caro:', sql("select count(*) from conversations where seller_id::text like '3333%'"), '| libros:', sql("select string_agg(book_id::text,',') from conversation_books cb join conversations c on c.id=cb.conversation_id where seller_id::text like '3333%'"), '| prendas:', sql("select string_agg(item_id||'/'||size,',') from conversation_uniforms"));
  const cid = sql("select id from conversations where seller_id::text like '3333%'");
  await go(pb, `#/conversacion/${cid}`, 1300); console.log('CONV MIXTA beto:\n', (await text(pb)).slice(60, 900)); await shot(pb, '36_conv_mixta');
  await done();
})();
