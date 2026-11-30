import { Navigate, useLocation } from "react-router-dom";
import Spinner from "../components/ui/Spinner";
import { useAuth } from "../context/AuthContext";
import { HOME_BY_ROLE } from "../constants/routes";

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-base text-orange-400">
        <Spinner size={32} />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // admins can visit every portal
  if (roles && !roles.includes(user.role) && user.role !== "admin") return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
  return children;
}
