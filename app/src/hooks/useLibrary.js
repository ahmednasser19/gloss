import { useStore } from '@tanstack/react-store';
import { libraryStore } from '../lib/library.js';

export const useLibrary = () => useStore(libraryStore, library => library);
