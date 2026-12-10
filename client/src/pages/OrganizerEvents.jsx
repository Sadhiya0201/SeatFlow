
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";

const SERVER_BASE_URL = "http://localhost:5000";

function formatDate(date) {
  if (!date) return "Date not available";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function getImageUrl(imageUrl) {
  if (!imageUrl) return "";
  return `${SERVER_BASE_URL}${imageUrl}`;
}

function OrganizerEvents() {
  const [events, setEvents] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadEvents = useCallback(async (isRefresh = false) => {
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
      setError(err.message || "Unable to load your events.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  return (
    <main className="organizer-page">
      <div className="organizer-page-container">

        {/* HEADER */}

        <div className="organizer-page-heading">
          <div>
            <span className="eyebrow">
              SEATFLOW ORGANIZER WORKSPACE
            </span>

            <h1>My Events</h1>

            <p>
              View, manage and monitor all events created by you.
            </p>
          </div>

          <div className="organizer-dashboard-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => loadEvents(true)}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>

            <Link
              to="/organizer/events/new"
              className="primary-button"
            >
              + Create Event
            </Link>
          </div>
        </div>

        {loading && (
          <p className="loading-message">
            Loading your events...
          </p>
        )}

        {!loading && error && (
          <div className="empty-state">
            <h3>Unable to load your events</h3>
            <p>{error}</p>

            <button
              type="button"
              className="primary-button"
              onClick={() => loadEvents()}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && (
          <section className="organizer-event-section">

            <div className="organizer-overview-heading">
              <div>
                <span className="eyebrow">
                  EVENT MANAGEMENT
                </span>

                <h2>Your events</h2>
              </div>

              <span className="event-count">
                {events.length}{" "}
                {events.length === 1 ? "event" : "events"}
              </span>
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

                      {/* EVENT IMAGE */}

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

                      {/* EVENT INFORMATION */}

                      <div className="organizer-management-content">
                        <h3>{event.title}</h3>

                        <p className="event-info">
                          <span className="info-symbol">◷</span>
                          {formatDate(event.event_date)}
                        </p>

                        <p className="event-info">
                          <span className="info-symbol">⌖</span>
                          {event.venue}
                        </p>

                        {/* BOOKING STATISTICS */}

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

                        {/* MANAGE EVENT */}

                        <Link
                          to={`/organizer/events/${event.id}`}
                          className="primary-button organizer-manage-button"
                        >
                          Manage Event →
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
        )}
      </div>
    </main>
  );
}

export default OrganizerEvents;
