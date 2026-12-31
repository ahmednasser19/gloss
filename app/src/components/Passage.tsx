import type { ReactNode } from 'react';
import type { Color } from '../lib/text';
import { TINTS } from './classes';

interface PassageProps {
  color: Color;
  className: string;
  children: ReactNode;
}

// The highlighted text itself.
export function Passage({ color, className, children }: PassageProps) {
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
