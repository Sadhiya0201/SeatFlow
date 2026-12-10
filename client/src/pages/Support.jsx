
import { useEffect, useState } from "react";
import { apiRequest } from "../api";

function Support() {
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSupportContact() {
      try {
        setLoading(true);
        setError("");

        const response = await apiRequest("/support/contact");

        if (!response.success || !response.supportContact) {
          throw new Error(
            response.message || "Unable to load support contact."
          );
        }

        if (active) {
          setContact(response.supportContact);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSupportContact();

    return () => {
      active = false;
    };
  }, []);

  const emailLink = contact
    ? `mailto:${contact.email}?subject=${encodeURIComponent(
        "SeatFlow Support Request"
      )}&body=${encodeURIComponent(
        `Hello ${contact.name},\n\nI need assistance with...\n\nThank you.`
      )}`
    : "";

  return (
    <main
      style={{
        maxWidth: "950px",
        margin: "45px auto",
        padding: "24px",
        fontFamily: "Arial, sans-serif",
        color: "#1f2937"
      }}
    >
      <section style={{ marginBottom: "30px" }}>
        <p
          style={{
            color: "#2563eb",
            fontWeight: "bold",
            letterSpacing: "1px"
          }}
        >
          SEATFLOW HELP CENTER
        </p>

        <h1 style={{ fontSize: "32px", marginBottom: "12px" }}>
          How can we help you?
        </h1>

        <p style={{ color: "#6b7280", lineHeight: "1.7" }}>
          Have a question or facing a problem? Contact our platform
          administrator for assistance with your SeatFlow account,
          events or bookings.
        </p>
      </section>

      {loading && (
        <p>Loading support contact details...</p>
      )}

      {error && (
        <div
          style={{
            padding: "18px",
            border: "1px solid #fecaca",
            borderRadius: "10px",
            background: "#fef2f2",
            color: "#b91c1c"
          }}
        >
          <p>{error}</p>
          <p>Please refresh the page and try again.</p>
        </div>
      )}

      {contact && !loading && (
        <section
          style={{
            background: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: "14px",
            padding: "28px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.04)"
          }}
        >
          <div
            style={{
              width: "58px",
              height: "58px",
              borderRadius: "50%",
              background: "#dbeafe",
              color: "#1d4ed8",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: "bold",
              marginBottom: "18px"
            }}
          >
            {contact.name?.charAt(0)?.toUpperCase() || "A"}
          </div>

          <h2 style={{ marginBottom: "8px" }}>
            Platform Support
          </h2>

          <p style={{ color: "#6b7280", marginBottom: "22px" }}>
            Contact the SeatFlow administrator for help.
          </p>

          <div style={{ marginBottom: "18px" }}>
            <p style={{ color: "#6b7280", marginBottom: "5px" }}>
              Administrator Name
            </p>

            <strong style={{ fontSize: "18px" }}>
              {contact.name}
            </strong>
          </div>

          <div style={{ marginBottom: "25px" }}>
            <p style={{ color: "#6b7280", marginBottom: "5px" }}>
              Support Email
            </p>

            <a
              href={`mailto:${contact.email}`}
              style={{
                color: "#2563eb",
                textDecoration: "none",
                fontWeight: "600"
              }}
            >
              {contact.email}
            </a>
          </div>

          <a
            href={emailLink}
            style={{
              display: "inline-block",
              padding: "12px 22px",
              background: "#2563eb",
              color: "#ffffff",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "600"
            }}
          >
            Contact Support
          </a>
        </section>
      )}

      <section
        style={{
          marginTop: "28px",
          padding: "20px",
          borderRadius: "10px",
          background: "#f9fafb"
        }}
      >
        <h3>What can you contact us about?</h3>

        <p style={{ color: "#6b7280", lineHeight: "1.8" }}>
          Account and login problems, event-related questions,
          booking issues, cancellations and general platform
          assistance.
        </p>
      </section>
    </main>
  );
}

export default Support;
