// Deixa o app abrir mesmo sem internet (mostra os últimos dados salvos). Os dados da nuvem nunca passam por aqui.
const CACHE = "perfecta-cel-v2";
const ARQUIVOS = ["./", "index.html", "app.css", "app.js", "nuvem-web.js", "propostas.js", "banco-web.js", "logo.png", "icone192.png", "icone512.png", "manifest.webmanifest"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// arquivos do app: tenta a rede primeiro (pega versão nova) e cai no cache sem internet
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("./"))));
});
