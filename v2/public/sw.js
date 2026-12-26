// Al activarse borra también las copias que dejó el sitio anterior (vzla-).
// Red primero para las páginas y copia local cuando no hay conexión. Nunca guarda formularios, códigos ni el panel.
const V = 'vem-9', RAIZ = new URL(self.registration.scope).pathname.replace(/\/$/, '');
const PRIVADO = /^\/(panel|seguimiento|anunciar|reservar|contribuir|ir|imagen|admin)\//;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll([RAIZ + '/', RAIZ + '/sin-conexion/', RAIZ + '/datos.json', ...['dm-400.woff2', 'dm-700.woff2', 'atlas/relieve.webp'].map(x => RAIZ + '/assets/' + x)])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => /^(vem-\d+$|vzla-)/.test(k) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(RAIZ + '/')) return;
  const ruta = u.pathname.slice(RAIZ.length);
  if (PRIVADO.test(ruta)) return;
  const guardar = async x => { if (x.ok && !x.redirected) (await caches.open(V)).put(r, x.clone()).catch(() => {}); return x; };
  if (/^\/(assets|media|contorno)\//.test(ruta)) e.respondWith(caches.match(r).then(c => c || fetch(r).then(guardar)));
  else e.respondWith(fetch(r).then(guardar).catch(async () => (await caches.match(r)) || (await caches.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? caches.match(RAIZ + '/sin-conexion/') : Response.error())));
});
