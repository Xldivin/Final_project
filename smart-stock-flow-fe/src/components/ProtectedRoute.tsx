import { Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { RoleId, canAccessRole, getRoleHome } from '@/lib/roles';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: RoleId[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!canAccessRole(user?.role_id, allowedRoles)) {
    return <Navigate to={getRoleHome(user?.role_id)} replace />;
  }

  return <>{children}</>;
};
