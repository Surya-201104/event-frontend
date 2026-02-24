import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { isAuthenticated, logout, user, hasManagedEvents } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const isPremium = user?.plan === "premium";

  return (
    <nav className="top-nav">
      <div className="nav-shell">
        <Link to="/" className="nav-brand">
          <span className="brand-dot" />
          EventHub
        </Link>

        <ul className="nav-links">
          <li>
            <Link to="/">All Events</Link>
          </li>
          {isAuthenticated && (
            <>
              <li>
                <Link to="/create-event">Create Event</Link>
              </li>
              <li>
                <Link to="/dashboard">Dashboard</Link>
              </li>
              {(user?.isAdmin || hasManagedEvents) && (
                <li>
                  <Link to="/admin">Admin</Link>
                </li>
              )}
            </>
          )}
        </ul>

        <div className="nav-right">
          {isAuthenticated ? (
            <>
              <span className="nav-user">Welcome {user?.name || "User"}</span>
              <span className={isPremium ? "premium-pill" : "free-pill"}>
                {isPremium ? "Pro" : "Free"}
              </span>
              {!isPremium && (
                <Link to="/dashboard" className="btn btn-primary">
                  Upgrade
                </Link>
              )}
              <button onClick={handleLogout} className="btn btn-secondary">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-primary">
                Login
              </Link>
              <Link to="/register" className="btn btn-secondary">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
