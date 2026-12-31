import { useEffect, useRef, useState } from 'react';
import { downloadFile } from '../lib/exporters';
import { drawShareCard } from '../lib/shareCard';
import { errorMessage, showToast } from '../lib/toast';
import type { Highlight, Source } from '../types';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface ShareDialogProps {
  highlight: Highlight;
  source: Source;
  onClosed: () => void;
}

// Shows a highlight as a picture, ready to send or save.
export function ShareDialog({ highlight, source, onClosed }: ShareDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Made before the button is pressed, because iPhones only allow sharing right after a tap.
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawShareCard(canvas, highlight, source)
      .then(() =>
        canvas.toBlob(blob => {
          if (blob && isCurrent) setFile(new File([blob], 'highlight.png', { type: 'image/png' }));
        }, 'image/png'),
      )
      .catch(error => showToast(errorMessage(error)));
    return () => {
      isCurrent = false;
    };
  }, [highlight, source]);

  const canShare = file !== null && Boolean(navigator.canShare?.({ files: [file] }));
  const share = () => {
    if (!file) return;
    navigator.share({ files: [file] }).catch(error => {
      const isCancelled = error instanceof DOMException && error.name === 'AbortError';
      if (!isCancelled) showToast('Sharing did not work. Save the picture instead.');
    });
  };
  const save = () => file && downloadFile(file.name, file, file.type);

  return (
    <Dialog label="Share as a picture" onClosed={onClosed}>
      {close => (
        <div className="grid gap-4">
          <h2 className="text-[19px] font-semibold">Share as a picture</h2>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={highlight.text || highlight.note}
            className="mx-auto max-h-[52vh] max-w-full rounded-2xl"
          />
          <div className="flex flex-wrap justify-end gap-2.5">
            <Button isQuiet onClick={close}>
              Close
            </Button>
            <Button isQuiet={canShare} disabled={!file} onClick={save}>
              Save picture
            </Button>
            {canShare && <Button onClick={share}>Share</Button>}
          </div>
        </div>
      )}
    </Dialog>
  );
}
