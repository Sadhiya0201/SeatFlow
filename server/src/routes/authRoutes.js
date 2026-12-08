
import express from "express";
import bcrypt from "bcrypt";
import pool from "../db.js";

const router = express.Router();

// =====================================
// PUBLIC REGISTRATION
// Admin registration is intentionally disabled.
// =====================================

router.post("/register", async (req, res) => {
  try {
    const { fullName, email, password, role } = req.body;

    if (!fullName || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    if (!["organizer", "attendee"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be organizer or attendee"
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
      `INSERT INTO users
       (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, role, created_at`,
      [fullName.trim(), normalizedEmail, passwordHash, role]
    );

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      user: result.rows[0]
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
});


// =====================================
// LOGIN
// Supports attendee, organizer, and admin.
// Admin accounts must be created separately.
// =====================================

router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password ||
      !["organizer", "attendee", "admin"].includes(role)
    ) {
      return res.status(400).json({
        success: false,
        message: "Email, password, and account type are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const result = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const user = result.rows[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Block suspended accounts.
    if (user.is_suspended) {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Contact the administrator."
      });
    }

    if (user.role !== role) {
      return res.status(403).json({
        success: false,
        message: "Selected account type does not match this account."
      });
    }

    req.session.regenerate((error) => {
      if (error) {
        console.error("Session error:", error.message);

        return res.status(500).json({
          success: false,
          message: "Login failed"
        });
      }

      req.session.user = {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role
      };

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Session save error:", saveError.message);

          return res.status(500).json({
            success: false,
            message: "Login failed"
          });
        }

        return res.status(200).json({
          success: true,
          message: "Login successful",
          user: req.session.user
        });
      });
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
});


// =====================================
// CURRENT SESSION
// Verifies account status directly in PostgreSQL.
// =====================================

router.get("/me", async (req, res) => {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        message: "Not logged in"
      });
    }

    const result = await pool.query(
      `SELECT id, full_name, email, role, is_suspended
       FROM users
       WHERE id = $1`,
      [req.session.user.id]
    );

    if (result.rows.length === 0) {
      req.session.destroy(() => {});

      return res.status(401).json({
        success: false,
        message: "Account not found. Please log in again."
      });
    }

    const user = result.rows[0];

    if (user.is_suspended) {
      req.session.destroy(() => {});

      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Contact the administrator."
      });
    }

    const sessionUser = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role
    };

    req.session.user = sessionUser;

    return res.status(200).json({
      success: true,
      user: sessionUser
    });

  } catch (error) {
    console.error("Session verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not verify current session"
    });
  }
});


// =====================================
// LOGOUT
// =====================================

router.post("/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error("Logout error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Logout failed"
      });
    }

    res.clearCookie("connect.sid");

    return res.status(200).json({
      success: true,
      message: "Logout successful"
    });
  });
});

export default router;
