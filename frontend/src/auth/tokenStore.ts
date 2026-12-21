import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'taskhub_token';

let tokenCache: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export async function getToken(): Promise<string | null> {
  if (tokenCache) {
    return tokenCache;
  }
  try {
    tokenCache = await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    tokenCache = null;
  }
  return tokenCache;
}

export async function setToken(token: string): Promise<void> {
  tokenCache = token;
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  tokenCache = null;
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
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
