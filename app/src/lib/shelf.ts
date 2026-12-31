import { Store } from '@tanstack/react-store';
import type { SourceKind } from '../types';

export type KindFilter = 'all' | SourceKind;

// What the library shows. Kept here, so it is still the same after opening a book and going back.
export const shelfStore = new Store<{ kind: KindFilter; collection: string }>({
  kind: 'all',
  collection: '',
});
export const setShelf = (patch: Partial<typeof shelfStore.state>) =>
  shelfStore.setState(shelf => ({ ...shelf, ...patch }));
