import { type MouseEvent, type ReactNode, useEffect, useRef } from 'react';

interface DialogProps {
  label: string;
  onClosed: () => void; // runs after the closing animation
  children: (close: () => void) => ReactNode;
}

export function Dialog({ label, onClosed, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const finishClosing = async () => {
    const animations = ref.current?.getAnimations?.() ?? [];
    await Promise.allSettled(animations.map(animation => animation.finished));
    onClosed();
  };

  // A click outside closes the dialog, unless something was typed.
  const closeFromOutside = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget && !hasTypedText(event.currentTarget)) close();
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape already closes a dialog.
    <dialog
      ref={ref}
      aria-label={label}
      onClose={finishClosing}
      onClick={closeFromOutside}
      className="dialog-motion m-auto w-[min(560px,calc(100vw-24px))] rounded-3xl border border-rim bg-glass-strong p-6 text-ink shadow-[0_30px_80px_#0006] backdrop-blur-[26px] backdrop:bg-[#0c0e16]/40 backdrop:backdrop-blur-[5px] touch:bg-surface touch:backdrop-blur-none touch:backdrop:backdrop-blur-none"
    >
      {children(close)}
    </dialog>
  );
}

const hasTypedText = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')].some(
    field => field.value !== field.defaultValue,
  );
