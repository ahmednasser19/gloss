interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div className="glass flex rounded-[13px] p-0.75 phone:w-full">
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          className="rounded-[10px] px-3.25 py-1.75 font-medium text-soft transition duration-200 ease-spring active:scale-95 aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-[0_2px_7px_-2px_var(--shade)] phone:flex-1 phone:px-1 touch:min-h-11"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
