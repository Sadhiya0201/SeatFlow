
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

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await apiRequest("/bookings/mine");

      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const confirmedCount = bookings.filter(
    (booking) => booking.status === "confirmed"
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === "cancelled"
  ).length;

  const checkedInCount = bookings.filter(
    (booking) => Boolean(booking.checked_in_at)
  ).length;

  return (
    <main className="my-bookings-page">
      <div className="my-bookings-container">

        {/* PAGE HEADING */}

        <div className="my-bookings-heading">
          <div>
            <span className="eyebrow">
              YOUR SEATFLOW ACCOUNT
            </span>

            <h1>My Bookings</h1>

            <p>
              All your event reservations, tickets, and booking references
              in one place.
            </p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => loadBookings(true)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {/* BOOKING STATISTICS */}

        {!loading && !error && (
          <div className="my-booking-stats">
            <div className="my-booking-stat">
              <span>Total bookings</span>
              <strong>{bookings.length}</strong>
            </div>

            <div className="my-booking-stat">
              <span>Confirmed</span>
              <strong>{confirmedCount}</strong>
            </div>

            <div className="my-booking-stat">
              <span>Cancelled</span>
              <strong>{cancelledCount}</strong>
            </div>

            <div className="my-booking-stat">
              <span>Checked in</span>
              <strong>{checkedInCount}</strong>
            </div>
          </div>
        )}

        {/* LOADING */}

        {loading && (
          <div className="my-bookings-message">
            <p>Loading your reservations...</p>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="empty-state">
            <h3>Unable to load your bookings</h3>
            <p>{error}</p>

            <button
              type="button"
              className="primary-button"
              onClick={() => loadBookings()}
            >
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY STATE */}

        {!loading && !error && bookings.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">SF</div>

            <h3>No bookings yet</h3>

            <p>
              You haven't reserved any tickets yet.
              Explore upcoming events and book your first experience.
            </p>

            <Link to="/events" className="primary-button">
              Explore Events
            </Link>
          </div>
        )}

        {/* BOOKING CARDS */}

        {!loading && !error && bookings.length > 0 && (
          <div className="my-bookings-list">
            {bookings.map((booking) => (
              <article
                className="my-booking-card"
                key={booking.id}
              >
                {/* EVENT IMAGE */}

                <div className="my-booking-image">
                  {booking.image_url ? (
                    <img
                      src={getImageUrl(booking.image_url)}
                      alt={booking.event_title}
                    />
                  ) : (
                    <div className="my-booking-image-placeholder">
                      <span>SEATFLOW</span>
                      <strong>SF</strong>
                    </div>
                  )}
                </div>

                {/* BOOKING INFORMATION */}

                <div className="my-booking-content">
                  <div className="my-booking-top">
                    <div>
                      <span className="eyebrow">
                        EVENT RESERVATION
                      </span>

                      <h2>{booking.event_title}</h2>
                    </div>

                    <span
                      className={`booking-status ${
                        booking.status === "confirmed"
                          ? "confirmed"
                          : "cancelled"
                      }`}
                    >
                      {booking.status === "confirmed"
                        ? "Confirmed"
                        : "Cancelled"}
                    </span>
                  </div>

                  <div className="my-booking-details">
                    <div>
                      <span>Event date</span>
                      <strong>
                        {formatDate(booking.event_date)}
                      </strong>
                    </div>

                    <div>
                      <span>Venue</span>
                      <strong>{booking.venue}</strong>
                    </div>

                    <div>
                      <span>Tickets</span>
                      <strong>{booking.seats}</strong>
                    </div>

                    <div>
                      <span>Booking date</span>
                      <strong>
                        {formatDate(booking.created_at)}
                      </strong>
                    </div>
                  </div>

                  {/* SELECTED SEATS */}

                  {booking.seat_labels?.length > 0 && (
                    <div className="my-booking-seats">
                      <span>Selected seats</span>

                      <div>
                        {booking.seat_labels.map((seat) => (
                          <span key={seat}>{seat}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* BOOKING REFERENCE */}

                  <div className="my-booking-reference">
                    <div>
                      <span>Booking reference</span>
                      <strong>
                        {booking.booking_reference ||
                          `SF-${String(booking.id).padStart(6, "0")}`}
                      </strong>
                    </div>

                    <span className="booking-reference-note">
                      Keep this reference for your records.
                    </span>
                  </div>

                  {/* CHECK-IN */}

                  {booking.status === "confirmed" && (
                    <div
                      className={`booking-attendance ${
                        booking.checked_in_at
                          ? "attended"
                          : "pending"
                      }`}
                    >
                      {booking.checked_in_at
                        ? `Checked in on ${formatDate(booking.checked_in_at)}`
                        : "Attendance check-in pending"}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* FOOTER LINK */}

        <div className="my-bookings-bottom">
          <Link to="/events">
            ← Explore more events
          </Link>
        </div>
      </div>
    </main>
  );
}

export default MyBookings;
