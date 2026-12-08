// Service worker RIT DRT: permite instalar la app y usar el formulario, la guía y las preguntas sin señal.
// Las RIT llenadas sin señal se guardan en el equipo (lib/pendientes.ts) y se envían al volver la conexión.
// El panel, la configuración y la API siempre usan la red (esos datos no se guardan en caché).
const CACHE = "rit-drt-v10";
const PAGINAS = ["/", "/rit/nueva", "/guia", "/preguntas", "/manual"];
const ARCHIVOS = ["/icons/icon-192.png", "/logos/codelco.png", "/logos/seguridad-salud-bienestar.png", "/logos/5-valores.png"];

// Guarda cada página y también sus archivos JS/CSS, para que el formulario funcione sin señal desde el primer uso.
async function precargar() {
  const c = await caches.open(CACHE);
  await c.addAll(ARCHIVOS);
  const estaticos = new Set();
  for (const p of PAGINAS) {
    try {
      const res = await fetch(p, { cache: "no-store" });
      if (!res.ok) continue;
      const html = await res.clone().text();
      await c.put(p, res);
      for (const m of html.matchAll(/\/_next\/static\/[^"'\s\\)]+/g)) estaticos.add(m[0]);
    } catch (e) {
      /* sin red durante la instalación: se guardará en el próximo uso */
    }
  }
  await Promise.all([...estaticos].map((u) => c.add(u).catch(() => {})));
}

self.addEventListener("install", (e) => {
  e.waitUntil(precargar().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/panel") || url.pathname.startsWith("/configuracion")) return; // siempre en línea

  // Archivos estáticos de Next.js e imágenes: primero caché
  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/logos") || url.pathname.startsWith("/icons")) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })),
    );
    return;
  }

  // Páginas: primero red; sin señal, la última copia guardada (sin considerar ?vivo= u otros parámetros)
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(() => caches.match(url.pathname).then((hit) => hit || caches.match(req, { ignoreSearch: true })).then((hit) => hit || caches.match("/"))),
    );
  }
});
