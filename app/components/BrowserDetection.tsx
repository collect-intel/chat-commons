"use client";

import { useState, useEffect } from 'react';
import { detectBrowser, getExtensionStoreUrl, getBrowserDisplayName } from '@/app/lib/browser-detection';

export default function BrowserDetection() {
  const [browser, setBrowser] = useState<string>('unknown');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setBrowser(detectBrowser());
    setMounted(true);
  }, []);

  if (!mounted) {
    // Return a placeholder during hydration to avoid mismatch
    return (
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <div className="px-8 py-4 text-white rounded-lg font-semibold text-lg transition-colors text-center extension-button-blue">
          Install Extension
        </div>
      </div>
    );
  }

  const storeUrl = getExtensionStoreUrl(browser);
  const browserName = getBrowserDisplayName(browser);

  if (!storeUrl) {
    return (
      <div className="text-center">
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Chat Commons extension is available for Chrome and Firefox
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href={getExtensionStoreUrl('chrome') || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="px-8 py-4 text-white rounded-lg font-semibold text-lg transition-colors text-center extension-button-blue"
          >
            Install for Chrome
          </a>
          <a
            href={getExtensionStoreUrl('firefox') || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="px-8 py-4 text-white rounded-lg font-semibold text-lg transition-colors text-center extension-button-pink"
          >
            Install for Firefox
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="text-center">
      <a
        href={storeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-block px-8 py-4 text-white rounded-lg font-semibold text-lg transition-colors ${
          browser === 'firefox' ? 'extension-button-pink' : 'extension-button-blue'
        }`}
      >
        Install Chat Commons for {browserName}
      </a>
      <div className="mt-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Or install for:{' '}
          {browser !== 'chrome' && (
            <a
              href={getExtensionStoreUrl('chrome') || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline transition-colors extension-link-blue"
            >
              Chrome
            </a>
          )}
          {browser !== 'chrome' && browser !== 'firefox' && ' • '}
          {browser !== 'firefox' && (
            <a
              href={getExtensionStoreUrl('firefox') || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline transition-colors extension-link-pink"
            >
              Firefox
            </a>
          )}
        </p>
      </div>
    </div>
  );
}
