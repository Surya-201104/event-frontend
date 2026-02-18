import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ requireAdmin = false, requireSystemAdmin = false }) => {
  const { isAuthenticated, loading, user, hasManagedEvents } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireSystemAdmin && !user?.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  if (requireAdmin && !(user?.isAdmin || hasManagedEvents)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
