
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { apiRequest } from "../api";

function formatDate(date) {
  if (!date) return "Date not available";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function BookingConfirmation() {
  const { bookingId } = useParams();
  const location = useLocation();

  const [booking, setBooking] = useState(
    location.state?.booking || null
  );

  const [event, setEvent] = useState(
    location.state?.event || null
  );

  const [seatLabels, setSeatLabels] = useState(
    location.state?.seatLabels || []
  );

  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState("");

  // =====================================
  // RESTORE BOOKING AFTER PAGE REFRESH
  // =====================================

  useEffect(() => {
    if (booking) return;

    let active = true;

    async function loadBooking() {
      try {
        const result = await apiRequest("/bookings/mine");

        const foundBooking = (result.bookings || []).find(
          (item) => String(item.id) === String(bookingId)
        );

        if (!foundBooking) {
          throw new Error(
            "This booking could not be found in your account."
          );
        }

        if (active) {
          setBooking(foundBooking);

          setEvent({
            title: foundBooking.event_title,
            venue: foundBooking.venue,
            event_date: foundBooking.event_date,
            image_url: foundBooking.image_url,
          });

          setSeatLabels(foundBooking.seat_labels || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBooking();

    return () => {
      active = false;
    };
  }, [booking, bookingId]);

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <main className="confirmation-page">
        <div className="confirmation-card">
          <p>Loading your booking details...</p>
        </div>
      </main>
    );
  }

  // =====================================
  // ERROR
  // =====================================

  if (error || !booking) {
    return (
      <main className="confirmation-page">
        <div className="confirmation-card">
          <h1>Booking details unavailable</h1>

          <p>
            {error || "We could not load this booking."}
          </p>

          <Link to="/my-bookings" className="primary-button">
            View My Bookings
          </Link>
        </div>
      </main>
    );
  }

  const bookingReference =
    booking.booking_reference || `SF-${String(booking.id).padStart(6, "0")}`;

  const eventImage = event?.image_url
    ? event.image_url.startsWith("http")
      ? event.image_url
      : `http://localhost:5000${event.image_url}`
    : "";

  // =====================================
  // CONFIRMATION PAGE
  // =====================================

  return (
    <main className="confirmation-page">
      <div className="confirmation-card">

        <div className="confirmation-success-icon">
          ✓
        </div>

        <span className="eyebrow">
          BOOKING DETAILS
        </span>

        <h1>Booking confirmed!</h1>

        <p className="confirmation-subtitle">
          Your reservation has been successfully recorded.
        </p>

        <div className="confirmation-reference">
          <span>Booking reference</span>
          <strong>{bookingReference}</strong>
        </div>

        {eventImage && (
          <img
            className="confirmation-event-image"
            src={eventImage}
            alt={event?.title || "Event"}
          />
        )}

        <div className="confirmation-event-details">
          <h2>{event?.title || "Event reservation"}</h2>

          <p>{event?.venue || "Venue not available"}</p>

          <p>{formatDate(event?.event_date)}</p>
        </div>

        <div className="confirmation-booking-summary">
          <div>
            <span>Booking ID</span>
            <strong>#{booking.id}</strong>
          </div>

          <div>
            <span>Tickets</span>
            <strong>{booking.seats}</strong>
          </div>

          <div>
            <span>Status</span>
            <strong className="confirmation-status">
              {booking.status}
            </strong>
          </div>
        </div>

        {seatLabels.length > 0 && (
          <div className="confirmation-seats">
            <span>Reserved seats</span>

            <div>
              {seatLabels.map((seat) => (
                <span key={seat}>{seat}</span>
              ))}
            </div>
          </div>
        )}

        <div className="confirmation-actions">
          <Link
            to="/my-bookings"
            className="primary-button"
          >
            View My Bookings
          </Link>

          <Link
            to="/events"
            className="secondary-button"
          >
            Explore More Events
          </Link>
        </div>
      </div>
    </main>
  );
}

export default BookingConfirmation;
