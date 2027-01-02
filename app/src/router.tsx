import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from '@tanstack/react-router';
import { coverTransition } from './lib/motion';
import { AddScreen } from './screens/AddScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { AllScreen, FavouritesScreen, TagScreen } from './screens/ListScreens';
import { ReviewScreen } from './screens/ReviewScreen';
import { RootLayout } from './screens/RootLayout';
import { SourceScreen } from './screens/SourceScreen';
import { SettingsScreen } from './screens/settings/SettingsScreen';
import { YearScreen } from './screens/YearScreen';

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: LibraryScreen,
});

// Written out one by one, so TypeScript can check every link in the app.
const getParentRoute = () => rootRoute;
const routes = [
  createRoute({ getParentRoute, path: '/', component: LibraryScreen }),
  createRoute({ getParentRoute, path: '/review', component: ReviewScreen }),
  createRoute({ getParentRoute, path: '/add', component: AddScreen }),
  createRoute({ getParentRoute, path: '/all', component: AllScreen }),
  createRoute({ getParentRoute, path: '/favourites', component: FavouritesScreen }),
  createRoute({ getParentRoute, path: '/tag/$tag', component: TagScreen }),
  createRoute({ getParentRoute, path: '/source/$sourceId', component: SourceScreen }),
  createRoute({ getParentRoute, path: '/year', component: YearScreen }),
  createRoute({ getParentRoute, path: '/settings', component: SettingsScreen }),
] as const;
const routeTree = rootRoute.addChildren(routes);

// history: only the tests bring their own.
export const createAppRouter = (options: { history?: RouterHistory } = {}) =>
  createRouter({
    routeTree,
    scrollRestoration: true,
    getScrollRestorationKey: location => location.pathname, // each tab remembers its place
    defaultViewTransition: { types: coverTransition },
    ...options,
  });

export type AppRouter = ReturnType<typeof createAppRouter>;
declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter;
  }
}
