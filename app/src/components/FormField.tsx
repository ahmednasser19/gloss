// A label above its input.
export function FormField({ label, children }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as children.
    <label className="grid gap-1.25 text-sm font-semibold">
      {label}
      {children}
    </label>
  );
}
