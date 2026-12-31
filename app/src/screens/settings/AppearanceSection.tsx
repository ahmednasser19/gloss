import { useState } from 'react';
import { SegmentedControl } from '../../components/SegmentedControl';
import { applyTheme, getPreference, setPreference } from '../../lib/preferences';
import { ButtonRow, Section } from './Section';

const THEMES = [
  { value: '', label: 'Match device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function AppearanceSection() {
  const [theme, setTheme] = useState(getPreference('theme') || '');
  const changeTheme = (next: string) => {
    setTheme(next);
    setPreference('theme', next);
    applyTheme(next);
  };
  return (
    <Section title="Appearance">
      <ButtonRow>
        <SegmentedControl options={THEMES} value={theme} onChange={changeTheme} />
      </ButtonRow>
    </Section>
  );
}
