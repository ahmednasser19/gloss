import { useEffect, useEffectEvent } from 'react';

const isTyping = target => Boolean(target.closest?.('input, textarea, select, dialog'));

// shortcuts: { key: action }. Ignored while typing or in a dialog.
export function useShortcuts(shortcuts) {
  const onKeyDown = useEffectEvent(event => {
    if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
    const action = shortcuts[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  });

  useEffect(() => {
    const listener = event => onKeyDown(event);
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, []);
}
