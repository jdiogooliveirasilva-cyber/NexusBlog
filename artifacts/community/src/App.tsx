import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { AuthProvider } from '@/components/auth-provider';
import { SocketProvider } from '@/components/socket-provider';
import { SettingsProvider } from '@/components/settings-provider';
import { Shell } from '@/components/shell';
import { ProtectedRoute } from '@/components/protected-route';

import Login from '@/pages/login';
import Register from '@/pages/register';
import Home from '@/pages/home';
import PostDetail from '@/pages/post-detail';
import Profile from '@/pages/profile';
import Notifications from '@/pages/notifications';
import AdminDashboard from '@/pages/admin-dashboard';
import AdminCustomize from '@/pages/admin-customize';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      {/* Protected routes wrapped in Shell */}
      <Route path="/">
        <ProtectedRoute>
          <Shell>
            <Home />
          </Shell>
        </ProtectedRoute>
      </Route>

      <Route path="/posts/:id">
        {params => (
          <ProtectedRoute>
            <Shell>
              <PostDetail id={params.id ? parseInt(params.id) : undefined} />
            </Shell>
          </ProtectedRoute>
        )}
      </Route>

      <Route path="/profile/:id">
        {params => (
          <ProtectedRoute>
            <Shell>
              <Profile id={params.id ? parseInt(params.id) : undefined} />
            </Shell>
          </ProtectedRoute>
        )}
      </Route>

      <Route path="/notifications">
        <ProtectedRoute>
          <Shell>
            <Notifications />
          </Shell>
        </ProtectedRoute>
      </Route>

      <Route path="/admin">
        <ProtectedRoute requireOwner>
          <Shell>
            <AdminDashboard />
          </Shell>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/customize">
        <ProtectedRoute requireOwner>
          <Shell>
            <AdminCustomize />
          </Shell>
        </ProtectedRoute>
      </Route>

      <Route>
        <Shell>
          <NotFound />
        </Shell>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SettingsProvider>
          <SocketProvider>
            <TooltipProvider>
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
                <Router />
              </WouterRouter>
              <Toaster />
            </TooltipProvider>
          </SocketProvider>
        </SettingsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
