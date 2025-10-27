/**
 * Browser detection utilities for directing users to appropriate extension stores
 */

export function detectBrowser(): 'chrome' | 'firefox' | 'safari' | 'edge' | 'unknown' {
  if (typeof window === 'undefined') return 'unknown';
  
  const userAgent = window.navigator.userAgent;
  const vendor = window.navigator.vendor;

  // Chrome (must be checked before Safari since Chrome also contains "Safari")
  if (userAgent.includes('Chrome') && vendor.includes('Google Inc.')) {
    return 'chrome';
  }
  
  // Firefox
  if (userAgent.includes('Firefox')) {
    return 'firefox';
  }
  
  // Safari
  if (userAgent.includes('Safari') && vendor.includes('Apple Computer')) {
    return 'safari';
  }
  
  // Edge
  if (userAgent.includes('Edge') || userAgent.includes('Edg/')) {
    return 'edge';
  }
  
  return 'unknown';
}

export function getExtensionStoreUrl(browser: string): string | null {
  switch (browser) {
    case 'chrome':
    case 'edge':
      // Chrome Web Store (Edge can also install Chrome extensions)
      // TODO: Replace with actual Chrome Web Store URL once published
      return 'https://chrome.google.com/webstore/detail/chat-commons/your-extension-id';
    case 'firefox':
      // Firefox Add-ons
      // TODO: Replace with actual Firefox Add-ons URL once published
      return 'https://addons.mozilla.org/firefox/addon/chat-commons/';
    default:
      return null;
  }
}

export function getBrowserDisplayName(browser: string): string {
  switch (browser) {
    case 'chrome':
      return 'Chrome';
    case 'firefox':
      return 'Firefox';
    case 'safari':
      return 'Safari';
    case 'edge':
      return 'Edge';
    default:
      return 'your browser';
  }
}
