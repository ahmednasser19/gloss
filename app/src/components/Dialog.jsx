import { useEffect, useRef } from 'react';

// children: a function that receives close(). onClosed runs after the closing animation.
export function Dialog({ label, onClosed, children }) {
  const ref = useRef(null);
  const close = () => ref.current.close();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  const finishClosing = async () => {
    const animations = ref.current.getAnimations?.() ?? [];
    await Promise.allSettled(animations.map(animation => animation.finished));
    onClosed();
  };

  // A click outside closes the dialog, unless something was typed.
  const closeFromOutside = event => {
    if (event.target === ref.current && !hasTypedText(ref.current)) close();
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

const hasTypedText = dialog =>
  [...dialog.querySelectorAll('input, textarea')].some(field => field.value !== field.defaultValue);
