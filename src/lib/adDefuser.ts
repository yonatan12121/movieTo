// uBlock Origin Lite Inspired Scriptlet Defusers for In-Page Protection

export function initAdDefusers() {
  if (typeof window === 'undefined') return;

  // 1. Defuse rogue window.open calls on the parent page
  try {
    const originalOpen = window.open;
    window.open = function (url, target, features) {
      console.warn('[TomocoTV Shield] Intercepted parent window.open call:', url);
      return null;
    };
  } catch (err) {
    console.error('Failed to attach window.open defuser', err);
  }

  // 2. Prevent window.blur focus theft (popunder trap)
  try {
    window.blur = function () {
      console.log('[TomocoTV Shield] Suppressed window.blur focus theft');
    };
  } catch (err) {}

  // 3. Register In-Site Service Worker Filter
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw-adblock.js')
      .then((reg) => {
        console.log('[TomocoTV Shield] In-Site AdBlock Service Worker registered:', reg.scope);
      })
      .catch((err) => {
        console.log('[TomocoTV Shield] Service Worker registration skipped:', err);
      });
  }
}
