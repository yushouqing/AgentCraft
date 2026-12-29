const CACHE_NAME = 'agentcraft-offline-v6';
const CORE_URLS = [
  '/',
  '/studio',
  '/debugger',
  '/eval-arena',
  '/map',
  '/glossary',
  '/playground',
  '/finops',
  '/interview',
  '/search-index.json',
];

const IS_LOCALHOST =
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1' ||
  self.location.hostname === '[::1]';

const OFFLINE_FALLBACK_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>连接暂时中断 | AgentCraft</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; background: #0b0f17; color: #e2e8f0; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
    .card { max-width: 460px; background: #121826; border: 1px solid #243047; border-radius: 16px; padding: 24px; text-align: center; }
    h1 { font-size: 18px; margin: 0 0 10px; color: #f8fafc; }
    p { font-size: 13px; line-height: 1.7; color: #94a3b8; margin: 0 0 18px; }
    button { background: #38bdf8; color: #020617; border: none; border-radius: 8px; padding: 10px 18px; font-weight: 600; font-size: 13px; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>当前处于离线或本地服务已重启</h1>
    <p>你的学习进度、笔记与代码草稿均安全保存在本地浏览器中。请确认服务已启动后点击下方按钮重新加载。</p>
    <button onclick="location.reload()">重新加载页面</button>
  </div>
</body>
</html>`;

self.addEventListener('install', (event) => {
  if (IS_LOCALHOST) {
    event.waitUntil(self.skipWaiting());
    return;
  }
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  if (IS_LOCALHOST) {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        .then(() => self.registration.unregister())
        .then(() => self.clients.claim())
        .catch(() => undefined)
    );
    return;
  }

  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (IS_LOCALHOST) return;

  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/_next/webpack-hmr') ||
    url.pathname.startsWith('/_next/data/') ||
    url.searchParams.has('_rsc') ||
    req.headers.get('RSC') === '1' ||
    req.headers.get('Next-Router-Prefetch') === '1'
  ) {
    return;
  }

  // Cache-first ONLY for immutable hashed Next.js JS/CSS chunks
  if (
    url.pathname.startsWith('/_next/static/chunks/') ||
    url.pathname.startsWith('/_next/static/css/')
  ) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res.status === 200 && res.type === 'basic') {
              const copy = res.clone();
              void caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // Network-first; NEVER serve "/" HTML for a different route (prevents Next.js App Router hydration crashes)
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          void caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') {
            return new Response(OFFLINE_FALLBACK_HTML, {
              status: 503,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            });
          }
          return Response.error();
        })
      )
  );
});
