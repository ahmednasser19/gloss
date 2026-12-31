import { useStore } from '@tanstack/react-store';
import { libraryStore } from '../lib/library';

export const useLibrary = () => useStore(libraryStore, library => library);
