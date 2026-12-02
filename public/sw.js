// FORGE · avisos no celular (Web Push). Só mostra o aviso e abre a tela ao tocar; nada é guardado.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" ? data.title.slice(0, 80) : "FORGE";
  const body = typeof data.body === "string" ? data.body.slice(0, 200) : "";
  const url = typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/cobrancas";
  event.waitUntil(self.registration.showNotification(title, { body, data: { url }, tag: "forge-pagamento", renotify: true }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/cobrancas";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if (new URL(c.url).pathname === url && "focus" in c) return c.focus();
      return self.clients.openWindow(url);
    }),
  );
});
