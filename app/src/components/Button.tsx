import type { ComponentProps } from 'react';
import { primaryButton, quietButton } from './classes';

interface ButtonProps extends Omit<ComponentProps<'button'>, 'className'> {
  isQuiet?: boolean;
}

export function Button({ isQuiet = false, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={isQuiet ? quietButton : primaryButton} {...props} />;
}
