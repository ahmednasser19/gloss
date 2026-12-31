import { useStore } from '@tanstack/react-store';
import { accountStore } from '../lib/account.js';

// The signed-in email, or undefined.
export const useAccountEmail = () => useStore(accountStore, account => account.session?.email);
