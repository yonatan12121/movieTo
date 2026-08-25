// TomocoTV AdBlock & Popup Defuser Engine
// Inspired by uBlock Origin scriptlets: window.open-defuser, no-window-open-if, prevent-popunder

const KNOWN_AD_DOMAINS = [
  'popads',
  'propellerads',
  'propellerclick',
  'monetag',
  'adsterra',
  'exoclick',
  'trafficjunky',
  'hilltopads',
  'clickadu',
  'adcash',
  'yllix',
  'popcash',
  'ad-maven',
  'onclickperf',
  'doubleclick',
  'bet365',
  '1xbet',
  'casino',
  'streamtape.com/pop',
  'cloudvideo',
  'vidsrc.to/pop',
];

export function initAdDefuser(onBlock?: (url?: string) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  console.log('[TomocoTV AdBlock] Initializing uBlock-style in-page defusers...');

  // 1. Register Service Worker AdBlocker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw-adblock.js', { scope: '/' })
      .then((reg) => {
        console.log('[TomocoTV AdBlock] Service Worker registered with scope:', reg.scope);
      })
      .catch((err) => {
        console.warn('[TomocoTV AdBlock] Service worker registration notice:', err);
      });
  }

  // 2. Override window.open (Window.open Defuser)
  const originalOpen = window.open;
  let lastUserClickTime = 0;

  const trackClick = () => {
    lastUserClickTime = Date.now();
  };
  window.addEventListener('click', trackClick, true);

  window.open = function (url?: string | URL, target?: string, features?: string) {
    const urlString = url ? url.toString().toLowerCase() : '';
    const isAdUrl = KNOWN_AD_DOMAINS.some((adDomain) => urlString.includes(adDomain));
    const isBlankTarget = target === '_blank' || target === '_new';
    const now = Date.now();
    const timeSinceClick = now - lastUserClickTime;

    // If it's a known ad domain OR an untrusted background popup attempt without direct intentional user click
    if (isAdUrl || (!urlString && isBlankTarget) || timeSinceClick > 5000) {
      console.warn('[TomocoTV AdBlock Defuser] Blocked popunder window.open attempt:', urlString || 'blank target');
      if (onBlock) onBlock(urlString);
      // Return a dummy object to prevent runtime errors in caller script
      return {
        closed: false,
        focus: () => {},
        blur: () => {},
        close: () => {},
        location: { href: '' },
      } as unknown as Window;
    }

    return originalOpen.call(window, url, target, features);
  };

  // 3. Top-level Navigation & Popunder Guard
  let isNavigatingLegitimately = false;

  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    if (!isNavigatingLegitimately) {
      // Prevent sneaky background unload redirects
      delete e.returnValue;
    }
  };

  window.addEventListener('beforeunload', handleBeforeUnload);

  // 4. Focus Hijacking Guard (Prevents player from pushing window to background)
  const originalBlur = window.blur;
  window.blur = function () {
    // Suppress programmatic blur calls from third-party players
    console.log('[TomocoTV AdBlock] Suppressed window.blur focus theft attempt');
  };

  // Cleanup function
  return () => {
    window.removeEventListener('click', trackClick, true);
    window.removeEventListener('beforeunload', handleBeforeUnload);
    window.open = originalOpen;
    window.blur = originalBlur;
  };
}
