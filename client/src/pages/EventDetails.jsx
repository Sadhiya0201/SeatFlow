
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api";

const SERVER_BASE_URL = "http://localhost:5000";

function formatDate(date) {
  if (!date) return "Date not available";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function getImageUrl(imageUrl) {
  if (!imageUrl) return "";

  return `${SERVER_BASE_URL}${imageUrl}`;
}

function EventDetails() {
  const { id } = useParams();

  const [event, setEvent] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [availabilityError, setAvailabilityError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadEventDetails() {
      setLoading(true);
      setError("");
      setAvailabilityError("");
      setEvent(null);
      setAvailability(null);

      try {
        // Load the selected event.
        const data = await apiRequest(`/events/${id}`);

        if (!active) return;

        setEvent(data.event);

        // Load current seat availability separately.
        try {
          const availabilityData = await apiRequest(
            `/events/${id}/availability`
          );

          if (active) {
            setAvailability(
              availabilityData.availability
            );
          }
        } catch (availabilityErr) {
          if (active) {
            setAvailabilityError(availabilityErr.message);
          }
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

    loadEventDetails();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="events-section">
        <div className="events-container">
          <p className="loading-message">
            Loading event details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="events-section">
        <div className="events-container">
          <div className="empty-state">
            <h2>Unable to open event</h2>
            <p>{error || "This event could not be found."}</p>

            <Link to="/events" className="primary-button">
              Back to Events
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const isReserved = event.booking_mode === "reserved";

  const availableSeats = availability?.availableSeats;
  const confirmedSeats = availability?.confirmedSeats;
  const heldSeats = availability?.heldSeats;

  const isFullyBooked =
    availability && Number(availableSeats) <= 0;

  return (
    <main>
      <section className="events-section">
        <div className="events-container">
          <Link to="/events" className="event-back-link">
            ← Back to Explore Events
          </Link>

          <div className="event-detail-layout">
            <div className="event-detail-main">
              {event.image_url ? (
                <img
                  className="event-detail-image"
                  src={getImageUrl(event.image_url)}
                  alt={event.title}
                />
              ) : (
                <div className="event-detail-placeholder">
                  <span>SEATFLOW</span>
                  <strong>{event.title}</strong>
                </div>
              )}

              <span className="eyebrow">
                EVENT DETAILS
              </span>

              <h1 className="event-detail-title">
                {event.title}
              </h1>

              <p className="event-info">
                <span className="info-symbol">◷</span>
                {formatDate(event.event_date)}
              </p>

              <p className="event-info">
                <span className="info-symbol">⌖</span>
                {event.venue}
              </p>

              <p className="event-info">
                <span className="info-symbol">▦</span>
                {isReserved
                  ? "Reserved Seating"
                  : "General Admission"}
              </p>

              <div className="event-detail-description">
                <h2>About this event</h2>

                <p>
                  {event.description ||
                    "More information about this event will be announced soon."}
                </p>
              </div>
            </div>

            <aside className="event-booking-card">
              <span className="eyebrow">
                TICKET INFORMATION
              </span>

              <h2>Reserve your place</h2>

              <div className="booking-info-row">
                <span>Total capacity</span>
                <strong>{event.capacity}</strong>
              </div>

              <div className="booking-info-row">
                <span>Confirmed bookings</span>
                <strong>
                  {confirmedSeats ?? "Unavailable"}
                </strong>
              </div>

              <div className="booking-info-row">
                <span>Temporarily held</span>
                <strong>
                  {heldSeats ?? "Unavailable"}
                </strong>
              </div>

              <div className="booking-info-row">
                <span>Available seats</span>
                <strong className="available-seat-value">
                  {availableSeats ?? "Unavailable"}
                </strong>
              </div>

              <div className="booking-mode-label">
                {isReserved
                  ? "Individual seat selection"
                  : "Choose your ticket quantity"}
              </div>

              {availabilityError && (
                <p className="booking-availability-warning">
                  Availability could not be loaded: {availabilityError}
                </p>
              )}

              {isFullyBooked ? (
                <button
                  type="button"
                  className="primary-button"
                  disabled
                  style={{ width: "100%" }}
                >
                  Fully Booked
                </button>
              ) : (
                <Link
                  to={`/events/${event.id}/book`}
                  className="primary-button event-book-button"
                >
                  Book Tickets
                </Link>
              )}

              <p className="booking-card-note">
                {isReserved
                  ? "Choose your preferred seats on the next page."
                  : "Select the number of tickets you want to reserve."}
              </p>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}

export default EventDetails;
