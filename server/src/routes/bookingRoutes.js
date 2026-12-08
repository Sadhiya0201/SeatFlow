
import express from "express";
import pool from "../db.js";
import {
  requireAuth,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

function isValidId(value) {
  return (
    (typeof value === "string" && /^[1-9]\d*$/.test(value)) ||
    (Number.isSafeInteger(value) && value > 0)
  );
}

// =====================================
// ATTENDEE - MY BOOKINGS
// =====================================

router.get(
  "/mine",
  requireAuth,
  authorizeRoles("attendee"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT
           b.id,
           b.event_id,
           b.seats,
           b.status,
           b.created_at,
           b.checked_in_at,
           e.title AS event_title,
           e.venue,
           e.event_date,
           e.image_url,
           COALESCE(
             ARRAY_AGG(hs.seat_label ORDER BY hs.seat_label)
             FILTER (WHERE hs.seat_label IS NOT NULL),
             ARRAY[]::VARCHAR[]
           ) AS seat_labels
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         LEFT JOIN hold_seats hs ON hs.hold_id = b.hold_id
         WHERE b.user_id = $1
         GROUP BY b.id, e.id
         ORDER BY b.created_at DESC`,
        [req.session.user.id]
      );

      const bookings = result.rows.map((booking) => ({
        ...booking,
        booking_reference: `SF-${String(booking.id).padStart(6, "0")}`
      }));

      return res.json({
        success: true,
        bookings
      });

    } catch (error) {
      console.error("My bookings error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve your bookings"
      });
    }
  }
);

// =====================================
// ORGANIZER - EVENT BOOKING DASHBOARD
// =====================================

router.get(
  "/organizer/events/:eventId/summary",
  requireAuth,
  authorizeRoles("organizer"),
  async (req, res) => {
    const { eventId } = req.params;
    const organizerId = req.session.user.id;

    if (!isValidId(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    let client;
    let transactionStarted = false;

    try {
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      // Confirm ownership and lock the event while refreshing holds.
      const eventResult = await client.query(
        `SELECT
           id,
           title,
           venue,
           event_date,
           capacity,
           booking_mode
         FROM events
         WHERE id = $1
           AND organizer_id = $2
         FOR UPDATE`,
        [eventId, organizerId]
      );

      if (eventResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Event not found or you do not own this event"
        });
      }

      const event = eventResult.rows[0];

      // Expire temporary holds that have passed their expiry time.
      await client.query(
        `UPDATE holds
         SET status = 'expired'
         WHERE event_id = $1
           AND status = 'held'
           AND expires_at <= NOW()`,
        [eventId]
      );

      // Remove expired seat allocations so those seats can be selected again.
      await client.query(
        `DELETE FROM hold_seats hs
         USING holds h
         WHERE hs.hold_id = h.id
           AND h.event_id = $1
           AND h.status = 'expired'`,
        [eventId]
      );

      // Calculate confirmed bookings and attendance.
      const bookingStatsResult = await client.query(
        `SELECT
           COALESCE(
             SUM(seats) FILTER (WHERE status = 'confirmed'),
             0
           )::INTEGER AS confirmed_seats,

           COUNT(*) FILTER (
             WHERE status = 'confirmed'
           )::INTEGER AS confirmed_bookings,

           COUNT(*) FILTER (
             WHERE status = 'cancelled'
           )::INTEGER AS cancelled_bookings,

           COUNT(*) FILTER (
             WHERE status = 'confirmed'
               AND checked_in_at IS NOT NULL
           )::INTEGER AS checked_in_bookings,

           COALESCE(
             SUM(seats) FILTER (
               WHERE status = 'confirmed'
                 AND checked_in_at IS NOT NULL
             ),
             0
           )::INTEGER AS checked_in_seats

         FROM bookings
         WHERE event_id = $1`,
        [eventId]
      );

      // Calculate active temporary reservations.
      const holdStatsResult = await client.query(
        `SELECT
           COALESCE(SUM(seats), 0)::INTEGER AS held_seats,
           COUNT(*)::INTEGER AS active_holds
         FROM holds
         WHERE event_id = $1
           AND status = 'held'
           AND expires_at > NOW()`,
        [eventId]
      );

      const bookingStats = bookingStatsResult.rows[0];
      const holdStats = holdStatsResult.rows[0];

      const confirmedSeats = Number(bookingStats.confirmed_seats);
      const heldSeats = Number(holdStats.held_seats);
      const totalCapacity = Number(event.capacity);

      const availableSeats = Math.max(
        0,
        totalCapacity - confirmedSeats - heldSeats
      );

      // Retrieve attendee and booking information.
      const attendeeResult = await client.query(
        `SELECT
           b.id,
           b.user_id,
           u.full_name,
           u.email,
           b.seats,
           b.status,
           b.created_at,
           b.checked_in_at,
           COALESCE(
             ARRAY_AGG(hs.seat_label ORDER BY hs.seat_label)
             FILTER (WHERE hs.seat_label IS NOT NULL),
             ARRAY[]::VARCHAR[]
           ) AS seat_labels
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         LEFT JOIN hold_seats hs ON hs.hold_id = b.hold_id
         WHERE b.event_id = $1
         GROUP BY b.id, u.id
         ORDER BY b.created_at DESC`,
        [eventId]
      );

      const attendees = attendeeResult.rows.map((booking) => ({
        ...booking,
        booking_reference: `SF-${String(booking.id).padStart(6, "0")}`
      }));

      await client.query("COMMIT");
      transactionStarted = false;

      return res.json({
        success: true,
        event: {
          ...event,
          totalCapacity
        },
        stats: {
          totalCapacity,
          confirmedSeats,
          soldSeats: confirmedSeats,
          heldSeats,
          availableSeats,
          confirmedBookings: Number(bookingStats.confirmed_bookings),
          activeHolds: Number(holdStats.active_holds),
          cancelledBookings: Number(bookingStats.cancelled_bookings),
          checkedInBookings: Number(bookingStats.checked_in_bookings),
          checkedInSeats: Number(bookingStats.checked_in_seats)
        },
        attendees
      });

    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK");
      }

      console.error("Organizer booking summary error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve event booking summary"
      });

    } finally {
      if (client) {
        client.release();
      }
    }
  }
);

// =====================================
// ORGANIZER - ATTENDEE CHECK-IN
// =====================================

router.patch(
  "/organizer/bookings/:bookingId/check-in",
  requireAuth,
  authorizeRoles("organizer"),
  async (req, res) => {
    const { bookingId } = req.params;
    const organizerId = req.session.user.id;

    if (!isValidId(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID"
      });
    }

    let client;

    try {
      client = await pool.connect();

      await client.query("BEGIN");

      // Verify that this booking belongs to an event owned by this organizer.
      const bookingResult = await client.query(
        `SELECT
           b.id,
           b.status,
           b.checked_in_at,
           e.organizer_id
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE b.id = $1
           AND e.organizer_id = $2
         FOR UPDATE OF b`,
        [bookingId, organizerId]
      );

      if (bookingResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Booking not found or you do not own this event"
        });
      }

      const booking = bookingResult.rows[0];

      if (booking.status !== "confirmed") {
        await client.query("ROLLBACK");

        return res.status(409).json({
          success: false,
          message: "Only confirmed bookings can be checked in"
        });
      }

      if (booking.checked_in_at !== null) {
        await client.query("ROLLBACK");

        return res.status(409).json({
          success: false,
          message: "This attendee has already been checked in"
        });
      }

      const checkInResult = await client.query(
        `UPDATE bookings
         SET checked_in_at = NOW(),
             checked_in_by = $1
         WHERE id = $2
           AND checked_in_at IS NULL
         RETURNING id, checked_in_at, checked_in_by`,
        [organizerId, bookingId]
      );

      await client.query("COMMIT");

      return res.json({
        success: true,
        message: "Attendee checked in successfully",
        booking: checkInResult.rows[0]
      });

    } catch (error) {
      if (client) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Check-in rollback error:", rollbackError.message);
        }
      }

      console.error("Attendee check-in error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to check in attendee"
      });

    } finally {
      if (client) {
        client.release();
      }
    }
  }
);

// =====================================
// ATTENDEE - CONFIRM BOOKING
// =====================================

router.post(
  "/confirm",
  requireAuth,
  authorizeRoles("attendee"),
  async (req, res) => {
    const { holdId } = req.body;
    const idempotencyKey = req.get("Idempotency-Key");
    const userId = req.session.user.id;

    // Validate hold ID.
    const validHoldId =
      (typeof holdId === "string" && /^[1-9]\d*$/.test(holdId)) ||
      (Number.isSafeInteger(holdId) && holdId > 0);

    if (!validHoldId) {
      return res.status(400).json({
        success: false,
        message: "A valid hold ID is required"
      });
    }

    // Validate idempotency key.
    if (
      typeof idempotencyKey !== "string" ||
      idempotencyKey.trim().length === 0 ||
      idempotencyKey.length > 255
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid Idempotency-Key header is required"
      });
    }

    const normalizedHoldId = String(holdId);
    const normalizedKey = idempotencyKey.trim();

    const requestFingerprint = JSON.stringify({
      holdId: normalizedHoldId
    });

    let client;
    let transactionStarted = false;

    try {
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      // Check whether this idempotency key has already been used.
      const keyResult = await client.query(
        `INSERT INTO idempotency_keys
           (user_id, idempotency_key, request_fingerprint)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, idempotency_key) DO NOTHING
         RETURNING id`,
        [userId, normalizedKey, requestFingerprint]
      );

      // Handle a repeated request.
      if (keyResult.rows.length === 0) {
        const existingKeyResult = await client.query(
          `SELECT id, request_fingerprint, booking_id
           FROM idempotency_keys
           WHERE user_id = $1
             AND idempotency_key = $2
           FOR UPDATE`,
          [userId, normalizedKey]
        );

        const existingKey = existingKeyResult.rows[0];

        if (
          existingKey.request_fingerprint !== requestFingerprint
        ) {
          await client.query("ROLLBACK");
          transactionStarted = false;

          return res.status(409).json({
            success: false,
            message: "This idempotency key was already used for another request"
          });
        }

        if (existingKey.booking_id !== null) {
          const bookingResult = await client.query(
            `SELECT id, hold_id, user_id, event_id,
                    seats, status, created_at
             FROM bookings
             WHERE id = $1
               AND user_id = $2`,
            [existingKey.booking_id, userId]
          );

          if (bookingResult.rows.length === 0) {
            throw new Error("Previously confirmed booking could not be found");
          }

          await client.query("COMMIT");
          transactionStarted = false;

          return res.status(200).json({
            success: true,
            message: "Booking already confirmed",
            booking: bookingResult.rows[0]
          });
        }

        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "This idempotency key is associated with an incomplete request"
        });
      }

      // Lock the attendee's hold and its event.
      const holdResult = await client.query(
        `SELECT
           h.id,
           h.user_id,
           h.event_id,
           h.seats,
           h.status,
           h.expires_at,
           (h.expires_at > NOW()) AS is_active,
           (e.event_date >= NOW()) AS is_upcoming
         FROM holds h
         JOIN events e ON e.id = h.event_id
         WHERE h.id = $1
           AND h.user_id = $2
         FOR UPDATE OF h, e`,
        [normalizedHoldId, userId]
      );

      if (holdResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Hold not found"
        });
      }

      const hold = holdResult.rows[0];

      if (hold.status !== "held" || !hold.is_active) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "This hold has expired or is no longer active"
        });
      }

      if (!hold.is_upcoming) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "This event is no longer available for booking"
        });
      }

      // Create the confirmed booking.
      const bookingResult = await client.query(
        `INSERT INTO bookings
           (hold_id, user_id, event_id, seats, status)
         VALUES ($1, $2, $3, $4, 'confirmed')
         RETURNING id, hold_id, user_id, event_id,
                   seats, status, created_at`,
        [
          hold.id,
          userId,
          hold.event_id,
          hold.seats
        ]
      );

      const booking = bookingResult.rows[0];

      // Convert the temporary hold into a confirmed hold.
      await client.query(
        `UPDATE holds
         SET status = 'confirmed'
         WHERE id = $1
           AND user_id = $2`,
        [hold.id, userId]
      );

      // Associate the booking with the idempotency key.
      await client.query(
        `UPDATE idempotency_keys
         SET booking_id = $1
         WHERE user_id = $2
           AND idempotency_key = $3`,
        [booking.id, userId, normalizedKey]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(201).json({
        success: true,
        message: "Booking confirmed successfully",
        booking
      });

    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK");
      }

      console.error("Confirm booking error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to confirm booking"
      });

    } finally {
      if (client) {
        client.release();
      }
    }
  }
);

export default router;
