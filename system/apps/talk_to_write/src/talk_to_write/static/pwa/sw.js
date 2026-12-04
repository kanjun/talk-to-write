// Talk to Write's background worker: it lets the app install on a phone or computer as its own app,
// and shows a notification when one is pushed to this device, opening Talk to Write when tapped.
const APP_NAME = "Talk to Write";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || APP_NAME, {
      body: data.body || "",
      icon: "/pwa/icon-192.png",
      badge: "/pwa/badge-96.png",
      tag: data.tag || undefined,
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    (async () => {
      const pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const page of pages) {
        if ("focus" in page) {
          await page.focus();
          if (url !== "/" && "navigate" in page) await page.navigate(url);
          return;
        }
      }
      await self.clients.openWindow(url);
    })(),
  );
});
