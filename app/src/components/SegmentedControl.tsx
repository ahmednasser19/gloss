import * as m from 'motion/react-m';
import { useId } from 'react';

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

// A few choices next to each other. The highlight slides to the chosen one.
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const pillId = useId();
  return (
    <div className="glass flex rounded-[13px] p-0.75 phone:w-full">
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          className="relative rounded-[10px] px-3.25 py-1.75 font-medium text-soft transition-colors aria-pressed:text-ink phone:flex-1 phone:px-1 touch:min-h-11"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.value === value && (
            <m.span
              layoutId={pillId}
              className="absolute inset-0 rounded-[10px] bg-surface shadow-[0_2px_7px_-2px_var(--shade)]"
              transition={{ type: 'spring', stiffness: 500, damping: 40 }}
            />
          )}
          <span className="relative">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
