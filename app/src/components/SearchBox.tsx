import { Icon } from './Icon';

export const SEARCH_ID = 'search';

interface SearchBoxProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchBox({ label, value, onChange }: SearchBoxProps) {
  return (
    <label className="glass flex h-10.5 w-65 items-center gap-2 rounded-[13px] px-3 text-soft focus-within:ring-2 focus-within:ring-accent phone:w-full touch:h-11.5">
      <Icon name="search" />
      <input
        id={SEARCH_ID}
        type="search"
        className="size-full text-ink outline-none touch:text-base"
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={label}
        aria-label={label}
        autoComplete="off"
      />
    </label>
  );
}
