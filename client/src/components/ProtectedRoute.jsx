
import { Navigate, useLocation } from "react-router-dom";

function ProtectedRoute({ user, allowedRoles, children }) {
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    let correctPage = "/events";

    if (user.role === "organizer") {
      correctPage = "/organizer/dashboard";
    } else if (user.role === "admin") {
      correctPage = "/admin/dashboard";
    }

    return <Navigate to={correctPage} replace />;
  }

  return children;
}

export default ProtectedRoute;
