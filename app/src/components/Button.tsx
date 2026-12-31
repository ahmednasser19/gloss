import { primaryButton, quietButton } from './classes.js';

export function Button({ isQuiet = false, type = 'button', ...props }) {
  return <button type={type} className={isQuiet ? quietButton : primaryButton} {...props} />;
}
