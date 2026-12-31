import { TINTS } from './classes.js';

// The highlighted text itself.
export function Passage({ color, className, children }) {
  return (
    <blockquote dir="auto" className={`font-read whitespace-pre-line wrap-anywhere ${className}`}>
      <mark
        className={`-mx-[0.22em] rounded-sm bg-(--mark) box-decoration-clone px-[0.22em] py-[0.13em] text-inherit ${TINTS[color]}`}
      >
        {children}
      </mark>
    </blockquote>
  );
}
