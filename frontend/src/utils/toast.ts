export type ToastTone = 'info' | 'error';

export interface ToastPayload {
  id: number;
  title: string;
  message?: string;
  tone: ToastTone;
  duration: number;
}

type ToastListener = (payload: ToastPayload | null) => void;

const listeners = new Set<ToastListener>();
let current: ToastPayload | null = null;
let sequence = 0;

function emit(): void {
  listeners.forEach((listener) => listener(current));
}

export function showToast(
  title: string,
  message?: string,
  tone: ToastTone = 'info',
): void {
  current = {
    id: ++sequence,
    title,
    message,
    tone,
    duration: tone === 'error' ? 3200 : 2200,
  };
  emit();
}

export function dismissToast(): void {
  if (!current) {
    return;
  }
  current = null;
  emit();
}

export function subscribeToast(listener: ToastListener): () => void {
  listeners.add(listener);
  listener(current);
  return () => {
    listeners.delete(listener);
  };
}
