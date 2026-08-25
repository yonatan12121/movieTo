// TomocoTV In-Site AdBlock Service Worker
// Intercepts and neutralizes outgoing network connections to known ad and popunder networks

const AD_DOMAINS = [
  'popads.net',
  'propellerads.com',
  'monetag.com',
  'adsterra.com',
  'exoclick.com',
  'trafficjunky.com',
  'hilltopads.com',
  'clickadu.com',
  'adcash.com',
  'onclickperf.com',
  'onclickalgo.com',
  'bet365.com',
  '1xbet.com',
  'juicyads.com',
  'popcash.net',
  'zeroredirect1.com',
  'adnxs.com',
  'doubleclick.net',
  'googlesyndication.com',
  'smartadserver.com',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url.toLowerCase();

  const isAd = AD_DOMAINS.some((domain) => url.includes(domain));

  if (isAd) {
    // Return empty 204 No Content to safely drop the ad request without breaking callers
    event.respondWith(
      new Response('', {
        status: 204,
        statusText: 'No Content (Blocked by TomocoTV AdBlock)',
      })
    );
  }
});
