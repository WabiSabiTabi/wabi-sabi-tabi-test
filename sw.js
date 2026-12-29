// Service worker strony testowej: dzięki niemu strona otwiera się bez internetu.
// Zasada: najpierw internet (świeża wersja), a gdy go nie ma – kopia z cache.

const CACHE = "tabi-test-1";
const PLIKI = ["./", "index.html", "manifest.webmanifest", "ikona.png"];

// Instalacja: odkładam pliki strony do cache.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PLIKI)));
  self.skipWaiting();
});

// Start: od razu zaczynam obsługiwać otwartą stronę.
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Każda prośba o plik przechodzi tędy.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // Do cache trafiają tylko pliki strony, czcionki i SDK. Logowania i bazy nie dotykam.
  const host = new URL(event.request.url).hostname;
  const wolno = [self.location.hostname, "fonts.googleapis.com", "fonts.gstatic.com", "www.gstatic.com"];
  if (!wolno.includes(host)) return;
  event.respondWith(zInternetuAlboZCache(event));
});

async function zInternetuAlboZCache(event) {
  try {
    const odpowiedz = await fetch(event.request);
    if (odpowiedz.ok || odpowiedz.type === "opaque") {
      const kopia = odpowiedz.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, kopia)));
    }
    return odpowiedz;
  } catch (brakInternetu) {
    const zapisana = await caches.match(event.request);
    return zapisana || Response.error();
  }
}
