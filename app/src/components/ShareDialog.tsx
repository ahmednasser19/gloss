import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { downloadFile } from '../lib/exporters';
import { errorMessage, showToast } from '../lib/toast';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface ShareDialogProps {
  label: string; // what the picture says, for people who cannot see it
  fileName: string;
  draw: (canvas: HTMLCanvasElement) => Promise<void>;
  onClosed: () => void;
}

// Shows a picture, ready to send or save.
export function ShareDialog({ label, fileName, draw, onClosed }: ShareDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Made before the button is pressed, because iPhones only allow sharing right after a tap.
  const [file, setFile] = useState<File | null>(null);

  const makeFile = useEffectEvent((blob: Blob) => new File([blob], fileName, { type: blob.type }));
  const drawPicture = useEffectEvent((canvas: HTMLCanvasElement) => draw(canvas));

  useEffect(() => {
    let isCurrent = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawPicture(canvas)
      .then(() =>
        canvas.toBlob(blob => {
          if (blob && isCurrent) setFile(makeFile(blob));
        }, 'image/png'),
      )
      .catch(error => showToast(errorMessage(error)));
    return () => {
      isCurrent = false;
    };
  }, []);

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
    <Dialog title="Share as a picture" onClosed={onClosed}>
      {close => (
        <div className="grid gap-4">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={label}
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
