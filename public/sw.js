self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;

  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
          <body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#fafaf9;color:#292524;text-align:center;padding:24px;">
            <div><h2>Нет подключения к интернету</h2><p style="color:#78716c;font-size:14px;">Проверьте сеть и обновите страницу.</p></div>
          </body></html>`,
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        )
    )
  );
});