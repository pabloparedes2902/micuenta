// Mi Cuenta Tulula · trabajador mínimo: guarda la pantalla para abrir rápido; los datos siempre van a la base.
const V = 'micuenta-20261205a';
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(['./', './index.html', './manifest.json']))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});

const _AN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsaWx2cnhmcHBwcHp3eWFldml1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2NDIwMTMsImV4cCI6MjEwMDIxODAxM30.Bmo4CNDDbSF7Vp9JpDm7ceKUlsKKdufKcKFDIGHS4Hs';   // llave pública de la app (la misma que usa index.html)
// 28-nov (Pablo) · PUSH_28NOV · aviso del pedido al celular y, al tocarlo, se abre la app en ese pedido
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'Tulula', body: e.data ? e.data.text() : '' }; }
  // 29-nov · SW_RECIBIDO_29NOV · deja constancia en la base de que el celular RECIBIÓ el aviso (o por qué no lo mostró): así se revisa sin preguntarle a la clienta
  const _anota = (paso, msg) => fetch('https://vlilvrxfppppzwyaeviu.supabase.co/rest/v1/rpc/micuenta_push_error', { method: 'POST', headers: { apikey: _AN, Authorization: 'Bearer ' + _AN, 'Content-Type': 'application/json', 'Content-Profile': 'erp' }, body: JSON.stringify({ p_llave: '', p_paso: paso, p_msg: String(msg || '').slice(0, 200), p_ua: 'sw ' + (self.navigator && navigator.userAgent || '') }) }).catch(() => {});
  e.waitUntil(self.registration.showNotification(d.title || 'Tulula', { body: d.body || '', icon: 'https://tulula.com.pe/cdn/shop/files/Diseno_sin_titulo_20.png?width=192', badge: 'https://tulula.com.pe/cdn/shop/files/Diseno_sin_titulo_20.png?width=96', tag: d.tag || 'tulula', renotify: true, data: { url: d.url || './' } })
    .then(() => _anota('sw_mostrado', d.title)).catch(er => _anota('sw_error', (er && er.name) + ': ' + (er && er.message))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => { for (const c of L) if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) { c.navigate(u); return c.focus(); } return clients.openWindow(u); }));
});
