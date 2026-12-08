function AdminDashboard({ user }) {
  return (
    <main style={{
      maxWidth: "1200px",
      margin: "60px auto",
      padding: "30px",
      fontFamily: "Arial, sans-serif"
    }}>
      <h1>Administrator Dashboard</h1>

      <p>
        Welcome, {user?.fullName || "Administrator"}.
      </p>

      <section style={{
        marginTop: "30px",
        padding: "30px",
        border: "1px solid #e0e0e0",
        borderRadius: "12px",
        background: "#ffffff"
      }}>
        <h2>Platform Management</h2>

        <p>
          The administrator dashboard is currently under development.
        </p>

        <p>
          User management, event monitoring, booking management,
          and platform statistics will be available here.
        </p>
      </section>
    </main>
  );
}

export default AdminDashboard;