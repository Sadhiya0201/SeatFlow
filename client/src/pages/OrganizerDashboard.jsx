
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";

const SERVER_BASE_URL = "http://localhost:5000";

function formatDate(date) {
  if (!date) return "Date not available";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getImageUrl(imageUrl) {
  if (!imageUrl) return "";

  return `${SERVER_BASE_URL}${imageUrl}`;
}

function OrganizerDashboard() {
  const [events, setEvents] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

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

      // Fetch booking statistics for each organizer-owned event.
      const results = await Promise.allSettled(
        organizerEvents.map(async (event) => {
          const summary = await apiRequest(
            `/bookings/organizer/events/${event.id}/summary`
          );

          return {
            eventId: String(event.id),
            summary,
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
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Calculate overall statistics across the organizer's events.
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
      unavailableSummaries: 0,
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
              Manage your events, monitor bookings, and track
              attendee attendance.
            </p>
          </div>

          <div className="organizer-dashboard-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing..." : "â†» Refresh"}
            </button>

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

        {!loading && !error && (
          <>
            {/* OVERALL STATISTICS */}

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
            </section>

            {/* EVENT COLLECTION */}

            <section className="organizer-event-section">
              <div className="organizer-overview-heading">
                <div>
                  <span className="eyebrow">
                    EVENT MANAGEMENT
                  </span>

                  <h2>Your events</h2>
                </div>
              </div>

              {events.length > 0 ? (
                <div className="organizer-event-grid">
                  {events.map((event) => {
                    const stats =
                      summaries[String(event.id)]?.stats;

                    return (
                      <article
                        className="organizer-management-card"
                        key={event.id}
                      >
                        <div className="organizer-management-image">
                          {event.image_url ? (
                            <img
                              src={getImageUrl(event.image_url)}
                              alt={event.title}
                            />
                          ) : (
                            <div className="my-booking-image-placeholder">
                              <span>SEATFLOW</span>
                              <strong>SF</strong>
                            </div>
                          )}

                          <span className="event-category">
                            {event.booking_mode === "reserved"
                              ? "Reserved Seating"
                              : "General Admission"}
                          </span>
                        </div>

                        <div className="organizer-management-content">
                          <h3>{event.title}</h3>

                          <p className="event-info">
                            <span className="info-symbol">â—·</span>
                            {formatDate(event.event_date)}
                          </p>

                          <p className="event-info">
                            <span className="info-symbol">âŒ–</span>
                            {event.venue}
                          </p>

                          {stats ? (
                            <div className="organizer-event-mini-stats">
                              <div>
                                <span>Capacity</span>
                                <strong>{stats.totalCapacity}</strong>
                              </div>

                              <div>
                                <span>Available</span>
                                <strong>{stats.availableSeats}</strong>
                              </div>

                              <div>
                                <span>Sold</span>
                                <strong>{stats.confirmedSeats}</strong>
                              </div>

                              <div>
                                <span>Attended</span>
                                <strong>{stats.checkedInSeats}</strong>
                              </div>
                            </div>
                          ) : (
                            <p className="organizer-summary-warning">
                              Booking statistics unavailable.
                            </p>
                          )}

                          <Link
                            to={`/organizer/events/${event.id}`}
                            className="primary-button organizer-manage-button"
                          >
                            Manage Event â†’
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">SF</div>

                  <h3>No events created yet</h3>

                  <p>
                    Create your first event to start managing
                    registrations and bookings.
                  </p>

                  <Link
                    to="/organizer/events/new"
                    className="primary-button"
                  >
                    Create Your First Event
                  </Link>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default OrganizerDashboard;
