import { Store } from '@tanstack/react-store';

export const toastStore = new Store(null);

// action: { label, onClick }, for example Undo.
export function showToast(message, action) {
  toastStore.setState(() => ({ message, action }));
}
export const hideToast = () => toastStore.setState(() => null);

export async function copyText(text, message = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(message);
  } catch {
    showToast('Copying was blocked by the browser');
  }
}
