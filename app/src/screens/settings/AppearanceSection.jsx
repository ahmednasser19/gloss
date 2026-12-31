import { useState } from 'react';
import { SegmentedControl } from '../../components/SegmentedControl.jsx';
import { applyTheme, getPreference, setPreference } from '../../lib/preferences.js';

const THEMES = [
  { value: '', label: 'Match device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function AppearanceSection() {
  const [theme, setTheme] = useState(getPreference('theme') || '');
  const changeTheme = next => {
    setTheme(next);
    setPreference('theme', next);
    applyTheme(next);
  };
  return (
    <section>
      <h2>Appearance</h2>
      <div className="row">
        <SegmentedControl options={THEMES} value={theme} onChange={changeTheme} />
      </div>
    </section>
  );
}
