
import { useEffect, useState } from "react";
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

function ExploreEvents() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError("");

      try {
        const data = await apiRequest("/events/discover");

        if (active) {
          setEvents(data.events || []);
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

    loadEvents();

    return () => {
      active = false;
    };
  }, []);

  const filteredEvents = events.filter((event) => {
    const searchText = search.trim().toLowerCase();

    return (
      event.title.toLowerCase().includes(searchText) ||
      event.venue.toLowerCase().includes(searchText)
    );
  });

  return (
    <main>
      <section className="hero-section">
        <div className="hero-content">
          <span className="eyebrow">
            YOUR NEXT EXPERIENCE STARTS HERE
          </span>

          <h1>
            Discover events.
            <br />
            <span>Make memories.</span>
          </h1>

          <p className="hero-description">
            Find exciting events, explore experiences,
            and reserve your tickets with SeatFlow.
          </p>

          <div className="hero-note">
            <span className="status-dot"></span>
            Find your next experience
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-card main-visual-card">
            <div className="visual-top">
              <span>SEATFLOW EXPERIENCE</span>
              <span className="visual-live">● Live platform</span>
            </div>

            <div className="visual-art">
              <div className="ticket-illustration">
                <span>SEAT</span>
                <strong>FLOW</strong>
              </div>

              <span className="floating-star star-one">✦</span>
              <span className="floating-star star-two">✧</span>
              <span className="floating-star star-three">✦</span>
            </div>

            <div className="visual-bottom">
              <div>
                <p>Every seat has a story</p>
                <h3>Your experience awaits.</h3>
              </div>

              <span className="round-arrow">↗</span>
            </div>
          </div>
        </div>
      </section>

      <section className="events-section">
        <div className="events-container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                FIND YOUR NEXT EXPERIENCE
              </span>

              <h2>Explore Events</h2>

              <p>
                Browse upcoming events and open an event
                to view its details and reserve tickets.
              </p>
            </div>

            <span className="event-count">
              {filteredEvents.length}{" "}
              {filteredEvents.length === 1 ? "event" : "events"}
            </span>
          </div>

          <div className="event-controls">
            <div className="search-box">
              <span className="search-icon">⌕</span>

              <input
                type="text"
                placeholder="Search by event name or venue"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <p className="loading-message">
              Loading upcoming events...
            </p>
          ) : error ? (
            <div className="empty-state">
              <h3>Unable to load events</h3>
              <p>{error}</p>

              <button
                type="button"
                className="primary-button"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </div>
          ) : filteredEvents.length > 0 ? (
            <div className="event-grid">
              {filteredEvents.map((event) => (
                <Link
                  to={`/events/${event.id}`}
                  className="event-card event-card-link"
                  key={event.id}
                  aria-label={`View details for ${event.title}`}
                >
                  <div className="event-art blue">
                    {event.image_url ? (
                      <img
                        className="event-card-image"
                        src={getImageUrl(event.image_url)}
                        alt={event.title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="event-ticket-mark">
                        SF
                      </div>
                    )}

                    <span className="event-category">
                      Upcoming event
                    </span>
                  </div>

                  <div className="event-details">
                    <h3>{event.title}</h3>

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
                      {event.booking_mode === "reserved"
                        ? "Reserved Seating"
                        : "General Admission"}
                    </p>

                    {event.description && (
                      <p className="event-description">
                        {event.description}
                      </p>
                    )}

                    <div className="event-footer">
                      <span>{event.capacity} seats total</span>

                      <strong className="event-view-link">
                        View Event →
                      </strong>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">SF</div>

              <h3>
                {search
                  ? "No matching events found"
                  : "No upcoming events available"}
              </h3>

              <p>
                {search
                  ? "Try searching with a different event name or venue."
                  : "Please check again later for new events."}
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default ExploreEvents;
