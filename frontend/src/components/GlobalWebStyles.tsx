import { useEffect } from 'react';
import { Platform } from 'react-native';

import { WEB_GLOBAL_CSS } from '@/webStyles';

const STYLE_ID = 'bookhub-web-global-styles';

/** Inject the web-only global stylesheet once after the app boots. */
export function GlobalWebStyles() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = WEB_GLOBAL_CSS;
    document.head.appendChild(style);
  }, []);

  return null;
}
