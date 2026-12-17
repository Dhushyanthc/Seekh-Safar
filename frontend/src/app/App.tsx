import { lazy, Suspense } from 'react';
import ErrorBoundary from './ErrorBoundary';
import MobileApp from './MobileApp';

// the desktop demo (notebook + creator report) is not needed on phones
const DemoLayout = lazy(() => import('./DemoLayout'));

/** Two pages and no in-app navigation: "/demo" is the desktop demo, anything else is the phone screen. */
export default function App() {
  const demo = window.location.pathname.replace(/\/+$/, '') === '/demo';
  return (
    <ErrorBoundary>
      {demo ? (
        <Suspense fallback={null}>
          <DemoLayout />
        </Suspense>
      ) : (
        <MobileApp />
      )}
    </ErrorBoundary>
  );
}
