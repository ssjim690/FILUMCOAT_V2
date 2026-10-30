
import { Navigate, useLocation } from "react-router-dom";
import { haySesionAdminDemo } from "@/pages/AdminLogin/adminAuth";

export default function AdminRouteGuard({ children }) {
  const location = useLocation();

  if (!haySesionAdminDemo()) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return children;
}
