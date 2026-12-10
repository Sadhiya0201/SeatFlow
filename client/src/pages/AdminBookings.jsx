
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
  minWidth: "220px"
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

function AdminBookings() {
  const [bookings, setBookings] = useState([]);

  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("all");

  const [pagination, setPagination] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // LOAD BOOKINGS FROM BACKEND

  async function loadBookings(page = 1) {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search: bookingSearch
      });

      if (bookingStatus !== "all") {
        params.set("status", bookingStatus);
      }

      const response = await apiRequest(
        `/admin/bookings?${params.toString()}`
      );

      setBookings(response.bookings || []);
      setPagination(response.pagination || null);

    } catch (err) {
      setError(err.message || "Unable to load bookings.");
    } finally {
      setLoading(false);
    }
  }

  // INITIAL DATA LOADING

  useEffect(() => {
    loadBookings();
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
          <h1>Booking Management</h1>

          <p style={{ color: "#6b7280" }}>
            Monitor attendee bookings across the SeatFlow platform.
          </p>
        </div>

        <button
          type="button"
          style={buttonStyle}
          disabled={loading}
          onClick={() => loadBookings()}
        >
          Refresh Bookings
        </button>
      </header>

      {/* SEARCH AND FILTERS */}

      <section style={{ marginBottom: "25px" }}>
        <h2>All Platform Bookings</h2>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            loadBookings(1);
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
            placeholder="Search booking, attendee or event"
            value={bookingSearch}
            onChange={(event) => setBookingSearch(event.target.value)}
          />

          <select
            style={inputStyle}
            value={bookingStatus}
            onChange={(event) => setBookingStatus(event.target.value)}
          >
            <option value="all">All booking statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="submit"
            style={buttonStyle}
          >
            Search Bookings
          </button>
        </form>
      </section>

      {/* LOADING */}

      {loading && (
        <p>Loading bookings...</p>
      )}

      {/* ERROR */}

      {error && (
        <p style={{ color: "#dc2626" }}>
          {error}
        </p>
      )}

      {/* BOOKINGS TABLE */}

      {!loading && !error && (
        <section style={cardStyle}>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "1000px"
              }}
            >
              <thead>
                <tr>
                  {[
                    "Booking ID",
                    "Attendee",
                    "Event",
                    "Venue",
                    "Organizer",
                    "Seats",
                    "Status",
                    "Booked At"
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
                {bookings.map((record) => (
                  <tr key={record.id}>
                    <td style={{ padding: "12px" }}>
                      #{record.id}
                    </td>

                    <td style={{ padding: "12px" }}>
                      <strong>
                        {record.attendee_name}
                      </strong>

                      <br />

                      <small>
                        {record.attendee_email}
                      </small>
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.event_title}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.event_venue}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.organizer_name}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {Array.isArray(record.seats)
                        ? record.seats.join(", ")
                        : record.seats}
                    </td>

                    <td
                      style={{
                        padding: "12px",
                        color:
                          record.status === "confirmed"
                            ? "#059669"
                            : "#dc2626",
                        fontWeight: "600"
                      }}
                    >
                      {record.status}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {formatDate(record.created_at)}
                    </td>
                  </tr>
                ))}

                {bookings.length === 0 && (
                  <tr>
                    <td
                      colSpan="8"
                      style={{
                        padding: "25px",
                        textAlign: "center"
                      }}
                    >
                      No bookings found.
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
        onPageChange={loadBookings}
      />

    </main>
  );
}

export default AdminBookings;
