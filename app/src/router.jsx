import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import { coverTransition } from './lib/motion.js';
import { LibraryScreen } from './screens/LibraryScreen.jsx';
import { AllScreen, FavouritesScreen, TagScreen } from './screens/ListScreens.jsx';
import { ReviewScreen } from './screens/ReviewScreen.jsx';
import { RootLayout } from './screens/RootLayout.jsx';
import { SourceScreen } from './screens/SourceScreen.jsx';
import { SettingsScreen } from './screens/settings/SettingsScreen.jsx';

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: LibraryScreen,
});

const screens = {
  '/': LibraryScreen,
  '/review': ReviewScreen,
  '/all': AllScreen,
  '/favourites': FavouritesScreen,
  '/tag/$tag': TagScreen,
  '/source/$sourceId': SourceScreen,
  '/settings': SettingsScreen,
};
const routes = Object.entries(screens).map(([path, component]) =>
  createRoute({ getParentRoute: () => rootRoute, path, component }),
);

export const createAppRouter = options =>
  createRouter({
    routeTree: rootRoute.addChildren(routes),
    scrollRestoration: true,
    getScrollRestorationKey: location => location.pathname, // each tab remembers its place
    defaultViewTransition: { types: coverTransition },
    ...options,
  });
