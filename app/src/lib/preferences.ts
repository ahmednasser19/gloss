// Small settings that belong to this device only.
type PreferenceName = 'color' | 'pictures' | 'review' | 'reviewMode' | 'theme';

export function getPreference(name: PreferenceName) {
  try {
    return localStorage.getItem(`gloss-${name}`);
  } catch {
    return null;
  }
}

export function setPreference(name: PreferenceName, value: string) {
  try {
    localStorage.setItem(`gloss-${name}`, value);
  } catch {
    // Private windows may block storage. The setting then lasts until the page closes.
  }
}

export function applyTheme(theme: string | null) {
  if (theme) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
}
