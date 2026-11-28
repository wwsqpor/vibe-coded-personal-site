import LoginPage from '@/components/LoginPage';
import { AppProvider } from '@/state/AppContext';
import { AuthProvider, useAuth } from '@/auth/AuthContext';

/**
 * Public part of the site: only the sign-in screen. The pages themselves are
 * in src/site/entry.tsx and reach the browser encrypted (see src/auth/vault.ts).
 */
function Gate() {
  const { status, user, Site } = useAuth();
  // Checking a saved sign-in takes a moment; show the empty page meanwhile instead of flashing the form.
  if (status === 'checking') return <div className="min-h-screen" aria-busy="true" />;
  // Keyed by user so signing out and back in always starts fresh on the About page.
  return Site && user ? <Site key={user.username} /> : <LoginPage />;
}

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </AppProvider>
  );
}
