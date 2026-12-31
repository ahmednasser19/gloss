// options: [{ value, label }]
export function SegmentedControl({ options, value, onChange }) {
  return (
    <div className="seg">
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
