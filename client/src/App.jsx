
import { useEffect, useState } from "react";
import {
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import "./App.css";

import Auth from "./Auth";
import { apiRequest } from "./api";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

// ATTENDEE PAGES
import ExploreEvents from "./pages/ExploreEvents";
import EventDetails from "./pages/EventDetails";
import BookingPage from "./pages/BookingPage";
import BookingConfirmation from "./pages/BookingConfirmation";
import MyBookings from "./pages/MyBookings";

// ORGANIZER PAGES
import OrganizerDashboard from "./pages/OrganizerDashboard";
import OrganizerEventDetails from "./pages/OrganizerEventDetails";
import CreateEvent from "./pages/CreateEvent";

// ADMINISTRATOR PAGES
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminEvents from "./pages/AdminEvents";
import AdminBookings from "./pages/AdminBookings";
import OrganizerEvents from "./pages/OrganizerEvents";
// SUPPORT PAGE
import Support from "./pages/Support.jsx";

// =====================================
// REDIRECT USER TO CORRECT HOME PAGE
// =====================================

function HomeRedirect({ user }) {
  if (user?.role === "admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (user?.role === "organizer") {
    return <Navigate to="/organizer/dashboard" replace />;
  }

  return <Navigate to="/events" replace />;
}

// =====================================
// AUTHENTICATED APPLICATION LAYOUT
// =====================================

function AppLayout({ user, onLogout }) {
  return (
    <>
      <Navbar user={user} onLogout={onLogout} />

      <Routes>
        <Route
          path="/"
          element={<HomeRedirect user={user} />}
        />

        {/* ATTENDEE ROUTES */}

        <Route
          path="/events"
          element={
            <ProtectedRoute user={user} allowedRoles={["attendee"]}>
              <ExploreEvents />
            </ProtectedRoute>
          }
        />

        <Route
          path="/events/:id"
          element={
            <ProtectedRoute user={user} allowedRoles={["attendee"]}>
              <EventDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/events/:id/book"
          element={
            <ProtectedRoute user={user} allowedRoles={["attendee"]}>
              <BookingPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/booking-confirmation/:bookingId"
          element={
            <ProtectedRoute user={user} allowedRoles={["attendee"]}>
              <BookingConfirmation />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute user={user} allowedRoles={["attendee"]}>
              <MyBookings />
            </ProtectedRoute>
          }
        />

        {/* ORGANIZER ROUTES */}

        <Route
          path="/organizer/dashboard"
          element={
            <ProtectedRoute user={user} allowedRoles={["organizer"]}>
              <OrganizerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/organizer/events/new"
          element={
            <ProtectedRoute user={user} allowedRoles={["organizer"]}>
              <CreateEvent />
            </ProtectedRoute>
          }
        />

        <Route
          path="/organizer/events/:id/edit"
          element={
            <ProtectedRoute user={user} allowedRoles={["organizer"]}>
              <CreateEvent />
            </ProtectedRoute>
          }
        />

        <Route
          path="/organizer/events/:id"
          element={
            <ProtectedRoute user={user} allowedRoles={["organizer"]}>
              <OrganizerEventDetails />
            </ProtectedRoute>
          }
        />

        {/* SUPPORT ROUTE */}

        <Route
          path="/support"
          element={
            <ProtectedRoute
              user={user}
              allowedRoles={["attendee", "organizer"]}
            >
              <Support />
            </ProtectedRoute>
          }
        />

        {/* ADMINISTRATOR ROUTES */}

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminDashboard user={user} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/users"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminUsers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/events"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminEvents />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/bookings"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminBookings />
            </ProtectedRoute>
          }
        />
<Route
  path="/organizer/events"
  element={
    <ProtectedRoute user={user} allowedRoles={["organizer"]}>
      <OrganizerEvents />
    </ProtectedRoute>
  }
/>
        {/* UNKNOWN PAGE */}

        <Route
          path="*"
          element={<HomeRedirect user={user} />}
        />
      </Routes>
    </>
  );
}

// =====================================
// MAIN APPLICATION
// =====================================

function App() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // RESTORE LOGIN SESSION

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const data = await apiRequest("/auth/me");

        if (active) {
          setUser(data.user);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // LOGIN SUCCESS

  function handleLogin(loggedInUser) {
    setUser(loggedInUser);

    if (loggedInUser.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    } else if (loggedInUser.role === "organizer") {
      navigate("/organizer/dashboard", { replace: true });
    } else {
      navigate("/events", { replace: true });
    }
  }

  // LOGOUT

  async function handleLogout() {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error("Logout request failed:", error.message);
    } finally {
      setUser(null);
      navigate("/login", { replace: true });
    }
  }

  // SESSION LOADING

  if (checkingSession) {
    return (
      <div className="app-loading-screen">
        <div className="app-loading-logo">S</div>
        <h2>SeatFlow</h2>
        <p>Preparing your experience...</p>
      </div>
    );
  }

  // AUTHENTICATION ROUTES

  if (!user) {
    return (
      <Routes>
        <Route
          path="/login"
          element={<Auth onLogin={handleLogin} />}
        />

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    );
  }

  // MAIN APPLICATION ROUTES

  return (
    <Routes>
      <Route
        path="/*"
        element={
          <AppLayout
            user={user}
            onLogout={handleLogout}
          />
        }
      />

      <Route
        path="/login"
        element={<HomeRedirect user={user} />}
      />
    </Routes>
  );
}

export default App;
