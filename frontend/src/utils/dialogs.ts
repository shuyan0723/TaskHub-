import { Alert, Platform } from 'react-native';

interface WebWindow {
  confirm?: (message: string) => boolean;
  alert?: (message: string) => void;
}

function getWebWindow(): WebWindow | null {
  if (Platform.OS !== 'web') {
    return null;
  }
  return globalThis as unknown as WebWindow;
}

/**
 * 跨平台确认框：原生用 Alert.alert，浏览器预览用 window.confirm。
 * （react-native-web 的 Alert.alert 是空实现，网页上不会弹框）
 */
export function confirmAction(
  title: string,
  message: string,
  confirmText: string,
  onConfirm: () => void | Promise<void>,
): void {
  const webWindow = getWebWindow();
  if (webWindow) {
    if (webWindow.confirm?.(`${title}\n\n${message}`)) {
      void onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: '取消', style: 'cancel' },
    {
      text: confirmText,
      style: 'destructive',
      onPress: () => {
        void onConfirm();
      },
    },
  ]);
}

export function showMessage(title: string, message?: string): void {
  const webWindow = getWebWindow();
  if (webWindow) {
    webWindow.alert?.(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}
