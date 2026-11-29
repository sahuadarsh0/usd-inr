export type MobileOS = 'ios' | 'android' | 'desktop';

export function detectMobileOS(): MobileOS {
  if (typeof navigator === 'undefined') return 'desktop';

  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  const maxTouchPoints = navigator.maxTouchPoints || 0;

  // iOS detection (including iPadOS reporting MacIntel with touch points)
  if (/iPhone|iPad|iPod/i.test(ua) || (platform === 'MacIntel' && maxTouchPoints > 1)) {
    return 'ios';
  }

  // Android phone/tablet detection
  if (/Android/i.test(ua)) {
    return 'android';
  }

  // Chrome User-Agent Client Hints mobile flag fallback
  const uaData = (navigator as Navigator & { userAgentData?: { mobile?: boolean; platform?: string } }).userAgentData;
  if (uaData?.mobile) {
    if (uaData.platform?.toLowerCase().includes('android')) return 'android';
    return 'android';
  }

  return 'desktop';
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    window.matchMedia?.('(display-mode: fullscreen)').matches === true ||
    nav.standalone === true
  );
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(pointer: coarse)').matches === true;
}

export function isIOSSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    detectMobileOS() === 'ios' &&
    /Safari/i.test(ua) &&
    !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua)
  );
}
