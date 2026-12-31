import { AnimatePresence, type PanInfo, useDragControls } from 'motion/react';
import * as m from 'motion/react-m';
import { Dialog as Radix } from 'radix-ui';
import { type ReactNode, useRef, useState } from 'react';
import { useIsPhone } from '../hooks/useMediaQuery';
import { Icon } from './Icon';

const SPRING = { type: 'spring', stiffness: 420, damping: 38 } as const;
const CLOSING_DISTANCE = 110;
const CLOSING_SPEED = 600;

interface DialogProps {
  title: string;
  onClosed: () => void; // runs after the closing animation
  children: (close: () => void) => ReactNode;
}

// A window in the middle of the screen. On phones, a sheet that can be dragged down to close.
export function Dialog({ title, onClosed, children }: DialogProps) {
  const [isOpen, setIsOpen] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const isPhone = useIsPhone();
  const close = () => setIsOpen(false);
  const isSafeToClose = () => !contentRef.current || !hasTypedText(contentRef.current);

  const finishDrag = (_event: unknown, { offset, velocity }: PanInfo) => {
    const isPulledDown = offset.y > CLOSING_DISTANCE || velocity.y > CLOSING_SPEED;
    if (isPulledDown && isSafeToClose()) close();
  };

  const hidden = isPhone ? { y: '100%' } : { opacity: 0, scale: 0.96, y: 14 };
  const shown = isPhone ? { y: 0 } : { opacity: 1, scale: 1, y: 0 };

  return (
    <Radix.Root open={isOpen} onOpenChange={setIsOpen}>
      <AnimatePresence onExitComplete={onClosed}>
        {isOpen && (
          <Radix.Portal key="dialog" forceMount>
            <div data-dialog className="fixed inset-0 z-8 grid place-items-center phone:items-end">
              <m.div
                className="absolute inset-0 bg-[#0c0e16]/45"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
              <Radix.Content
                ref={contentRef}
                forceMount
                asChild
                aria-describedby={undefined}
                // Nothing typed is lost by a tap beside the window.
                onInteractOutside={event => !isSafeToClose() && event.preventDefault()}
                // On phones the keyboard would cover the sheet before it can be read.
                onOpenAutoFocus={event => {
                  if (!isPhone) return;
                  event.preventDefault();
                  contentRef.current?.focus();
                }}
              >
                <m.div
                  className="relative max-h-[88dvh] w-[min(560px,calc(100vw-24px))] overflow-y-auto overscroll-contain rounded-3xl border border-rim bg-surface p-6 text-ink shadow-[0_30px_80px_#0006] outline-none phone:w-full phone:max-w-160 phone:rounded-b-none phone:px-5 phone:pt-3 phone:pb-[calc(20px+env(safe-area-inset-bottom))]"
                  initial={hidden}
                  animate={shown}
                  exit={hidden}
                  transition={SPRING}
                  drag={isPhone ? 'y' : false}
                  dragControls={dragControls}
                  dragListener={false} // only the top part drags, so the rest can scroll
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0, bottom: 1 }}
                  onDragEnd={finishDrag}
                >
                  <div
                    className="mb-4 phone:touch-none"
                    onPointerDown={event => isPhone && dragControls.start(event)}
                  >
                    <div className="mx-auto mb-3 hidden h-1.25 w-10 rounded-full bg-line phone:block" />
                    <div className="flex items-start justify-between gap-4">
                      <Radix.Title
                        dir="auto"
                        className="pt-1 text-xl leading-tight font-semibold wrap-anywhere"
                      >
                        {title}
                      </Radix.Title>
                      <Radix.Close
                        aria-label="Close"
                        className="-me-1.5 grid size-9 flex-none place-items-center rounded-full bg-hover text-soft hover:text-ink"
                        onPointerDown={event => event.stopPropagation()}
                      >
                        <Icon name="close" className="size-4.5" />
                      </Radix.Close>
                    </div>
                  </div>
                  {children(close)}
                </m.div>
              </Radix.Content>
            </div>
          </Radix.Portal>
        )}
      </AnimatePresence>
    </Radix.Root>
  );
}

const hasTypedText = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')].some(
    field => field.type !== 'search' && field.value !== field.defaultValue,
  );
