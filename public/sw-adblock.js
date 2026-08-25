// TomocoTV In-Site AdBlock & Popunder Protection Service Worker
// Inspired by uBlock Origin / EasyList Network Filter Rules

const AD_DOMAINS = [
  'popads.net',
  'propellerads.com',
  'propellerclick.com',
  'monetag.com',
  'adsterra.com',
  'exoclick.com',
  'trafficjunky.com',
  'hilltopads.com',
  'clickadu.com',
  'adcash.com',
  'yllix.com',
  'popcash.net',
  'ad-maven.com',
  'admaven.com',
  'onclickperf.com',
  'onclickalgo.com',
  'doubleclick.net',
  'googlesyndication.com',
  'adnxs.com',
  'rubiconproject.com',
  'pubmatic.com',
  'openx.net',
  'smartadserver.com',
  'criteo.com',
  'bet365',
  '1xbet',
  'mostbet',
  'parimatch',
  'vulkan',
  'casinodaddy',
  'clicksor',
  'juicyads',
  'ero-advertising',
  'wigetmedia',
  'mgid.com',
  'revcontent.com',
  'outbrain.com',
  'taboola.com',
  'adform.net',
  'bidswitch.net',
  'casalemedia.com',
  'zergnet.com',
  'infolinks.com',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  console.log('[TomocoTV AdBlock SW] Service Worker installed successfully');
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
  console.log('[TomocoTV AdBlock SW] Service Worker activated and claiming clients');
});

self.addEventListener('fetch', (event) => {
  const requestUrl = event.request.url;

  try {
    const parsed = new URL(requestUrl);
    const hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.toLowerCase();

    // Check if URL matches known ad / popunder networks
    const isAdDomain = AD_DOMAINS.some((domain) => hostname.includes(domain));
    const isAdPath =
      pathname.includes('/popunder') ||
      pathname.includes('/adserver') ||
      pathname.includes('/direct-link') ||
      pathname.includes('/banner/show') ||
      pathname.includes('/pop.php') ||
      pathname.includes('/click.php');

    if (isAdDomain || isAdPath) {
      console.warn('[TomocoTV AdBlock SW] Blocked network ad request:', requestUrl);
      // Return empty 204 No Content response to cancel the ad request cleanly
      event.respondWith(
        new Response(null, {
          status: 204,
          statusText: 'No Content (Blocked by TomocoTV AdBlock)',
          headers: { 'Content-Type': 'text/plain' },
        })
      );
      return;
    }
  } catch {
    // Ignore URL parse errors
  }

  // Allow standard requests through
  event.respondWith(fetch(event.request));
});
