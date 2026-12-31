import { DropdownMenu } from 'radix-ui';
import { cn } from '../lib/cn';
import { iconButton } from './classes';
import { Icon, type IconName } from './Icon';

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

// The chosen action may have opened a form. Then the cursor stays there.
const keepNewFocus = (event: Event) => {
  if (document.activeElement !== document.body) event.preventDefault();
};

// A three dots button with a small menu.
export function QuickActions({ label, actions }: QuickActionsProps) {
  return (
    // Not modal: the modal version adds a <style> to the page, which our security rules refuse.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={cn(iconButton, 'data-[state=open]:bg-hover')}
        aria-label={label}
      >
        <Icon name="dots" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          collisionPadding={12}
          onCloseAutoFocus={keepNewFocus}
          className="menu-motion z-7 min-w-54 origin-(--radix-dropdown-menu-content-transform-origin) rounded-2xl border border-rim bg-surface p-1.5 text-ink shadow-[0_14px_34px_-12px_#0008]"
        >
          {actions.map(action => (
            <DropdownMenu.Item
              key={action.label}
              className={cn(
                'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 font-medium outline-none select-none data-highlighted:bg-hover',
                action.isDanger && 'text-danger',
              )}
              onSelect={action.onClick}
            >
              <Icon name={action.icon} className="size-4.5" />
              {action.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
