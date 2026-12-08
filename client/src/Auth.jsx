
import { useState } from "react";
import { apiRequest } from "./api";
import "./Auth.css";

function Auth({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("attendee");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      if (mode === "register") {
        await apiRequest("/auth/register", {
          method: "POST",
          body: JSON.stringify({
            fullName,
            email,
            password,
            role,
          }),
        });

        setMessage("Registration successful. Please log in.");
        setMode("login");
        setPassword("");
        setRole("attendee");
      } else {
        const data = await apiRequest("/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
            role,
          }),
        });

        onLogin(data.user);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setMode(mode === "login" ? "register" : "login");
    setMessage("");
    setPassword("");
    setRole("attendee");
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <a href="#home" className="auth-brand">
          <span className="brand-icon">S</span>
          <span>SeatFlow</span>
        </a>

        <h1>
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>

        <p className="auth-description">
          {mode === "login"
            ? "Log in to discover and reserve exciting events."
            : "Join SeatFlow and start exploring new experiences."}
        </p>

        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <label>
              Full name
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Enter your full name"
                required
              />
            </label>
          )}

          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              minLength={mode === "register" ? 8 : undefined}
              required
            />
          </label>

          <label>
            Account type
            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
              required
            >
              <option value="attendee">Attendee</option>
              <option value="organizer">Organizer</option>

              {mode === "login" && (
                <option value="admin">Administrator</option>
              )}
            </select>
          </label>

          {message && (
            <p className="auth-message" role="status">
              {message}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Log in"
                : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}

          <button type="button" onClick={switchMode}>
            {mode === "login" ? "Sign up" : "Log in"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default Auth;
