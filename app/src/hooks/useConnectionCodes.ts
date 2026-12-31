import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCode, deleteCode, listCodes } from '../lib/sync';
import { errorMessage, showToast } from '../lib/toast';
import { useAccountEmail } from './useAccount';

const CHECK_EVERY = 4000;

const showError = (error: unknown) => showToast(errorMessage(error));

function useCodesKey() {
  return ['connection-codes', useAccountEmail()];
}

// The extensions and shortcuts that may save to this account.
// isWaiting: keep looking, for example until a new one is used for the first time.
export function useConnectionCodes({ isWaiting = false } = {}) {
  const queryKey = useCodesKey();
  return useQuery({
    queryKey,
    queryFn: listCodes,
    enabled: Boolean(queryKey[1]),
    refetchInterval: isWaiting && CHECK_EVERY,
  });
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
