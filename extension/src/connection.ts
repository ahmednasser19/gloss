import type { Connection } from './types';

// Reads the code made in Gloss > Settings. Returns null when it is incomplete or not https.
export function parseConnection(code: string): Connection | null {
  try {
    const { u, k, c } = JSON.parse(atob(code.trim().replace(/^gloss_/, '')));
    const isComplete = [u, k, c].every(value => typeof value === 'string' && value !== '');
    return isComplete && new URL(u).protocol === 'https:' ? { u, k, c } : null;
  } catch {
    return null;
  }
}
