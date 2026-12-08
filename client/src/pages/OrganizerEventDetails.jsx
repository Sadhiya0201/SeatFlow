
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api";

function formatDate(date) {
  if (!date) return "Date not available";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function OrganizerEventDetails() {
  const { id } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [checkingInId, setCheckingInId] = useState(null);
  const [message, setMessage] = useState("");

  // =====================================
  // LOAD EVENT AND BOOKING INFORMATION
  // =====================================

  const loadEventSummary = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const result = await apiRequest(
        `/bookings/organizer/events/${id}/summary`
      );

      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadEventSummary();
  }, [loadEventSummary]);

  // =====================================
  // ATTENDEE CHECK-IN
  // =====================================

  async function checkInAttendee(bookingId) {
    const confirmed = window.confirm(
      "Confirm that this attendee has arrived at the event?"
    );

    if (!confirmed) return;

    setCheckingInId(bookingId);
    setMessage("");

    try {
      const result = await apiRequest(
        `/bookings/organizer/bookings/${bookingId}/check-in`,
        {
          method: "PATCH",
        }
      );

      setMessage(
        result.message || "Attendee checked in successfully."
      );

      await loadEventSummary(true);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setCheckingInId(null);
    }
  }

  // =====================================
  // LOADING STATE
  // =====================================

  if (loading) {
    return (
      <main className="organizer-page">
        <div className="organizer-page-container">
          <p className="loading-message">
            Loading event management details...
          </p>
        </div>
      </main>
    );
  }

  // =====================================
  // ERROR STATE
  // =====================================

  if (error || !data?.event) {
    return (
      <main className="organizer-page">
        <div className="organizer-page-container">
          <div className="empty-state">
            <h2>Unable to open event</h2>

            <p>
              {error || "Event details are unavailable."}
            </p>

            <Link
              to="/organizer/dashboard"
              className="primary-button"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const event = data.event;
  const stats = data.stats || {};
  const attendees = data.attendees || [];

  const capacity = Number(stats.totalCapacity || 0);
  const confirmedSeats = Number(stats.confirmedSeats || 0);

  const bookingPercentage =
    capacity > 0
      ? Math.min(100, (confirmedSeats / capacity) * 100)
      : 0;

  // =====================================
  // EVENT MANAGEMENT PAGE
  // =====================================

  return (
    <main className="organizer-page">
      <div className="organizer-page-container">

        {/* BREADCRUMB */}

        <Link
          to="/organizer/dashboard"
          className="event-back-link"
        >
          ← Back to Organizer Dashboard
        </Link>

        {/* EVENT HEADER */}

        <div className="organizer-page-heading">
          <div>
            <span className="eyebrow">
              EVENT MANAGEMENT
            </span>

            <h1>{event.title}</h1>

            <p>
              {event.venue} · {formatDate(event.event_date)}
            </p>
          </div>

          <div className="organizer-dashboard-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => loadEventSummary(true)}
              disabled={refreshing}
            >
              {refreshing ? "Refreshing..." : "↻ Refresh"}
            </button>

            <Link
              to={`/organizer/events/${id}/edit`}
              className="primary-button"
            >
              Edit Event
            </Link>
          </div>
        </div>

        {/* FEEDBACK */}

        {message && (
          <div className="app-message" role="status">
            <span className="message-indicator"></span>
            {message}
          </div>
        )}

        {/* EVENT INFORMATION */}

        <section className="event-management-info">
          <div>
            <span>Booking type</span>

            <strong>
              {event.booking_mode === "reserved"
                ? "Reserved Seating"
                : "General Admission"}
            </strong>
          </div>

          <div>
            <span>Event capacity</span>
            <strong>{capacity} seats</strong>
          </div>

          <div>
            <span>Confirmed bookings</span>
            <strong>{stats.confirmedBookings ?? 0}</strong>
          </div>

          <div>
            <span>Active temporary holds</span>
            <strong>{stats.activeHolds ?? 0}</strong>
          </div>
        </section>

        {/* EVENT BOOKING STATISTICS */}

        <section className="organizer-overview">
          <div className="organizer-overview-heading">
            <div>
              <span className="eyebrow">
                LIVE BOOKING STATISTICS
              </span>

              <h2>Ticket overview</h2>
            </div>
          </div>

          <div className="organizer-stats-grid">
            <div className="organizer-stat-card">
              <span>Total capacity</span>
              <strong>{capacity}</strong>
              <small>Total event seats</small>
            </div>

            <div className="organizer-stat-card">
              <span>Available seats</span>
              <strong>{stats.availableSeats ?? 0}</strong>
              <small>Available for reservation</small>
            </div>

            <div className="organizer-stat-card">
              <span>Temporarily held</span>
              <strong>{stats.heldSeats ?? 0}</strong>
              <small>Awaiting confirmation</small>
            </div>

            <div className="organizer-stat-card">
              <span>Confirmed / sold</span>
              <strong>{stats.confirmedSeats ?? 0}</strong>
              <small>Successfully reserved</small>
            </div>

            <div className="organizer-stat-card">
              <span>Cancelled bookings</span>
              <strong>{stats.cancelledBookings ?? 0}</strong>
              <small>Cancelled booking records</small>
            </div>

            <div className="organizer-stat-card">
              <span>Checked-in attendees</span>
              <strong>{stats.checkedInBookings ?? 0}</strong>
              <small>
                {stats.checkedInSeats ?? 0} confirmed seats checked in
              </small>
            </div>
          </div>
        </section>

        {/* BOOKING PROGRESS */}

        <section className="organizer-booking-progress">
          <div className="organizer-overview-heading">
            <div>
              <span className="eyebrow">
                CAPACITY UTILIZATION
              </span>

              <h2>Booking progress</h2>
            </div>

            <strong>
              {bookingPercentage.toFixed(1)}%
            </strong>
          </div>

          <div
            className="organizer-progress-track"
            role="progressbar"
            aria-valuenow={Math.round(bookingPercentage)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Confirmed booking percentage"
          >
            <div
              className="organizer-progress-fill"
              style={{
                width: `${bookingPercentage}%`,
              }}
            />
          </div>

          <p>
            {confirmedSeats} of {capacity} seats are confirmed.
          </p>
        </section>

        {/* ATTENDEE LIST */}

        <section className="organizer-attendees-section">
          <div className="organizer-overview-heading">
            <div>
              <span className="eyebrow">
                REGISTRATION RECORDS
              </span>

              <h2>Attendee bookings</h2>

              <p>
                View attendee details, booking references, and attendance.
              </p>
            </div>

            <span className="event-count">
              {attendees.length}{" "}
              {attendees.length === 1 ? "booking" : "bookings"}
            </span>
          </div>

          {attendees.length > 0 ? (
            <div className="organizer-attendee-list">
              {attendees.map((attendee) => (
                <article
                  className="organizer-attendee-card"
                  key={attendee.id}
                >
                  <div className="attendee-information">
                    <div className="attendee-avatar">
                      {attendee.full_name
                        ?.trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0]?.toUpperCase())
                        .join("") || "A"}
                    </div>

                    <div>
                      <h3>{attendee.full_name}</h3>
                      <p>{attendee.email}</p>
                    </div>
                  </div>

                  <div className="attendee-booking-details">
                    <div>
                      <span>Booking reference</span>

                      <strong>
                        {attendee.booking_reference}
                      </strong>
                    </div>

                    <div>
                      <span>Tickets</span>
                      <strong>{attendee.seats}</strong>
                    </div>

                    <div>
                      <span>Booking status</span>

                      <strong
                        className={
                          attendee.status === "confirmed"
                            ? "attendee-status-confirmed"
                            : "attendee-status-cancelled"
                        }
                      >
                        {attendee.status}
                      </strong>
                    </div>
                  </div>

                  {attendee.seat_labels?.length > 0 && (
                    <div className="attendee-selected-seats">
                      <span>Selected seats</span>

                      <div>
                        {attendee.seat_labels.map((seat) => (
                          <span key={seat}>{seat}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="attendee-checkin-area">
                    {attendee.checked_in_at ? (
                      <span className="attendee-checked-in">
                        <span>✓</span>
                        Checked in on{" "}
                        {formatDate(attendee.checked_in_at)}
                      </span>
                    ) : attendee.status === "confirmed" ? (
                      <button
                        type="button"
                        className="availability-button"
                        onClick={() =>
                          checkInAttendee(attendee.id)
                        }
                        disabled={checkingInId === attendee.id}
                      >
                        {checkingInId === attendee.id
                          ? "Checking in..."
                          : "Check in attendee"}
                      </button>
                    ) : (
                      <span className="attendee-checkin-pending">
                        Check-in unavailable
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">SF</div>

              <h3>No attendee bookings yet</h3>

              <p>
                Confirmed and cancelled booking records for this event
                will appear here.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default OrganizerEventDetails;
