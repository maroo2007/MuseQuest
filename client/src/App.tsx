import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { RouteError } from './pages/RouteError';
import { SiteLayout, StaffLayout, AdminLayout, StaffIndex } from './app/Layouts';
import { PublicOnly, RequireAuth, RequireRole } from './app/guards';
import { LoadingBlock } from './components/States';

const Home = lazy(() => import('./pages/Home'));
const SignIn = lazy(() => import('./pages/SignIn'));
const SignUp = lazy(() => import('./pages/SignUp'));
const Museums = lazy(() => import('./pages/Museums'));
const MuseumPage = lazy(() => import('./pages/MuseumPage'));
const NotFound = lazy(() => import('./pages/NotFound'));
const MyQuests = lazy(() => import('./pages/visitor/MyQuests'));
const Trail = lazy(() => import('./pages/visitor/Trail'));
const Riddle = lazy(() => import('./pages/visitor/Riddle'));
const Scan = lazy(() => import('./pages/visitor/Scan'));
const Overview = lazy(() => import('./pages/staff/Overview'));
const Activity = lazy(() => import('./pages/staff/Activity'));
const Artifacts = lazy(() => import('./pages/staff/Artifacts'));
const Quests = lazy(() => import('./pages/staff/Quests'));
const Reports = lazy(() => import('./pages/staff/Reports'));
const Platform = lazy(() => import('./pages/admin/Platform'));
const Users = lazy(() => import('./pages/admin/Users'));
const MuseumsAdmin = lazy(() => import('./pages/admin/MuseumsAdmin'));

const page = (el: ReactNode) => (
  <Suspense
    fallback={
      <div className="wrap page-pad">
        <LoadingBlock lines={5} label="Loading page" />
      </div>
    }
  >
    {el}
  </Suspense>
);

const visitor = (el: ReactNode) => (
  <RequireAuth>
    <RequireRole roles={['VISITOR']}>{page(el)}</RequireRole>
  </RequireAuth>
);

export const routes = [
  {
    element: <SiteLayout />,
    // anything a page throws while rendering lands here instead of the router's default screen
    errorElement: <RouteError />,
    children: [
      { path: '/', element: page(<Home />) },
      { path: '/signin', element: <PublicOnly>{page(<SignIn />)}</PublicOnly> },
      { path: '/signup', element: <PublicOnly>{page(<SignUp />)}</PublicOnly> },
      { path: '/museums', element: page(<Museums />) },
      { path: '/museums/:slug', element: page(<MuseumPage />) },
      { path: '/me', element: visitor(<MyQuests />) },
      { path: '/me/quests/:questId', element: visitor(<Trail />) },
      { path: '/me/quests/:questId/steps/:stepId', element: visitor(<Riddle />) },
      // printed beside each artifact as a QR code
      { path: '/scan/:artifactId', element: visitor(<Scan />) },
      {
        path: '/staff',
        element: (
          <RequireAuth>
            <RequireRole roles={['CURATOR', 'SUPER_ADMIN']}>
              <StaffIndex />
            </RequireRole>
          </RequireAuth>
        ),
      },
      {
        path: '/staff/:museumId',
        element: (
          <RequireAuth>
            <RequireRole roles={['CURATOR', 'SUPER_ADMIN']}>
              <StaffLayout />
            </RequireRole>
          </RequireAuth>
        ),
        children: [
          { index: true, element: page(<Overview />) },
          { path: 'activity', element: page(<Activity />) },
          { path: 'artifacts', element: page(<Artifacts />) },
          { path: 'quests', element: page(<Quests />) },
          { path: 'reports', element: page(<Reports />) },
        ],
      },
      {
        path: '/admin',
        element: (
          <RequireAuth>
            <RequireRole roles={['SUPER_ADMIN']}>
              <AdminLayout />
            </RequireRole>
          </RequireAuth>
        ),
        children: [
          { index: true, element: page(<Platform />) },
          { path: 'users', element: page(<Users />) },
          { path: 'museums', element: page(<MuseumsAdmin />) },
        ],
      },
      { path: '*', element: page(<NotFound />) },
    ],
  },
];

const router = createBrowserRouter(routes);

export default function App() {
  return <RouterProvider router={router} />;
}
