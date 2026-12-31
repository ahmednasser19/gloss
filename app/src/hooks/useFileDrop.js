import { useEffect } from 'react';

// Accepts files dropped anywhere on the page.
export function useFileDrop(onDrop) {
  useEffect(() => {
    const hasFiles = event => event.dataTransfer?.types.includes('Files');
    const allow = event => {
      if (hasFiles(event)) event.preventDefault();
    };
    const drop = event => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      onDrop([...event.dataTransfer.files]);
    };
    document.addEventListener('dragover', allow);
    document.addEventListener('drop', drop);
    return () => {
      document.removeEventListener('dragover', allow);
      document.removeEventListener('drop', drop);
    };
  }, [onDrop]);
}
