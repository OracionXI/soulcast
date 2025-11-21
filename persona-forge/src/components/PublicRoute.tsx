import { Navigate } from 'react-router-dom';
import { authService } from '@/lib/auth';

interface PublicRouteProps {
  children: React.ReactNode;
}

const PublicRoute = ({ children }: PublicRouteProps) => {
  const isAuthenticated = authService.isAuthenticated();

  if (isAuthenticated) {
    // If already logged in, redirect to home
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default PublicRoute;
