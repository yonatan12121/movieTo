// TomocoTV AdBlock Extension - Content Script
// Injected into all frames (including cross-origin video embeds) at document_start

(function () {
  'use strict';

  console.log('[TomocoTV Shield] Content script active in frame:', window.location.href);

  // 1. Defuse window.open inside the iframe before embed scripts run
  try {
    const originalOpen = window.open;
    window.open = function (url, target, features) {
      console.warn('[TomocoTV Shield] Neutralized popup window.open attempt in frame:', url);
      // Return dummy window object
      return {
        closed: false,
        focus: () => {},
        blur: () => {},
        close: () => {},
        location: { href: '' },
      };
    };
  } catch (e) {
    // Ignore context errors
  }

  // 2. Suppress window.blur focus-theft calls
  try {
    window.blur = function () {
      console.log('[TomocoTV Shield] Neutralized window.blur');
    };
  } catch (e) {}

  // 3. Remove transparent click-jacking overlays continuously as DOM loads
  const cleanClickJackingOverlays = () => {
    try {
      const allDivs = document.querySelectorAll('div, a, span');
      allDivs.forEach((el) => {
        const style = window.getComputedStyle(el);
        const isFixedOrAbsolute = style.position === 'fixed' || style.position === 'absolute';
        const isFullFrame =
          (el.offsetWidth >= window.innerWidth * 0.85 && el.offsetHeight >= window.innerHeight * 0.85) ||
          (style.width === '100%' && style.height === '100%');
        const isTransparent =
          style.opacity === '0' ||
          style.backgroundColor === 'transparent' ||
          style.backgroundColor === 'rgba(0, 0, 0, 0)';
        const hasHighZIndex = parseInt(style.zIndex, 10) > 100;

        // If it's a full-frame transparent overlay with high z-index and no video tag inside it
        if (isFixedOrAbsolute && isFullFrame && isTransparent && hasHighZIndex && !el.querySelector('video')) {
          console.log('[TomocoTV Shield] Removed click-jacking overlay element:', el);
          el.remove();
        }
      });
    } catch (err) {}
  };

  // Run on DOM content loaded and periodically during player initialization
  document.addEventListener('DOMContentLoaded', cleanClickJackingOverlays);
  setInterval(cleanClickJackingOverlays, 1000);
})();
