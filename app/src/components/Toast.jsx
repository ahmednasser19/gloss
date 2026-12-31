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
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-[calc(26px+env(safe-area-inset-bottom))] left-1/2 z-9 flex w-max max-w-[calc(100vw-32px)] -translate-x-1/2 gap-4 rounded-2xl bg-ink bg-linear-to-b from-white/15 to-transparent px-4 py-2.75 text-surface shadow-[0_12px_34px_-10px_#0007] transition duration-300 ease-spring phone:bottom-[calc(94px+env(safe-area-inset-bottom))] ${
        toast ? '' : 'pointer-events-none translate-y-6 scale-95 opacity-0'
      }`}
    >
      <span>{shown?.message}</span>
      {shown?.action && (
        <button type="button" className="font-semibold underline" onClick={runAction}>
          {shown.action.label}
        </button>
      )}
    </div>
  );
}
