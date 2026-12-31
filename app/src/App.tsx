import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { LazyMotion, MotionConfig } from 'motion/react';
import { useState } from 'react';
import type { AppRouter } from './router';

// Loaded just after the app opens, so that opening it stays fast.
const loadFeatures = () => import('./lib/motionFeatures').then(module => module.default);

export function App({ router }: { router: AppRouter }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <LazyMotion features={loadFeatures} strict>
        <MotionConfig reducedMotion="user">
          <RouterProvider router={router} />
        </MotionConfig>
      </LazyMotion>
    </QueryClientProvider>
  );
}
