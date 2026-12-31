import type { ComponentProps } from 'react';

// Your note, with a small line that ties it to the passage above.
export function Note({ children, className = '', ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={`flex gap-2.5 whitespace-pre-line wrap-anywhere before:ms-0.75 before:h-3 before:w-3.5 before:flex-none before:rounded-bl-sm before:border-b-[1.5px] before:border-l-[1.5px] before:border-soft ${className}`}
      {...props}
    >
      <span dir="auto">{children}</span>
    </div>
  );
}
