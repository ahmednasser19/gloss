import { Store } from '@tanstack/react-store';

// Whether the “Add a highlight” window is open. Several places can open it.
export const addDialogStore = new Store(false);
export const openAddDialog = () => addDialogStore.setState(() => true);
export const closeAddDialog = () => addDialogStore.setState(() => false);
