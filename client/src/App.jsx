import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { UIProvider } from './context/UIContext';
import { SocketProvider } from './context/SocketContext';
import { ChatProvider } from './context/ChatContext';
import { NotificationProvider } from './context/NotificationContext';
import { CallProvider } from './context/CallContext';
import { Logo } from './components/common/Logo';
import { Spinner } from './components/common/ui';

// Routes are lazy-loaded so the login page stays small
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const ChatPage = lazy(() => import('./pages/ChatPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function Splash() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 bg-panel-2">
      <Logo size={64} />
      <Spinner />
    </div>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

function AppProviders({ children }) {
  return (
    <SocketProvider>
      <ChatProvider>
        <NotificationProvider>
          <CallProvider>{children}</CallProvider>
        </NotificationProvider>
      </ChatProvider>
    </SocketProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <UIProvider>
          <Suspense fallback={<Splash />}>
            <Routes>
              <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
              <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
              <Route path="/forgot-password" element={<PublicOnly><ForgotPasswordPage /></PublicOnly>} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
              <Route
                path="/"
                element={
                  <Protected>
                    <AppProviders>
                      <ChatPage />
                    </AppProviders>
                  </Protected>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </UIProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}
