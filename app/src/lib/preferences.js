// Small settings that belong to this device only.
export function getPreference(name) {
  try {
    return localStorage.getItem(`gloss-${name}`);
  } catch {
    return null;
  }
}

export function setPreference(name, value) {
  try {
    localStorage.setItem(`gloss-${name}`, value);
  } catch {
    // Private windows may block storage. The setting then lasts until the page closes.
  }
}

export function applyTheme(theme) {
  if (theme) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
}
