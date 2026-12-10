
import { useEffect, useState } from "react";
import { apiRequest } from "../api";

const cardStyle = {
  background: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "12px",
  padding: "20px"
};

const buttonStyle = {
  padding: "9px 14px",
  border: "none",
  borderRadius: "7px",
  background: "#2563eb",
  color: "#ffffff",
  cursor: "pointer"
};

const inputStyle = {
  padding: "10px 12px",
  border: "1px solid #d1d5db",
  borderRadius: "7px",
  minWidth: "240px"
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN");
}

function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "15px",
        marginTop: "20px"
      }}
    >
      <button
        type="button"
        style={buttonStyle}
        disabled={pagination.page <= 1}
        onClick={() => onPageChange(pagination.page - 1)}
      >
        Previous
      </button>

      <span>
        Page {pagination.page} of {pagination.totalPages}
      </span>

      <button
        type="button"
        style={buttonStyle}
        disabled={pagination.page >= pagination.totalPages}
        onClick={() => onPageChange(pagination.page + 1)}
      >
        Next
      </button>
    </div>
  );
}

function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [eventSearch, setEventSearch] = useState("");

  const [pagination, setPagination] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // LOAD EVENTS FROM BACKEND

  async function loadEvents(page = 1) {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search: eventSearch
      });

      const response = await apiRequest(
        `/admin/events?${params.toString()}`
      );

      setEvents(response.events || []);
      setPagination(response.pagination || null);

    } catch (err) {
      setError(err.message || "Unable to load events.");
    } finally {
      setLoading(false);
    }
  }

  // INITIAL DATA LOADING

  useEffect(() => {
    loadEvents();
  }, []);

  return (
    <main
      style={{
        maxWidth: "1250px",
        margin: "35px auto",
        padding: "24px",
        fontFamily: "Arial, sans-serif",
        color: "#1f2937"
      }}
    >

      {/* HEADER */}

      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "25px"
        }}
      >
        <div>
          <h1>Event Management</h1>

          <p style={{ color: "#6b7280" }}>
            Monitor all events created on the SeatFlow platform.
          </p>
        </div>

        <button
          type="button"
          style={buttonStyle}
          disabled={loading}
          onClick={() => loadEvents()}
        >
          Refresh Events
        </button>
      </header>

      {/* SEARCH */}

      <section style={{ marginBottom: "25px" }}>
        <h2>All Platform Events</h2>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            loadEvents(1);
          }}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            margin: "20px 0"
          }}
        >
          <input
            type="text"
            style={inputStyle}
            placeholder="Search event, venue or organizer"
            value={eventSearch}
            onChange={(event) => setEventSearch(event.target.value)}
          />

          <button
            type="submit"
            style={buttonStyle}
          >
            Search Events
          </button>
        </form>
      </section>

      {/* LOADING */}

      {loading && (
        <p>Loading events...</p>
      )}

      {/* ERROR */}

      {error && (
        <p style={{ color: "#dc2626" }}>
          {error}
        </p>
      )}

      {/* EVENTS TABLE */}

      {!loading && !error && (
        <section style={cardStyle}>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "950px"
              }}
            >
              <thead>
                <tr>
                  {[
                    "Event",
                    "Venue",
                    "Date",
                    "Organizer",
                    "Capacity",
                    "Confirmed",
                    "Cancelled"
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        textAlign: "left",
                        padding: "12px",
                        borderBottom: "1px solid #e5e7eb"
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {events.map((record) => (
                  <tr key={record.id}>
                    <td style={{ padding: "12px" }}>
                      <strong>{record.title}</strong>
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.venue || "—"}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {formatDate(record.event_date)}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.organizer_name || "—"}

                      <br />

                      <small>
                        {record.organizer_email || ""}
                      </small>
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.capacity ?? "—"}
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        color: "#059669",
                        fontWeight: "600"
                      }}
                    >
                      {record.confirmed_bookings ?? 0}
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        color: "#dc2626",
                        fontWeight: "600"
                      }}
                    >
                      {record.cancelled_bookings ?? 0}
                    </td>
                  </tr>
                ))}

                {events.length === 0 && (
                  <tr>
                    <td
                      colSpan="7"
                      style={{
                        padding: "25px",
                        textAlign: "center"
                      }}
                    >
                      No events found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* PAGINATION */}

      <Pagination
        pagination={pagination}
        onPageChange={loadEvents}
      />

    </main>
  );
}

export default AdminEvents;
