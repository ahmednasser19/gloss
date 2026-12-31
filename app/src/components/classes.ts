import type { Color } from '../lib/text';

// Class lists used by more than one component.
const button =
  'inline-flex min-h-10.5 items-center justify-center gap-2 rounded-xl px-4.5 font-semibold transition duration-200 ease-spring not-disabled:hover:-translate-y-0.5 not-disabled:active:translate-y-0 not-disabled:active:scale-96 disabled:opacity-50 touch:min-h-11';

export const primaryButton = `${button} glossy text-on-accent hover:brightness-106`;
export const dangerButton = `${button} bg-danger text-page hover:brightness-106`;
export const quietButton = `${button} glass-raised text-ink`;

export const chip =
  'flex-none rounded-xl border border-rim bg-glass-strong px-3.25 py-2 font-medium aria-pressed:border-accent aria-pressed:text-accent touch:min-h-11';

export const textLink =
  'inline-flex min-h-7.5 items-center gap-1.5 font-semibold text-accent hover:underline touch:min-h-11';

export const field =
  'w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base leading-normal font-normal focus:outline-2 focus:-outline-offset-1 focus:outline-accent';
// Add a min-h-* class wherever you use this.
export const textArea = `${field} field-sizing-content max-h-[50vh] resize-y`;

export const TINTS: Record<Color, string> = {
  yellow: 'tint-yellow',
  pink: 'tint-pink',
  blue: 'tint-blue',
  green: 'tint-green',
  orange: 'tint-orange',
};

export const iconButton =
  'grid size-9 flex-none place-items-center rounded-[10px] text-soft transition duration-200 ease-spring hover:bg-hover hover:text-ink active:scale-95 aria-pressed:text-accent aria-pressed:[&_svg]:fill-current touch:size-11';
