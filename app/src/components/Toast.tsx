import { useStore } from '@tanstack/react-store';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { useEffect } from 'react';
import { hideToast, toastStore } from '../lib/toast';

export function Toast() {
  const toast = useStore(toastStore, value => value);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, toast.action ? 7000 : 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(26px+env(safe-area-inset-bottom))] z-9 grid justify-items-center phone:bottom-[calc(94px+env(safe-area-inset-bottom))]"
    >
      <AnimatePresence>
        {toast && (
          <m.div
            key={toast.message}
            className="pointer-events-auto col-start-1 row-start-1 flex gap-4 rounded-2xl bg-ink px-4 py-2.75 text-surface shadow-[0_12px_34px_-10px_#0007]"
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 480, damping: 34 }}
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => {
                  hideToast();
                  toast.action?.onClick();
                }}
              >
                {toast.action.label}
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
