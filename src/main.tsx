import { render } from 'solid-js/web';
import {
  RouterProvider,
  createRouter,
  createRoute,
  createRootRoute,
  Outlet,
  redirect,
} from '@tanstack/solid-router';
import './styles.css';
import { registerSW } from './sw-register';
import BoardPage from './pages/Board';
import TaskDetailModal from './pages/TaskDetail';
import ColumnsModal from './pages/Columns';
import { getOrCreateDefaultBoardId } from './store/boardStorage';

registerSW();

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    const boardId = getOrCreateDefaultBoardId();
    throw redirect({ to: '/$boardId', params: { boardId } });
  },
  component: () => null,
});

const boardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$boardId',
  component: BoardPage,
});

const taskDetailRoute = createRoute({
  getParentRoute: () => boardRoute,
  path: '/task/$taskId',
  component: TaskDetailModal,
});

const columnsRoute = createRoute({
  getParentRoute: () => boardRoute,
  path: '/columns',
  component: ColumnsModal,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  boardRoute.addChildren([taskDetailRoute, columnsRoute]),
]);

const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

declare module '@tanstack/solid-router' {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById('app')!;

if (!rootElement.innerHTML) {
  render(() => <RouterProvider router={router} />, rootElement);
}
