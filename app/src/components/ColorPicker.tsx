import { COLORS, type Color } from '../lib/text';
import { TINTS } from './classes';

interface ColorPickerProps {
  value: Color | null; // null: the ticked highlights have different colours
  onChange: (color: Color) => void;
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <fieldset className="flex items-center gap-0.5" aria-label="Colour">
      {COLORS.map(color => (
        <button
          key={color}
          type="button"
          className={`group grid h-9 w-7.5 place-items-center touch:size-11 ${TINTS[color]}`}
          aria-label={color}
          aria-pressed={color === value}
          onClick={() => onChange(color)}
        >
          <span className="size-4.75 rounded-full bg-(--tint) bg-[radial-gradient(circle_at_35%_25%,#ffffffd9,#fff0_45%)] ring-ink ring-offset-2 ring-offset-surface transition duration-200 ease-spring group-hover:scale-118 group-aria-pressed:ring-2" />
        </button>
      ))}
    </fieldset>
  );
}
