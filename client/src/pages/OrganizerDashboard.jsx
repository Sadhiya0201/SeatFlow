
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";

function OrganizerDashboard() {
  const [events, setEvents] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // LOAD ORGANIZER EVENTS AND BOOKING STATISTICS

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await apiRequest("/events");
      const organizerEvents = data.events || [];

      setEvents(organizerEvents);

      const results = await Promise.allSettled(
        organizerEvents.map(async (event) => {
          const summary = await apiRequest(
            `/bookings/organizer/events/${event.id}/summary`
          );

          return {
            eventId: String(event.id),
            summary
          };
        })
      );

      const nextSummaries = {};

      results.forEach((result) => {
        if (result.status === "fulfilled") {
          nextSummaries[result.value.eventId] =
            result.value.summary;
        }
      });

      setSummaries(nextSummaries);

    } catch (err) {
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // CALCULATE OVERALL STATISTICS

  const overall = events.reduce(
    (total, event) => {
      const stats = summaries[String(event.id)]?.stats;

      if (!stats) {
        total.unavailableSummaries += 1;
        return total;
      }

      total.capacity += Number(stats.totalCapacity || 0);
      total.available += Number(stats.availableSeats || 0);
      total.held += Number(stats.heldSeats || 0);
      total.confirmed += Number(stats.confirmedSeats || 0);
      total.checkedIn += Number(stats.checkedInSeats || 0);
      total.cancelled += Number(stats.cancelledBookings || 0);

      return total;
    },
    {
      capacity: 0,
      available: 0,
      held: 0,
      confirmed: 0,
      checkedIn: 0,
      cancelled: 0,
      unavailableSummaries: 0
    }
  );

  return (
    <main className="organizer-page">
      <div className="organizer-page-container">

        {/* HEADER */}

        <div className="organizer-page-heading">
          <div>
            <span className="eyebrow">
              SEATFLOW ORGANIZER WORKSPACE
            </span>

            <h1>Dashboard</h1>

            <p>
              Monitor your event performance, booking activity
              and attendee attendance.
            </p>
          </div>

          <div className="organizer-dashboard-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>

            <Link
              to="/organizer/events"
              className="secondary-button"
            >
              My Events
            </Link>

            <Link
              to="/organizer/events/new"
              className="primary-button"
            >
              + Create Event
            </Link>
          </div>
        </div>

        {/* LOADING */}

        {loading && (
          <p className="loading-message">
            Loading your organizer dashboard...
          </p>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="empty-state">
            <h3>Unable to load dashboard</h3>
            <p>{error}</p>

            <button
              type="button"
              className="primary-button"
              onClick={() => loadDashboard()}
            >
              Try Again
            </button>
          </div>
        )}

        {/* DASHBOARD STATISTICS */}

        {!loading && !error && (
          <section className="organizer-overview">

            <div className="organizer-overview-heading">
              <div>
                <span className="eyebrow">
                  BOOKING OVERVIEW
                </span>

                <h2>All your events</h2>
              </div>

              <span className="event-count">
                {events.length}{" "}
                {events.length === 1 ? "event" : "events"}
              </span>
            </div>

            <div className="organizer-stats-grid">

              <div className="organizer-stat-card">
                <span>Total capacity</span>
                <strong>{overall.capacity}</strong>
                <small>Seats across your events</small>
              </div>

              <div className="organizer-stat-card">
                <span>Available seats</span>
                <strong>{overall.available}</strong>
                <small>Currently available</small>
              </div>

              <div className="organizer-stat-card">
                <span>Temporarily held</span>
                <strong>{overall.held}</strong>
                <small>Awaiting confirmation</small>
              </div>

              <div className="organizer-stat-card">
                <span>Confirmed / sold</span>
                <strong>{overall.confirmed}</strong>
                <small>Confirmed tickets</small>
              </div>

              <div className="organizer-stat-card">
                <span>Attended / checked in</span>
                <strong>{overall.checkedIn}</strong>
                <small>Confirmed seats checked in</small>
              </div>

              <div className="organizer-stat-card">
                <span>Cancelled bookings</span>
                <strong>{overall.cancelled}</strong>
                <small>Cancelled booking records</small>
              </div>

            </div>

            {overall.unavailableSummaries > 0 && (
              <p className="organizer-summary-warning">
                Booking statistics could not be loaded for{" "}
                {overall.unavailableSummaries} event(s).
                Refresh the dashboard to retry.
              </p>
            )}

            {/* LINK TO SEPARATE EVENTS PAGE */}

            <div style={{ marginTop: "30px" }}>
              <Link
                to="/organizer/events"
                className="primary-button"
              >
                View and Manage My Events →
              </Link>
            </div>

          </section>
        )}

      </div>
    </main>
  );
}

export default OrganizerDashboard;
