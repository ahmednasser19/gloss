import { Store } from '@tanstack/react-store';

export interface ToastAction {
  label: string; // for example Undo
  onClick: () => void;
}
export interface ToastContent {
  message: string;
  action?: ToastAction;
}

export const toastStore = new Store<ToastContent | null>(null);

export function showToast(message: string, action?: ToastAction) {
  toastStore.setState(() => ({ message, action }));
}
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong';

export const hideToast = () => toastStore.setState(() => null);

export async function copyText(text: string, message = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    showToast('Copying was blocked by the browser');
  }
}
