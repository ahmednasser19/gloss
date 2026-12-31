import { COLORS } from '../lib/text.js';

export function ColorPicker({ value, onChange }) {
  return (
    <fieldset className="dots" aria-label="Colour">
      {COLORS.map(color => (
        <button
          key={color}
          type="button"
          className={color}
          aria-label={color}
          aria-pressed={color === value}
          onClick={() => onChange(color)}
        />
      ))}
    </fieldset>
  );
}
