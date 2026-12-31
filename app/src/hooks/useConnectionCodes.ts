import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCode, deleteCode, listCodes } from '../lib/sync.js';
import { showToast } from '../lib/toast.js';
import { useAccountEmail } from './useAccount.js';

const showError = error => showToast(error.message);

function useCodesKey() {
  return ['connection-codes', useAccountEmail()];
}

// The extensions and shortcuts that may save to this account.
export function useConnectionCodes() {
  const queryKey = useCodesKey();
  return useQuery({ queryKey, queryFn: listCodes, enabled: Boolean(queryKey[1]) });
}

export function useCreateCode() {
  const queryClient = useQueryClient();
  const queryKey = useCodesKey();
  return useMutation({
    mutationFn: createCode,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: showError,
  });
}

export function useDeleteCode() {
  const queryClient = useQueryClient();
  const queryKey = useCodesKey();
  return useMutation({
    mutationFn: deleteCode,
    onSuccess: () => {
      showToast('Disconnected');
      return queryClient.invalidateQueries({ queryKey });
    },
    onError: showError,
  });
}
