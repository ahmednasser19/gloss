import { useSyncExternalStore } from 'react';

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    onChange => {
      const media = matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => matchMedia(query).matches,
  );
}

// The same sizes as the phone: classes (see styles/theme.css).
export const useIsPhone = () =>
  useMediaQuery('(max-width: 820px), (max-height: 500px) and (hover: none)');
