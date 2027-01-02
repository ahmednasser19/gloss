import { askBackground } from '../messages';
import { importBooks } from './importBooks';

// Runs in an invisible page (kindleDaily.html), because the background script cannot read HTML.
// background/kindle.ts opens it once a day, and closes it after kindleDone.

const site = new URLSearchParams(location.search).get('site') ?? '';

importBooks({ site }).then(
  () => askBackground('kindleDone', { error: '' }),
  error => askBackground('kindleDone', { error: String(error?.message ?? error) }),
);
