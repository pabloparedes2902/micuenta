// Tulula · abre Olva Zona Clientes como una persona, entra con el usuario y la clave (secretos de GitHub)
// y entrega a la base la llave de la sesión (dura 24 h). No muestra la llave ni la clave en el registro.
import { chromium } from 'playwright';
const SB = 'https://vlilvrxfppppzwyaeviu.supabase.co';
const AN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsaWx2cnhmcHBwcHp3eWFldml1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2NDIwMTMsImV4cCI6MjEwMDIxODAxM30.Bmo4CNDDbSF7Vp9JpDm7ceKUlsKKdufKcKFDIGHS4Hs';
const { OLVA_USUARIO, OLVA_CLAVE, PUENTE_CLAVE } = process.env;
if (!OLVA_CLAVE || !PUENTE_CLAVE) { console.log('Faltan los secretos OLVA_CLAVE o PUENTE_CLAVE'); process.exit(1); }
// OLVA_REINTENTO_20DIC: el 20-dic Olva tardó >30 s en abrir y la renovación falló. Ahora 3 intentos, 90 s por página, 30 s entre intentos.
const b = await chromium.launch();
let ok = false, ultimo = '';
for (let i = 1; i <= 3 && !ok; i++) {
  const p = await b.newPage();
  try {
    p.setDefaultNavigationTimeout(90000);
    p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.goto('https://atc.olvaexpress.pe/user/login', { waitUntil: 'domcontentloaded' });
    await p.fill('input[name=_username]', OLVA_USUARIO);
    await p.fill('input[name=_password]', OLVA_CLAVE);
    await Promise.all([p.waitForNavigation({ timeout: 60000 }).catch(() => {}), p.press('input[name=_password]', 'Enter')]);
    await p.goto('https://atc.olvaexpress.pe/atc/follow', { waitUntil: 'domcontentloaded' });
    if (/\/login/.test(p.url())) throw new Error('Olva no dejó entrar (¿cambió la clave?)');
    await p.waitForFunction(() => { const e = document.querySelector('#jwt'); return e && e.value && e.value.split('.').length === 3; }, null, { timeout: 60000 });
    const t = await p.$eval('#jwt', e => e.value);
    const r = await fetch(SB + '/rest/v1/rpc/olva_sesion_guardar', {
      method: 'POST',
      headers: { apikey: AN, Authorization: 'Bearer ' + AN, 'Content-Type': 'application/json', 'Content-Profile': 'erp' },
      body: JSON.stringify({ p_clave: PUENTE_CLAVE, p_token: t }),
    });
    const x = await r.text();
    console.log('Intento ' + i + ' · resultado:', r.status, x);
    ok = /ok/.test(x); if (!ok) ultimo = 'respuesta ' + r.status;
  } catch (e) { ultimo = e.message; console.log('Intento ' + i + ' falló:', e.message.split('\n')[0]); }
  finally { await p.close().catch(() => {}); }
  if (!ok && i < 3) await new Promise(z => setTimeout(z, 30000));
}
await b.close();
if (!ok) { console.log('Falló tras 3 intentos:', ultimo.split('\n')[0]); process.exit(1); }
