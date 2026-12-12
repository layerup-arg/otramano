const { open, go, shot, text, done } = require('./h.js');
const sql = q => require('child_process').execSync(`PGPASSWORD=pg psql -h localhost -U postgres -d e2e -Atc "${q}"`).toString().trim();
const c = async (pg, s, w = 900) => { await pg.locator(s).first().click(); await pg.waitForTimeout(w); };
const SJ = 'a4307f72-6c3b-4f5d-ad7e-9af7c3bb0b2f', EJ = 'bbbbbbbb-0000-0000-0000-000000000002';
const F = '66666666-6666-6666-6666-666666666666', E = '55555555-5555-5555-5555-555555555555';
const blk = async pg => { const t = await text(pg); return (t.match(/Conversaciones[^\n]*/g) || []).join('|') + ' || ' + (t.split('Tienen lo que buscás')[1] || '').replace(/\n/g, ' ').slice(0, 330); };
(async () => {
  sql("delete from offers where seller_id='66666666-6666-6666-6666-666666666666'; delete from uniform_offers where seller_id='66666666-6666-6666-6666-666666666666'; delete from wants where user_id in ('55555555-5555-5555-5555-555555555555','66666666-6666-6666-6666-666666666666'); delete from uniform_wants where user_id='55555555-5555-5555-5555-555555555555'; delete from conversations where buyer_id='55555555-5555-5555-5555-555555555555'");
  const BK = sql("select id from books where title like 'Libro del Colegio%'"), UI = sql("select id from uniform_items where name like '%Ejemplo%'");
  sql(`insert into offers(book_id,seller_id) values (${BK},'${F}'); insert into uniform_offers(item_id,seller_id,size,condition) values (${UI},'${F}','M','good');`);
  sql(`insert into wants(user_id,book_id) values ('${E}',${BK}),('${F}',8); insert into uniform_wants(user_id,item_id,size) values ('${E}',${UI},'M');`);
  // Fede en St John's
  let pf = await open('fede', { school: SJ });
  console.log('FEDE en SJ, home:', await blk(pf)); await shot(pf, '40_fede_sj_home');
  await go(pf, '#/vendo'); console.log('FEDE SJ vendo barra:', await pf.locator('.action-bar strong').innerText().catch(()=>'-'));
  await go(pf, '#/uniformes/vendo'); await shot(pf,'40b_fede_sj_unif_vendo'); console.log('FEDE SJ uniformes vendo:', (await text(pf)).match(/Buzo[^\n]*/g), (await text(pf)).match(/\d+ prendas?[^\n]*/)?.[0] || (await text(pf)).match(/Todavía no publicaste[^\n]*/)?.[0]);
  await go(pf, '#/coincidencias/necesitan', 1200); console.log('FEDE SJ necesitan libros:', (await text(pf)).match(/Publicás[^\n]*|Todavía[^\n]*|vac[ií]a[^\n]*/gi));
  await go(pf, '#/uniformes/coincidencias/necesitan', 1200); console.log('FEDE SJ necesitan unif:', (await text(pf)).match(/Publicás[^\n]*|Todavía[^\n]*|nadie[^\n]*|vac[ií][^\n]*/gi));
  await go(pf, '#/compro'); console.log('FEDE SJ compro grados:', await pf.locator('[data-action=grade]').count());
  // cambiar de escuela con el menú
  await go(pf, '#/'); await c(pf, '[data-action=school-menu]'); console.log('MENÚ escuela:\n', (await text(pf, '.modal-root.open, .menu, [role=menu], [role=dialog]').catch(()=>'-')).slice(0, 500)); await shot(pf, '41_menu_escuela');
  await c(pf, '.modal-root.open [data-action=school]'); await c(pf, '.modal-root.open label:has-text("Ejemplo")', 300); await c(pf, '.modal-root.open button[type=submit]', 1800);
  console.log('FEDE en EJ, header:', await pf.locator('header').innerText(), '\nhome:', await blk(pf)); await shot(pf, '42_fede_ej_home');
  await go(pf, '#/vendo'); console.log('FEDE EJ vendo:', (await text(pf)).replace(/\n/g,' ').slice(120, 500), '| barra:', await pf.locator('.action-bar strong').innerText().catch(()=>'-'));
  await go(pf, '#/coincidencias', 1200); console.log('FEDE EJ tienen libros:', (await text(pf)).match(/Tu lista[^\n]*|vac[ií]a[^\n]*/gi));
  await go(pf, '#/uniformes/compro'); console.log('FEDE EJ uniformes compro:', (await text(pf)).match(/Todavía no marcaste[^\n]*|\d+ prendas?[^\n]*/g));
  // ELI (solo Ejemplo)
  let pe = await open('eli');
  console.log('ELI home:', await blk(pe));
  await go(pe, '#/coincidencias', 1200); await c(pe, '[data-action=toggle]').catch(()=>{}); 
  if (await pe.locator('[data-action=contact]').count()) { await c(pe, '[data-action=contact]', 1500); console.log('ELI contacta a Fede:', sql(`select school_id='${EJ}' from conversations where buyer_id='${E}'`)); }
  // Fede vuelve a SJ: ¿ve la conversación de Ejemplo?
  await go(pf, '#/'); await c(pf, '[data-action=school-menu]'); await c(pf, '.modal-root.open [data-action=school]'); await c(pf, '.modal-root.open label:has-text("St John")', 300); await c(pf, '.modal-root.open button[type=submit]', 1800);
  console.log('FEDE vuelve a SJ, home:', await blk(pf));
  console.log('FEDE persiste escuela:', await pf.evaluate(() => localStorage.getItem('otramano.school')));
  // Eli intenta ver datos SJ por URL directa
  const sjconv = sql("select id from conversations where school_id='" + SJ + "' limit 1");
  await go(pe, `#/conversacion/${sjconv}`, 1200); console.log('ELI abre conv de SJ por URL:', (await text(pe)).slice(60, 250));
  await go(pe, '#/admin', 1200); console.log('ELI (admin de EJ) admin:', (await text(pe)).slice(60, 300));
  await done();
})();
