import { type CSSProperties, useId, useRef, useState } from 'react';
import { joinClasses } from './classes';
import { Icon, type IconName } from './Icon';

const ROOM_BELOW = 130; // the height of a menu with two actions, and a little space

export interface QuickAction {
  icon: IconName;
  label: string;
  isDanger?: boolean;
  onClick: () => void;
}

interface QuickActionsProps {
  label: string;
  actions: QuickAction[];
}

// A three dots button with a small menu. The browser closes the menu on Escape or a click outside.
export function QuickActions({ label, actions }: QuickActionsProps) {
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<CSSProperties>();

  // The menu lies on top of the page, so it is placed next to the button just before it opens.
  const placeMenu = () => {
    const box = buttonRef.current?.getBoundingClientRect();
    if (!box) return;
    const isAbove = box.bottom + ROOM_BELOW > window.innerHeight;
    setPosition({
      left: Math.max(12, box.right + window.scrollX - 200),
      top: (isAbove ? box.top : box.bottom) + window.scrollY,
      translate: isAbove ? '0 -100%' : undefined,
    });
  };

  const run = (action: QuickAction) => {
    buttonRef.current?.focus(); // where the focus returns to when a dialog closes
    action.onClick();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="grid size-9 place-items-center rounded-[10px] text-soft transition duration-200 ease-spring hover:bg-hover hover:text-ink active:scale-95 touch:size-11"
        aria-label={label}
        popoverTarget={menuId}
        onClick={placeMenu}
      >
        <Icon name="dots" />
      </button>
      <div
        id={menuId}
        popover="auto"
        style={position}
        className="absolute inset-auto m-0 w-50 rounded-2xl border border-rim bg-surface p-1.5 text-ink shadow-[0_14px_34px_-12px_#0008]"
      >
        {actions.map(action => (
          <button
            key={action.label}
            type="button"
            className={joinClasses([
              'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 font-medium hover:bg-hover',
              action.isDanger && 'text-danger',
            ])}
            popoverTarget={menuId}
            popoverTargetAction="hide"
            onClick={() => run(action)}
          >
            <Icon name={action.icon} className="size-4.5" />
            {action.label}
          </button>
        ))}
      </div>
    </>
  );
}
