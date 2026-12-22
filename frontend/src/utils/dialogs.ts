import { showConfirmToast, showToast } from './toast';

/**
 * 使用非阻塞的顶部确认提示，避免系统 Alert / window.confirm 弹窗。
 */
export function confirmAction(
  title: string,
  message: string,
  confirmText: string,
  onConfirm: () => void | Promise<void>,
): void {
  showConfirmToast(title, message, confirmText, onConfirm);
}

export function showMessage(title: string, message?: string): void {
  const tone = /失败|错误|权限|无法/.test(title) ? 'error' : 'info';
  showToast(title, message, tone);
}
