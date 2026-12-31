import { editSource, libraryStore } from './library';
import { getPreference, setPreference } from './preferences';
import { ApiError } from './supabase';
import { callServer, syncStore } from './sync';
import { safeUrl } from './text';

// Finds pictures for articles that arrived without one, for example from the iPhone.

let isLooking = false;

// Articles this device already asked about, so a site without a picture is asked only once.
function readTried(): string[] {
  try {
    const tried = JSON.parse(getPreference('pictures') ?? '[]');
    return Array.isArray(tried) ? tried : [];
  } catch {
    return [];
  }
}

export async function findMissingPictures() {
  if (isLooking) return;
  isLooking = true;
  try {
    const tried = new Set(readTried());
    const missing = libraryStore.state.sources.filter(
      ({ id, kind, url, cover }) => kind === 'article' && !cover && safeUrl(url) && !tried.has(id),
    );
    for (const { id, url } of missing) {
      const { cover } = await callServer<{ cover: string }>({ action: 'picture', url });
      const hasCover = libraryStore.state.sourceById.get(id)?.cover;
      if (safeUrl(cover) && !hasCover) await editSource(id, { cover });
      tried.add(id);
      setPreference('pictures', JSON.stringify([...tried]));
    }
  } catch (error) {
    // Pictures are an extra: without a connection or the server function, try again another time.
    if (!(error instanceof ApiError || error instanceof TypeError)) console.warn(error);
  } finally {
    isLooking = false;
  }
}

export const startPictures = () =>
  syncStore.subscribe(({ status }) => {
    if (status === 'ok') findMissingPictures();
  });
