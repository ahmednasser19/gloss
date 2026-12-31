import { useRef } from 'react';
import { Button } from './Button';
import { dangerButton } from './classes';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClosed: () => void;
}

export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  onConfirm,
  onClosed,
}: ConfirmDialogProps) {
  const isConfirmed = useRef(false);

  // Waits for the closing animation, because confirming may remove what the dialog belongs to.
  const finish = () => {
    onClosed();
    if (isConfirmed.current) onConfirm();
  };

  return (
    <Dialog title={title} onClosed={finish}>
      {close => (
        <>
          <p className="text-soft">{text}</p>
          <div className="mt-6 flex justify-end gap-2.5">
            <Button isQuiet onClick={close}>
              Cancel
            </Button>
            <button
              type="button"
              className={dangerButton}
              onClick={() => {
                isConfirmed.current = true;
                close();
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
