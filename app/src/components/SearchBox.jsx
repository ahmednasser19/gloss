import { Icon } from './Icon.jsx';

export const SEARCH_ID = 'search';

export function SearchBox({ label, value, onChange }) {
  return (
    <label className="search">
      <Icon name="search" />
      <input
        id={SEARCH_ID}
        type="search"
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={label}
        aria-label={label}
        autoComplete="off"
      />
    </label>
  );
}
