
import express from "express";
import pool from "../db.js";
import { requireAuth, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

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

    // Validate hold ID
    const validHoldId =
      (typeof holdId === "string" && /^[1-9]\d*$/.test(holdId)) ||
      (Number.isSafeInteger(holdId) && holdId > 0);

    if (!validHoldId) {
      return res.status(400).json({
        success: false,
        message: "A valid hold ID is required"
      });
    }

    // Validate idempotency key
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

    // Identify the request associated with this key
    const requestFingerprint = JSON.stringify({
      holdId: normalizedHoldId
    });

    let client;
    let transactionStarted = false;

    try {
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      // Check whether this idempotency key has been used
      const keyResult = await client.query(
        `INSERT INTO idempotency_keys
           (user_id, idempotency_key, request_fingerprint)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, idempotency_key) DO NOTHING
         RETURNING id`,
        [userId, normalizedKey, requestFingerprint]
      );

      // Handle a repeated request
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

        // The same key cannot be reused for a different hold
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

        // Return the original booking for a repeated request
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

      // Lock the attendee's hold and its event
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

      // Check whether the hold is still active
      if (hold.status !== "held" || !hold.is_active) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "This hold has expired or is no longer active"
        });
      }

      // Do not confirm bookings for past events
      if (!hold.is_upcoming) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "This event is no longer available for booking"
        });
      }

      // Create the confirmed booking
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

      // Change the temporary hold into a confirmed hold
      await client.query(
        `UPDATE holds
         SET status = 'confirmed'
         WHERE id = $1
           AND user_id = $2`,
        [hold.id, userId]
      );

      // Save the booking against the idempotency key
      await client.query(
        `UPDATE idempotency_keys
         SET booking_id = $1
         WHERE user_id = $2
           AND idempotency_key = $3`,
        [booking.id, userId, normalizedKey]
      );

      // Commit all booking changes together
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
