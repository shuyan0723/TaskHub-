import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'taskhub_token';

interface WebStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * 真机（Android/iOS）使用系统安全存储 expo-secure-store；
 * 浏览器预览（Expo Web）没有 SecureStore，退化为 localStorage，仅用于本地调试。
 */
function getWebStorage(): WebStorage | null {
  if (Platform.OS !== 'web') {
    return null;
  }
  const globalObject = globalThis as unknown as { localStorage?: WebStorage };
  return globalObject.localStorage ?? null;
}

let tokenCache: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export async function getToken(): Promise<string | null> {
  if (tokenCache) {
    return tokenCache;
  }
  try {
    const webStorage = getWebStorage();
    tokenCache = webStorage
      ? webStorage.getItem(TOKEN_KEY)
      : await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    tokenCache = null;
  }
  return tokenCache;
}

export async function setToken(token: string): Promise<void> {
  tokenCache = token;
  const webStorage = getWebStorage();
  if (webStorage) {
    webStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  tokenCache = null;
  try {
    const webStorage = getWebStorage();
    if (webStorage) {
      webStorage.removeItem(TOKEN_KEY);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch {
    // 存储里没有 token 或平台不支持时，忽略即可
  }
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized(): void {
  unauthorizedHandler?.();
}
