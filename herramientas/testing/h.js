// Ayudante: abre la app local como una usuaria inventada, con la base local (shim) en vez de Supabase.
const { chromium } = require('playwright');
const U = {
  ana: '11111111-1111-1111-1111-111111111111', beto: '22222222-2222-2222-2222-222222222222',
  caro: '33333333-3333-3333-3333-333333333333', dani: '44444444-4444-4444-4444-444444444444',
  eli: '55555555-5555-5555-5555-555555555555', fede: '66666666-6666-6666-6666-666666666666',
};
const BASE = 'http://localhost:8765/';
let browser;
const issues = [];
async function open(user, { mobile = true, school } = {}) {
  browser = browser || await chromium.launch();
  const ctx = await browser.newContext(mobile
    ? { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }
    : { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  pg.tag = `${user || 'anon'}${mobile ? '/cel' : '/pc'}`;
  pg.on('pageerror', e => issues.push(`[${pg.tag}] JS: ${e.message}`));
  pg.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) issues.push(`[${pg.tag}] console: ${m.text()}`); });
  pg.on('dialog', d => { issues.push(`[${pg.tag}] POPUP NATIVO: ${d.message()}`); d.dismiss(); });
  pg.on('response', r => { if (r.status() >= 400 && r.url().includes('/v1/')) issues.push(`[${pg.tag}] HTTP ${r.status()} ${r.request().method()} ${r.url().replace(/.*\/v1\//, '')}`); });
  await pg.route(/yeviyusanydiatlbisdy\.supabase\.co/, async route => {
    const url = route.request().url().replace(/https:\/\/yeviyusanydiatlbisdy\.supabase\.co/, 'http://127.0.0.1:54321');
    if (url.includes('/auth/v1/authorize')) return route.fulfill({ status: 200, body: 'GOOGLE-LOGIN-SIMULADO' });
    const res = await route.fetch({ url });
    return route.fulfill({ response: res });
  });
  await pg.route(/api\.github\.com|fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 404, body: '' }));
  await pg.goto(BASE);
  await pg.evaluate(({ uid, school }) => {
    localStorage.clear();
    if (uid) localStorage.setItem('otramano.session', JSON.stringify({ access_token: 'uid:' + uid, refresh_token: 'uid:' + uid, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: 'x@ejemplo.test', user_metadata: {} } }));
    if (school) localStorage.setItem('otramano.school', school);
  }, { uid: user ? U[user] : null, school });
  await pg.reload(); await pg.waitForTimeout(900);
  return pg;
}
async function go(pg, hash, wait = 900) { await pg.evaluate(h => { location.hash = h; }, hash); await pg.waitForTimeout(wait); }
async function shot(pg, name) { await pg.screenshot({ path: `/tmp/e2e/shots/${name}.png`, fullPage: true }); }
async function text(pg, sel = 'main, body') { return (await pg.locator(sel).first().innerText()).replace(/\n{2,}/g, '\n'); }
async function done() { if (browser) await browser.close(); console.log('\n=== ISSUES ===\n' + (issues.join('\n') || '(ninguno)')); }
module.exports = { open, go, shot, text, done, U, issues };
