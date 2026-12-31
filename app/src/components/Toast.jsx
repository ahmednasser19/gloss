import { useStore } from '@tanstack/react-store';
import { useEffect, useState } from 'react';
import { hideToast, toastStore } from '../lib/toast.js';

export function Toast() {
  const toast = useStore(toastStore, value => value);
  const [shown, setShown] = useState(toast);
  if (toast && toast !== shown) setShown(toast); // keep the text while it fades out

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, toast.action ? 7000 : 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const runAction = () => {
    hideToast();
    shown.action.onClick();
  };

  return (
    <div className={toast ? 'toast on' : 'toast'} role="status" aria-live="polite">
      <span>{shown?.message}</span>
      {shown?.action && (
        <button type="button" onClick={runAction}>
          {shown.action.label}
        </button>
      )}
    </div>
  );
}
