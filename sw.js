// 画面のファイルだけをキャッシュする（vault の中身は localStorage 側。GitHub への通信はキャッシュしない）
const CACHE = "saikai-shell-v18";
const SHELL = ["./", "index.html", "vault.js", "marked.min.js", "manifest.webmanifest", "icon-192.png", "apple-touch-icon.png"];
self.addEventListener("install", e => {
  // HTTPキャッシュ（GitHub Pagesは最大10分）を迂回して最新版を取り込む
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== "GET") return;
  // 画面本体はHTTPキャッシュを使わず再検証して最新版を取る。だめならキャッシュ
  const fresh = e.request.mode === "navigate" || /\.(html|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith("/");
  const req = fresh ? new Request(e.request, { cache: "no-cache" }) : e.request;
  e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
