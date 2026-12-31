import { useCallback, useState } from 'react';

const STEP = 40;

// Shows a long list a part at a time. Attach endRef to an element after the last item.
export function useGrowingCount() {
  const [count, setCount] = useState(STEP);
  const endRef = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) setCount(current => current + STEP);
      },
      { rootMargin: '900px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { count, endRef };
}
