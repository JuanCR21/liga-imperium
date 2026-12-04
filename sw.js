const VERSION = 'liga-imperium-v4';
const NUCLEO = ['./', 'index.html', 'calc.js', 'loader.js', 'manifest.json', 'icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.allSettled(NUCLEO.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('liga-imperium-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function redPrimero(request, esNavegacion) {
  const cache = await caches.open(VERSION);
  try {
    const respuesta = await fetch(esNavegacion ? request.url : request, { cache: 'no-cache' });
    if (respuesta && respuesta.ok) cache.put(esNavegacion ? 'index.html' : request, respuesta.clone());
    return respuesta;
  } catch (err) {
    const guardada = await cache.match(esNavegacion ? 'index.html' : request, { ignoreSearch: true });
    if (guardada) return guardada;
    throw err;
  }
}

async function guardadaYRefresca(request) {
  const cache = await caches.open(VERSION);
  const guardada = await cache.match(request);
  const refresco = fetch(request).then(r => {
    if (r && (r.ok || r.type === 'opaque')) cache.put(request, r.clone());
    return r;
  }).catch(() => guardada);
  return guardada || refresco;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mismoOrigen = url.origin === self.location.origin;

  if (mismoOrigen) {
    if (req.mode === 'navigate') {
      e.respondWith(redPrimero(req, true));
      return;
    }
    if (/\.(js|json|html|webmanifest)$/i.test(url.pathname)) {
      e.respondWith(redPrimero(req, false));
      return;
    }
    if (/\.(png|jpe?g|webp|svg|gif|ico)$/i.test(url.pathname)) {
      e.respondWith(guardadaYRefresca(req));
      return;
    }
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(guardadaYRefresca(req));
  }
});

self.addEventListener('push', (e) => {
  let datos = {};

  try {
    datos = e.data ? e.data.json() : {};
  } catch (err) {
    try {
      datos = { body: e.data ? e.data.text() : '' };
    } catch (e2) {}
  }

  const titulo = String(datos.title || 'Liga Imperium Fantasy').slice(0, 80);

  const opciones = {
    body: String(datos.body || '').slice(0, 240),
    icon: datos.icon || 'icon-192.png',
    badge: datos.badge || 'icon-192.png',
    tag: datos.tag || ('liga-imperium-' + Date.now()),
    renotify: true,
    data: { url: datos.url || './' }
  };

  e.waitUntil(self.registration.showNotification(titulo, opciones));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();

  const destino = new URL(
    e.notification.data && e.notification.data.url || './',
    self.location.origin
  ).href;

  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ventanas => {
      for (const ventana of ventanas) {
        if (ventana.url.startsWith(self.location.origin) && 'focus' in ventana) {
          ventana.navigate(destino);
          return ventana.focus();
        }
      }
      return clients.openWindow(destino);
    })
  );
});