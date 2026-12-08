
import { Link, NavLink } from "react-router-dom";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function Navbar({ user, onLogout }) {
  const isAdmin = user?.role === "admin";
  const isOrganizer = user?.role === "organizer";

  const homePath = isAdmin
    ? "/admin/dashboard"
    : isOrganizer
      ? "/organizer/dashboard"
      : "/events";

  return (
    <header className="navbar">
      <Link to={homePath} className="brand">
        <span className="brand-icon">S</span>
        <span>SeatFlow</span>
      </Link>

      <nav className="nav-links">
        {isAdmin ? (
          <>
            <NavLink to="/admin/dashboard">
              Dashboard
            </NavLink>

            <a href="/admin/dashboard#users">
              Users
            </a>

            <a href="/admin/dashboard#events">
              Events
            </a>

            <a href="/admin/dashboard#bookings">
              Bookings
            </a>

            <a href="/admin/dashboard#support">
              Support
            </a>
          </>
        ) : isOrganizer ? (
          <>
            <NavLink to="/organizer/dashboard">
              Dashboard
            </NavLink>

            <NavLink to="/organizer/dashboard#events">
              My Events
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/events">
              Explore Events
            </NavLink>

            <NavLink to="/my-bookings">
              My Bookings
            </NavLink>
          </>
        )}
      </nav>

      <div className="user-actions">
        <div className="user-profile">
          <span className="user-avatar">
            {getInitials(user?.fullName)}
          </span>

          <div className="user-details">
            <span className="user-greeting">
              {isAdmin ? "Administrator" : "Signed in as"}
            </span>

            <strong className="welcome-user">
              {user?.fullName}
            </strong>
          </div>
        </div>

        <button
          type="button"
          className="logout-button"
          onClick={onLogout}
        >
          Log out
        </button>
      </div>
    </header>
  );
}

export default Navbar;
