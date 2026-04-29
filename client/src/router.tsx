import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { useAuth } from './hooks/useAuth';
import { AppShell } from './components/layout/AppShell';
import { Spinner } from './components/ui/Spinner';

// ── Lazy page imports ─────────────────────────────────────────────────────────
const LoginPage        = lazy(() => import('./pages/auth/LoginPage'));
const SignupPage       = lazy(() => import('./pages/auth/SignupPage'));
const AuthCallbackPage = lazy(() => import('./pages/auth/AuthCallbackPage'));
const OnboardingPage   = lazy(() => import('./pages/OnboardingPage'));
const DashboardPage    = lazy(() => import('./pages/DashboardPage'));
const NewProjectPage   = lazy(() => import('./pages/NewProjectPage'));
const ProjectPage      = lazy(() => import('./pages/ProjectPage'));
const SettingsPage     = lazy(() => import('./pages/SettingsPage'));
const DemoPage         = lazy(() => import('./pages/DemoPage'));
const PrivacyPage      = lazy(() => import('./pages/PrivacyPage'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-surface-0">
      <Spinner size="lg" />
    </div>
  );
}

/** Redirects unauthenticated users to /login. Redirects un-onboarded users to /onboard. */
function ProtectedRoute() {
  const { isLoading, isAuthenticated, isOnboarded } = useAuth();

  if (isLoading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isOnboarded) return <Navigate to="/onboard" replace />;

  return (
    <AppShell>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </AppShell>
  );
}

/** Redirects already-authenticated users away from auth pages. */
function AuthRoute() {
  const { isLoading, isAuthenticated, isOnboarded } = useAuth();

  if (isLoading) return <PageLoader />;
  if (isAuthenticated) {
    return <Navigate to={isOnboarded ? '/dashboard' : '/onboard'} replace />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  // Public
  {
    path: '/demo',
    element: <Suspense fallback={<PageLoader />}><DemoPage /></Suspense>,
  },
  {
    path: '/privacy',
    element: <Suspense fallback={<PageLoader />}><PrivacyPage /></Suspense>,
  },
  {
    path: '/auth/callback',
    element: <Suspense fallback={<PageLoader />}><AuthCallbackPage /></Suspense>,
  },

  // Auth pages (redirect out if already logged in)
  {
    element: <AuthRoute />,
    children: [
      { path: '/login',  element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
    ],
  },

  // Onboarding (authenticated but not yet onboarded)
  {
    path: '/onboard',
    element: <Suspense fallback={<PageLoader />}><OnboardingPage /></Suspense>,
  },

  // App (authenticated + onboarded)
  {
    element: <ProtectedRoute />,
    children: [
      { path: '/',              element: <Navigate to="/dashboard" replace /> },
      { path: '/dashboard',     element: <DashboardPage /> },
      { path: '/projects/new',  element: <NewProjectPage /> },
      { path: '/projects/:id',  element: <ProjectPage /> },
      { path: '/settings',      element: <SettingsPage /> },
    ],
  },

  // Fallback
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);
