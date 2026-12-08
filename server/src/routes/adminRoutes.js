
import express from "express";
import pool from "../db.js";
import {
  requireAuth,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All administrator endpoints require an active admin account.
router.use(requireAuth, authorizeRoles("admin"));

// =====================================
// PAGINATION HELPER
// =====================================

function getPagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(query.limit, 10) || 20)
  );

  return {
    page,
    limit,
    offset: (page - 1) * limit
  };
}


// =====================================
// ADMIN DASHBOARD STATISTICS
// GET /api/admin/dashboard
// =====================================

router.get("/dashboard", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users
         WHERE role = 'organizer')::int AS total_organizers,

        (SELECT COUNT(*) FROM users
         WHERE role = 'attendee')::int AS total_attendees,

        (SELECT COUNT(*) FROM users
         WHERE role = 'admin')::int AS total_admins,

        (SELECT COUNT(*) FROM users
         WHERE is_suspended = TRUE)::int AS suspended_accounts,

        (SELECT COUNT(*) FROM events)::int AS total_events,

        (SELECT COUNT(*) FROM events
         WHERE event_date >= NOW())::int AS upcoming_events,

        (SELECT COUNT(*) FROM bookings)::int AS total_bookings,

        (SELECT COUNT(*) FROM bookings
         WHERE status = 'confirmed')::int AS confirmed_bookings,

        (SELECT COUNT(*) FROM bookings
         WHERE status = 'cancelled')::int AS cancelled_bookings
    `);

    return res.json({
      success: true,
      stats: result.rows[0]
    });

  } catch (error) {
    console.error("Admin dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load dashboard statistics"
    });
  }
});


// =====================================
// LIST AND SEARCH USERS
// GET /api/admin/users
// =====================================

router.get("/users", async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);

    const search = (req.query.search || "").trim();
    const role = req.query.role || null;

    let suspended = null;

    if (req.query.suspended === "true") {
      suspended = true;
    } else if (req.query.suspended === "false") {
      suspended = false;
    }

    if (
      role !== null &&
      !["organizer", "attendee", "admin"].includes(role)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role"
      });
    }

    const values = [
      `%${search}%`,
      role,
      suspended,
      limit,
      offset
    ];

    const result = await pool.query(
      `SELECT
         id,
         full_name,
         email,
         role,
         is_suspended,
         created_at
       FROM users
       WHERE (
         full_name ILIKE $1
         OR email ILIKE $1
       )
       AND ($2::varchar IS NULL OR role = $2)
       AND ($3::boolean IS NULL OR is_suspended = $3)
       ORDER BY created_at DESC
       LIMIT $4 OFFSET $5`,
      values
    );

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM users
       WHERE (
         full_name ILIKE $1
         OR email ILIKE $1
       )
       AND ($2::varchar IS NULL OR role = $2)
       AND ($3::boolean IS NULL OR is_suspended = $3)`,
      [values[0], role, suspended]
    );

    return res.json({
      success: true,
      users: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(
          countResult.rows[0].total / limit
        )
      }
    });

  } catch (error) {
    console.error("Admin users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load users"
    });
  }
});


// =====================================
// SUSPEND OR REACTIVATE USER
// PATCH /api/admin/users/:id/suspension
// =====================================

router.patch("/users/:id/suspension", async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const { isSuspended } = req.body;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    if (typeof isSuspended !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isSuspended must be true or false"
      });
    }

    if (String(req.session.user.id) === String(userId)) {
      return res.status(400).json({
        success: false,
        message: "You cannot suspend your own account"
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET is_suspended = $1
       WHERE id = $2
         AND role IN ('organizer', 'attendee')
       RETURNING id, full_name, email, role, is_suspended`,
      [isSuspended, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found or cannot be modified"
      });
    }

    return res.json({
      success: true,
      message: isSuspended
        ? "Account suspended successfully"
        : "Account reactivated successfully",
      user: result.rows[0]
    });

  } catch (error) {
    console.error("Account suspension error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not update account status"
    });
  }
});


// =====================================
// LIST ALL EVENTS
// GET /api/admin/events
// =====================================

router.get("/events", async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const search = (req.query.search || "").trim();

    const result = await pool.query(
      `SELECT
         e.id,
         e.title,
         e.description,
         e.venue,
         e.event_date,
         e.capacity,
         e.booking_mode,
         e.image_url,
         e.created_at,
         e.organizer_id,
         u.full_name AS organizer_name,
         u.email AS organizer_email,
         COUNT(b.id) FILTER (
           WHERE b.status = 'confirmed'
         )::int AS confirmed_bookings,
         COUNT(b.id) FILTER (
           WHERE b.status = 'cancelled'
         )::int AS cancelled_bookings
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       LEFT JOIN bookings b ON b.event_id = e.id
       WHERE (
         e.title ILIKE $1
         OR e.venue ILIKE $1
         OR u.full_name ILIKE $1
         OR u.email ILIKE $1
       )
       GROUP BY e.id, u.id
       ORDER BY e.created_at DESC
       LIMIT $2 OFFSET $3`,
      [`%${search}%`, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       WHERE (
         e.title ILIKE $1
         OR e.venue ILIKE $1
         OR u.full_name ILIKE $1
         OR u.email ILIKE $1
       )`,
      [`%${search}%`]
    );

    return res.json({
      success: true,
      events: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(
          countResult.rows[0].total / limit
        )
      }
    });

  } catch (error) {
    console.error("Admin events error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load events"
    });
  }
});


// =====================================
// LIST ALL BOOKINGS
// GET /api/admin/bookings
// =====================================

router.get("/bookings", async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const search = (req.query.search || "").trim();
    const status = req.query.status || null;

    if (
      status !== null &&
      !["confirmed", "cancelled"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status"
      });
    }

    const result = await pool.query(
      `SELECT
         b.id,
         b.hold_id,
         b.seats,
         b.status,
         b.created_at,
         b.checked_in_at,
         b.user_id,
         attendee.full_name AS attendee_name,
         attendee.email AS attendee_email,
         b.event_id,
         e.title AS event_title,
         e.venue AS event_venue,
         e.event_date,
         organizer.full_name AS organizer_name
       FROM bookings b
       JOIN users attendee ON attendee.id = b.user_id
       JOIN events e ON e.id = b.event_id
       JOIN users organizer ON organizer.id = e.organizer_id
       WHERE (
         attendee.full_name ILIKE $1
         OR attendee.email ILIKE $1
         OR e.title ILIKE $1
         OR organizer.full_name ILIKE $1
         OR CAST(b.id AS TEXT) ILIKE $1
       )
       AND ($2::varchar IS NULL OR b.status = $2)
       ORDER BY b.created_at DESC
       LIMIT $3 OFFSET $4`,
      [`%${search}%`, status, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM bookings b
       JOIN users attendee ON attendee.id = b.user_id
       JOIN events e ON e.id = b.event_id
       JOIN users organizer ON organizer.id = e.organizer_id
       WHERE (
         attendee.full_name ILIKE $1
         OR attendee.email ILIKE $1
         OR e.title ILIKE $1
         OR organizer.full_name ILIKE $1
         OR CAST(b.id AS TEXT) ILIKE $1
       )
       AND ($2::varchar IS NULL OR b.status = $2)`,
      [`%${search}%`, status]
    );

    return res.json({
      success: true,
      bookings: result.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(
          countResult.rows[0].total / limit
        )
      }
    });

  } catch (error) {
    console.error("Admin bookings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load bookings"
    });
  }
});

export default router;
