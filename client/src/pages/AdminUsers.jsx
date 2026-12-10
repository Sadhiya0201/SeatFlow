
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
  minWidth: "180px"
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

function AdminUsers() {
  const [users, setUsers] = useState([]);

  const [userSearch, setUserSearch] = useState("");
  const [userRole, setUserRole] = useState("all");
  const [userSuspended, setUserSuspended] = useState("all");

  const [pagination, setPagination] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState(null);

  // LOAD USERS FROM BACKEND

  async function loadUsers(page = 1) {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search: userSearch
      });

      if (userRole !== "all") {
        params.set("role", userRole);
      }

      if (userSuspended !== "all") {
        params.set("suspended", userSuspended);
      }

      const response = await apiRequest(
        `/admin/users?${params.toString()}`
      );

      setUsers(response.users || []);
      setPagination(response.pagination || null);

    } catch (err) {
      setError(err.message || "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }

  // SUSPEND OR REACTIVATE USER

  async function updateUserStatus(userRecord) {
    const nextStatus = !userRecord.is_suspended;

    const confirmed = window.confirm(
      nextStatus
        ? `Are you sure you want to suspend ${userRecord.full_name}?`
        : `Are you sure you want to reactivate ${userRecord.full_name}?`
    );

    if (!confirmed) return;

    try {
      setActionMessage("");
      setActionError("");
      setUpdatingUserId(userRecord.id);

      const response = await apiRequest(
        `/admin/users/${userRecord.id}/suspension`,
        {
          method: "PATCH",
          body: JSON.stringify({
            isSuspended: nextStatus
          })
        }
      );

      setActionMessage(
        response.message || "User account updated successfully."
      );

      await loadUsers(pagination?.page || 1);

    } catch (err) {
      setActionError(
        err.message || "Unable to update user account."
      );
    } finally {
      setUpdatingUserId(null);
    }
  }

  // INITIAL DATA LOADING

  useEffect(() => {
    loadUsers();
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
          <h1>User Management</h1>

          <p style={{ color: "#6b7280" }}>
            Manage attendee, organizer and administrator accounts.
          </p>
        </div>

        <button
          type="button"
          style={buttonStyle}
          disabled={loading}
          onClick={() => loadUsers()}
        >
          Refresh Users
        </button>
      </header>

      {/* ACTION MESSAGES */}

      {actionMessage && (
        <p style={{ color: "#047857" }}>
          {actionMessage}
        </p>
      )}

      {actionError && (
        <p style={{ color: "#dc2626" }}>
          {actionError}
        </p>
      )}

      {/* USER SEARCH AND FILTERS */}

      <section style={{ marginBottom: "25px" }}>
        <h2>Manage Accounts</h2>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            setActionMessage("");
            setActionError("");
            loadUsers(1);
          }}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            margin: "20px 0"
          }}
        >
          <input
            style={inputStyle}
            placeholder="Search name or email"
            value={userSearch}
            onChange={(event) => setUserSearch(event.target.value)}
          />

          <select
            style={inputStyle}
            value={userRole}
            onChange={(event) => setUserRole(event.target.value)}
          >
            <option value="all">All roles</option>
            <option value="attendee">Attendees</option>
            <option value="organizer">Organizers</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            style={inputStyle}
            value={userSuspended}
            onChange={(event) => setUserSuspended(event.target.value)}
          >
            <option value="all">All account statuses</option>
            <option value="false">Active</option>
            <option value="true">Suspended</option>
          </select>

          <button
            type="submit"
            style={buttonStyle}
          >
            Search Users
          </button>
        </form>
      </section>

      {/* LOADING */}

      {loading && (
        <p>Loading users...</p>
      )}

      {/* ERROR */}

      {error && (
        <p style={{ color: "#dc2626" }}>
          {error}
        </p>
      )}

      {/* USERS TABLE */}

      {!loading && !error && (
        <section style={cardStyle}>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "750px"
              }}
            >
              <thead>
                <tr>
                  {[
                    "Name",
                    "Email",
                    "Role",
                    "Status",
                    "Joined",
                    "Action"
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
                {users.map((record) => (
                  <tr key={record.id}>
                    <td style={{ padding: "12px" }}>
                      {record.full_name}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.email}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.role}
                    </td>

                    <td style={{ padding: "12px" }}>
                      <span
                        style={{
                          color: record.is_suspended
                            ? "#dc2626"
                            : "#059669",
                          fontWeight: "600"
                        }}
                      >
                        {record.is_suspended
                          ? "Suspended"
                          : "Active"}
                      </span>
                    </td>

                    <td style={{ padding: "12px" }}>
                      {formatDate(record.created_at)}
                    </td>

                    <td style={{ padding: "12px" }}>
                      {record.role === "admin" ? (
                        <span>Protected</span>
                      ) : (
                        <button
                          type="button"
                          style={{
                            ...buttonStyle,
                            background: record.is_suspended
                              ? "#059669"
                              : "#dc2626"
                          }}
                          disabled={
                            updatingUserId === record.id
                          }
                          onClick={() => updateUserStatus(record)}
                        >
                          {updatingUserId === record.id
                            ? "Updating..."
                            : record.is_suspended
                              ? "Reactivate"
                              : "Suspend"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}

                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan="6"
                      style={{ padding: "20px", textAlign: "center" }}
                    >
                      No users found.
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
        onPageChange={loadUsers}
      />

    </main>
  );
}

export default AdminUsers;
