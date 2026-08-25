// TomocoTV AdBlock Extension - MAIN World Scriptlet Defuser
// Injected into the MAIN JavaScript execution context of all frames at document_start

(() => {
  'use strict';

  console.log('[TomocoTV Shield] MAIN world active in frame:', window.location.href);

  // 1. Immutable window.open defuser in the MAIN execution context
  try {
    const blockedOpen = function (url, target, features) {
      console.warn('[TomocoTV Shield] BLOCKED popup window.open attempt in MAIN world:', url || '(blank)');
      return null;
    };

    Object.defineProperty(window, 'open', {
      configurable: false,
      writable: false,
      value: blockedOpen,
    });
  } catch (err) {
    try {
      window.open = function () {
        console.warn('[TomocoTV Shield] BLOCKED window.open fallback');
        return null;
      };
    } catch (e) {}
  }

  // 2. Prevent window.blur focus-theft traps
  try {
    window.blur = function () {
      console.warn('[TomocoTV Shield] Neutralized window.blur()');
    };
  } catch (err) {}

  // 3. Capture-phase link interceptor to prevent dynamic popunders with <a target="_blank">
  try {
    document.addEventListener(
      'click',
      (e) => {
        const target = e.target;
        if (!target) return;
        const anchor = target.closest ? target.closest('a') : null;
        if (anchor && anchor.target === '_blank') {
          const href = anchor.href || '';
          // If it's an external link or javascript: trigger on an embed player
          if (href && !href.includes(window.location.hostname)) {
            console.warn('[TomocoTV Shield] BLOCKED rogue popunder click on anchor:', href);
            e.preventDefault();
            e.stopPropagation();
          }
        }
      },
      true // Capturing phase catches the click before embed scripts receive it!
    );
  } catch (err) {}

  console.log('[TomocoTV Shield] MAIN World Popup & Redirect Protection Installed Successfully');
})();
