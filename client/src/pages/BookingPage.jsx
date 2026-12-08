
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api";

function formatDate(date) {
  if (!date) return "Date not available";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

function BookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [seatMap, setSeatMap] = useState([]);

  const [selectedSeats, setSelectedSeats] = useState([]);
  const [ticketQuantity, setTicketQuantity] = useState(1);

  const [activeHold, setActiveHold] = useState(null);
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Reuse the same key if a confirmation request is retried.
  const idempotencyKeyRef = useRef(null);

  const isReserved = event?.booking_mode === "reserved";

  const availableSeats = isReserved
    ? seatMap.filter((seat) => seat.status === "available").length
    : Number(availability?.availableSeats ?? 0);

  // =====================================
  // LOAD EVENT AND SEAT INFORMATION
  // =====================================

  async function loadBookingData() {
    setLoading(true);
    setError("");

    try {
      const eventData = await apiRequest(`/events/${id}`);
      const currentEvent = eventData.event;

      setEvent(currentEvent);

      if (currentEvent.booking_mode === "reserved") {
        const seatData = await apiRequest(`/events/${id}/seats`);

        setSeatMap(seatData.seats || []);

        setAvailability({
          totalCapacity: seatData.summary.total,
          availableSeats: seatData.summary.available,
          heldSeats: seatData.summary.held,
          confirmedSeats: seatData.summary.booked,
        });
      } else {
        const availabilityData = await apiRequest(
          `/events/${id}/availability`
        );

        setAvailability(availabilityData.availability);
        setSeatMap([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setEvent(null);
    setAvailability(null);
    setSeatMap([]);
    setSelectedSeats([]);
    setActiveHold(null);
    idempotencyKeyRef.current = null;

    loadBookingData();
  }, [id]);

  // =====================================
  // TEMPORARY HOLD COUNTDOWN
  // =====================================

  useEffect(() => {
    if (!activeHold?.expiresAt) {
      setSecondsRemaining(0);
      return;
    }

    function updateCountdown() {
      const remaining = Math.max(
        0,
        Math.ceil(
          (new Date(activeHold.expiresAt).getTime() - Date.now()) /
            1000
        )
      );

      setSecondsRemaining(remaining);
    }

    updateCountdown();

    const interval = window.setInterval(
      updateCountdown,
      1000
    );

    return () => window.clearInterval(interval);
  }, [activeHold]);

  function formatCountdown(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  // =====================================
  // SELECT INDIVIDUAL SEATS
  // =====================================

  function toggleSeat(seat) {
    if (
      seat.status !== "available" ||
      activeHold ||
      submitting
    ) {
      return;
    }

    setSelectedSeats((previous) => {
      if (previous.includes(seat.seatLabel)) {
        return previous.filter(
          (label) => label !== seat.seatLabel
        );
      }

      return [...previous, seat.seatLabel];
    });
  }

  // =====================================
  // CREATE TEMPORARY HOLD
  // =====================================

  async function createHold() {
    if (!event || activeHold) return;

    setError("");

    if (isReserved && selectedSeats.length === 0) {
      setError("Please select at least one available seat.");
      return;
    }

    if (
      !isReserved &&
      (!Number.isInteger(Number(ticketQuantity)) ||
        Number(ticketQuantity) < 1)
    ) {
      setError("Please select a valid ticket quantity.");
      return;
    }

    if (Number(ticketQuantity) > availableSeats && !isReserved) {
      setError(`Only ${availableSeats} seats are available.`);
      return;
    }

    setSubmitting(true);

    try {
      const requestBody = isReserved
        ? { seatLabels: selectedSeats }
        : { seats: Number(ticketQuantity) };

      const data = await apiRequest(`/events/${id}/holds`, {
        method: "POST",
        body: JSON.stringify(requestBody),
      });

      if (!data.success || !data.hold?.id) {
        throw new Error(
          data.message || "Unable to reserve the selected seats."
        );
      }

      const hold = data.hold;

      setActiveHold({
        id: String(hold.id),
        seats: Number(hold.seats),
        seatLabels: hold.seatLabels || [],
        expiresAt: hold.expires_at,
      });

      // Generate one key for this hold.
      idempotencyKeyRef.current =
        window.crypto?.randomUUID?.() ||
        `seatflow-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}`;

      // Refresh the seat map so held seats are no longer selectable.
      if (isReserved) {
        const refreshed = await apiRequest(
          `/events/${id}/seats`
        );

        setSeatMap(refreshed.seats || []);
      }
    } catch (err) {
      setError(err.message);

      // Refresh availability after a failed hold attempt.
      try {
        await loadBookingData();
      } catch {
        // Preserve the original error.
      }
    } finally {
      setSubmitting(false);
    }
  }

  // =====================================
  // CONFIRM BOOKING
  // =====================================

  async function confirmBooking() {
    if (!activeHold || !idempotencyKeyRef.current) return;

    if (secondsRemaining <= 0) {
      setError(
        "Your temporary reservation has expired. Please select your seats again."
      );
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const data = await apiRequest("/bookings/confirm", {
        method: "POST",
        headers: {
          "Idempotency-Key": idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          holdId: activeHold.id,
        }),
      });

      if (!data.success || !data.booking?.id) {
        throw new Error(
          data.message || "Booking confirmation failed."
        );
      }

      navigate(`/booking-confirmation/${data.booking.id}`, {
        replace: true,
        state: {
          booking: data.booking,
          event,
          seatLabels: activeHold.seatLabels,
        },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <main className="booking-page">
        <div className="booking-container">
          <p className="loading-message">
            Loading booking details...
          </p>
        </div>
      </main>
    );
  }

  // =====================================
  // EVENT ERROR
  // =====================================

  if (!event) {
    return (
      <main className="booking-page">
        <div className="booking-container">
          <div className="empty-state">
            <h2>Unable to load booking page</h2>
            <p>{error || "Event not found."}</p>

            <Link to="/events" className="primary-button">
              Explore Events
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // =====================================
  // MAIN BOOKING PAGE
  // =====================================

  return (
    <main className="booking-page">
      <div className="booking-container">
        <Link
          to={`/events/${event.id}`}
          className="event-back-link"
        >
          ← Back to Event Details
        </Link>

        <div className="booking-page-header">
          <span className="eyebrow">
            RESERVE YOUR EXPERIENCE
          </span>

          <h1>{event.title}</h1>

          <p>{event.venue}</p>

          <p>{formatDate(event.event_date)}</p>
        </div>

        <div className="booking-layout">
          <section className="booking-main-card">
            <div className="booking-section-heading">
              <div>
                <h2>
                  {isReserved
                    ? "Choose your seats"
                    : "Choose your tickets"}
                </h2>

                <p>
                  {isReserved
                    ? "Select your preferred seats from the seating layout."
                    : "Choose how many tickets you want to reserve."}
                </p>
              </div>

              <span className="booking-mode-pill">
                {isReserved
                  ? "Reserved Seating"
                  : "General Admission"}
              </span>
            </div>

            {/* RESERVED SEATING */}

            {isReserved && (
              <>
                <div className="seat-screen">
                  <span>STAGE / SCREEN</span>
                </div>

                {seatMap.length > 0 ? (
                  <div className="seat-map">
                    {seatMap.map((seat) => {
                      const selected = selectedSeats.includes(
                        seat.seatLabel
                      );

                      return (
                        <button
                          key={seat.seatLabel}
                          type="button"
                          className={[
                            "seat-button",
                            seat.status,
                            selected ? "selected" : "",
                          ].join(" ")}
                          disabled={
                            seat.status !== "available" ||
                            Boolean(activeHold) ||
                            submitting
                          }
                          onClick={() => toggleSeat(seat)}
                          aria-label={`${seat.seatLabel}, ${
                            selected ? "selected" : seat.status
                          }`}
                          aria-pressed={selected}
                        >
                          {seat.seatLabel}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state">
                    <h3>No seating layout available</h3>
                    <p>{error || "Seats could not be loaded."}</p>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={loadBookingData}
                    >
                      Refresh seats
                    </button>
                  </div>
                )}

                <div className="seat-legend">
                  <span>
                    <i className="legend-available"></i>
                    Available
                  </span>

                  <span>
                    <i className="legend-selected"></i>
                    Selected
                  </span>

                  <span>
                    <i className="legend-held"></i>
                    Temporarily held
                  </span>

                  <span>
                    <i className="legend-booked"></i>
                    Booked
                  </span>
                </div>

                <div className="selected-seat-summary">
                  <strong>Selected seats</strong>

                  <p>
                    {selectedSeats.length > 0
                      ? selectedSeats.join(", ")
                      : "No seats selected"}
                  </p>

                  <span>
                    {selectedSeats.length}{" "}
                    {selectedSeats.length === 1
                      ? "seat selected"
                      : "seats selected"}
                  </span>
                </div>
              </>
            )}

            {/* GENERAL ADMISSION */}

            {!isReserved && (
              <div className="general-ticket-section">
                <div className="ticket-quantity-box">
                  <label htmlFor="ticketQuantity">
                    Number of tickets
                  </label>

                  <input
                    id="ticketQuantity"
                    type="number"
                    min="1"
                    max={availableSeats}
                    step="1"
                    value={ticketQuantity}
                    disabled={Boolean(activeHold)}
                    onChange={(event) =>
                      setTicketQuantity(event.target.value)
                    }
                  />
                </div>

                <p>
                  Available tickets:{" "}
                  <strong>{availableSeats}</strong>
                </p>
              </div>
            )}

            {/* TEMPORARY HOLD */}

            {activeHold && (
              <div className="booking-hold-panel">
                <h3>
                  {secondsRemaining > 0
                    ? "Your seats are temporarily reserved"
                    : "Your temporary reservation has expired"}
                </h3>

                <div className="hold-countdown">
                  {formatCountdown(secondsRemaining)}
                </div>

                <p>
                  {activeHold.seats} ticket(s) temporarily reserved.
                </p>

                {activeHold.seatLabels.length > 0 && (
                  <p>
                    Selected seats:{" "}
                    {activeHold.seatLabels.join(", ")}
                  </p>
                )}

                <p className="hold-help">
                  Confirm before the countdown reaches zero. Otherwise,
                  the seats will become available again.
                </p>

                {secondsRemaining > 0 ? (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={confirmBooking}
                    disabled={submitting}
                  >
                    {submitting
                      ? "Confirming..."
                      : "Confirm Booking"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={async () => {
                      setActiveHold(null);
                      idempotencyKeyRef.current = null;
                      setSelectedSeats([]);
                      await loadBookingData();
                    }}
                  >
                    Select Seats Again
                  </button>
                )}
              </div>
            )}

            {/* BOOKING ERROR */}

            {error && (
              <div className="booking-error" role="alert">
                {error}
              </div>
            )}

            {/* ACTIONS */}

            {!activeHold && (
              <div className="booking-actions">
                <button
                  type="button"
                  className="primary-button"
                  onClick={createHold}
                  disabled={
                    submitting ||
                    availableSeats <= 0 ||
                    (isReserved && selectedSeats.length === 0)
                  }
                >
                  {submitting
                    ? "Please wait..."
                    : "Hold Seats & Continue"}
                </button>

                <Link
                  to={`/events/${event.id}`}
                  className="secondary-button"
                >
                  Cancel
                </Link>
              </div>
            )}
          </section>

          {/* BOOKING SUMMARY */}

          <aside className="booking-summary-card">
            <span className="eyebrow">
              BOOKING SUMMARY
            </span>

            <h2>{event.title}</h2>

            <div className="booking-info-row">
              <span>Event date</span>
              <strong>{formatDate(event.event_date)}</strong>
            </div>

            <div className="booking-info-row">
              <span>Venue</span>
              <strong>{event.venue}</strong>
            </div>

            <div className="booking-info-row">
              <span>Booking type</span>
              <strong>
                {isReserved
                  ? "Reserved Seating"
                  : "General Admission"}
              </strong>
            </div>

            <div className="booking-info-row">
              <span>Total capacity</span>
              <strong>{event.capacity}</strong>
            </div>

            <div className="booking-info-row">
              <span>Available</span>
              <strong className="available-seat-value">
                {availableSeats}
              </strong>
            </div>

            <div className="booking-info-row">
              <span>Selected tickets</span>
              <strong>
                {activeHold
                  ? activeHold.seats
                  : isReserved
                    ? selectedSeats.length
                    : Number(ticketQuantity) || 0}
              </strong>
            </div>

            {selectedSeats.length > 0 && !activeHold && (
              <div className="booking-selected-labels">
                <span>Chosen seats</span>
                <strong>{selectedSeats.join(", ")}</strong>
              </div>
            )}

            <p className="booking-summary-note">
              Your seats are not reserved until you create a temporary
              hold. A confirmed booking is completed only after you
              confirm that hold.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default BookingPage;
