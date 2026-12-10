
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

function AdminDashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/admin/dashboard");

      if (!response.success) {
        throw new Error("Unable to load dashboard statistics.");
      }

      setStats(response.stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const statistics = [
    {
      label: "Total Organizers",
      value: stats?.total_organizers,
      color: "#2563eb"
    },
    {
      label: "Total Attendees",
      value: stats?.total_attendees,
      color: "#0891b2"
    },
    {
      label: "Administrator Accounts",
      value: stats?.total_admins,
      color: "#7c3aed"
    },
    {
      label: "Suspended Accounts",
      value: stats?.suspended_accounts,
      color: "#dc2626"
    },
    {
      label: "Total Events",
      value: stats?.total_events,
      color: "#059669"
    },
    {
      label: "Upcoming Events",
      value: stats?.upcoming_events,
      color: "#d97706"
    },
    {
      label: "Total Bookings",
      value: stats?.total_bookings,
      color: "#4f46e5"
    }
  ];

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
          marginBottom: "30px"
        }}
      >
        <div>
          <h1>Administrator Dashboard</h1>

          <p style={{ color: "#6b7280" }}>
            Welcome, {user?.fullName || "Administrator"}.
            Here's your platform overview.
          </p>
        </div>

        <button
          type="button"
          style={buttonStyle}
          disabled={loading}
          onClick={loadDashboard}
        >
          {loading ? "Refreshing..." : "Refresh Dashboard"}
        </button>
      </header>

      {/* LOADING */}

      {loading && (
        <p>Loading dashboard statistics...</p>
      )}

      {/* ERROR */}

      {error && (
        <p style={{ color: "#dc2626" }}>
          {error}
        </p>
      )}

      {/* STATISTICS */}

      {stats && !loading && (
        <>
          <section>
            <h2>Platform Overview</h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "16px"
              }}
            >
              {statistics.map((item) => (
                <article
                  key={item.label}
                  style={cardStyle}
                >
                  <p
                    style={{
                      color: "#6b7280",
                      fontSize: "14px"
                    }}
                  >
                    {item.label}
                  </p>

                  <h2
                    style={{
                      color: item.color,
                      fontSize: "30px"
                    }}
                  >
                    {Number(item.value ?? 0).toLocaleString("en-IN")}
                  </h2>
                </article>
              ))}
            </div>
          </section>

          {/* BOOKING SUMMARY */}

          <section
            style={{
              ...cardStyle,
              marginTop: "25px"
            }}
          >
            <h2>Booking Overview</h2>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "50px"
              }}
            >
              <div>
                <p>Confirmed Bookings</p>

                <h2 style={{ color: "#059669" }}>
                  {stats.confirmed_bookings}
                </h2>
              </div>

              <div>
                <p>Cancelled Bookings</p>

                <h2 style={{ color: "#dc2626" }}>
                  {stats.cancelled_bookings}
                </h2>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

export default AdminDashboard;
