
import express from "express";
import pool from "../db.js";
import { requireAuth, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();


// =====================================
// ATTENDEE - DISCOVER ALL EVENTS
// =====================================

router.get(
  "/discover",
  requireAuth,
  authorizeRoles("attendee"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT
           id,
           title,
           description,
           venue,
           event_date,
           capacity,
           created_at
         FROM events
         WHERE event_date >= NOW()
         ORDER BY event_date ASC`
      );

      return res.status(200).json({
        success: true,
        count: result.rows.length,
        events: result.rows
      });

    } catch (error) {
      console.error("Discover events error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to discover events"
      });
    }
  }
);


// =====================================
// ATTENDEE - CHECK SEAT AVAILABILITY
// =====================================

router.get(
  "/:id/availability",
  requireAuth,
  authorizeRoles("attendee"),
  async (req, res) => {
    try {
      const eventId = req.params.id;

      if (!/^[1-9]\d*$/.test(eventId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid event ID"
        });
      }

      // Mark expired holds as expired
      await pool.query(
        `UPDATE holds
         SET status = 'expired'
         WHERE event_id = $1
           AND status = 'held'
           AND expires_at <= NOW()`,
        [eventId]
      );

      // Calculate current seat availability
      const result = await pool.query(
        `SELECT
           e.id,
           e.title,
           e.capacity,
           COALESCE(
             (
               SELECT SUM(b.seats)
               FROM bookings b
               WHERE b.event_id = e.id
                 AND b.status = 'confirmed'
             ),
             0
           ) AS confirmed_seats,
           COALESCE(
             (
               SELECT SUM(h.seats)
               FROM holds h
               WHERE h.event_id = e.id
                 AND h.status = 'held'
                 AND h.expires_at > NOW()
             ),
             0
           ) AS held_seats
         FROM events e
         WHERE e.id = $1
           AND e.event_date >= NOW()`,
        [eventId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Upcoming event not found"
        });
      }

      const event = result.rows[0];

      const capacity = Number(event.capacity);
      const confirmedSeats = Number(event.confirmed_seats);
      const heldSeats = Number(event.held_seats);

      const availableSeats = Math.max(
        0,
        capacity - confirmedSeats - heldSeats
      );

      return res.status(200).json({
        success: true,
        availability: {
          eventId: event.id,
          eventTitle: event.title,
          totalCapacity: capacity,
          confirmedSeats,
          heldSeats,
          availableSeats
        }
      });

    } catch (error) {
      console.error("Check seat availability error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to check seat availability"
      });
    }
  }
);


// =====================================
// ATTENDEE - CREATE TEMPORARY SEAT HOLD
// =====================================

router.post(
  "/:id/holds",
  requireAuth,
  authorizeRoles("attendee"),
  async (req, res) => {
    const eventId = req.params.id;
    const { seats } = req.body;

    // Validate event ID
    if (!/^[1-9]\d*$/.test(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    // Validate requested seats
    if (!Number.isInteger(seats) || seats <= 0) {
      return res.status(400).json({
        success: false,
        message: "Seats must be a positive integer"
      });
    }

    let client;
    let transactionStarted = false;

    try {
      // Get a database connection
      client = await pool.connect();

      // Start transaction
      await client.query("BEGIN");
      transactionStarted = true;

      // Lock the event row to prevent simultaneous overbooking
      const eventResult = await client.query(
        `SELECT id, capacity
         FROM events
         WHERE id = $1
           AND event_date >= NOW()
         FOR UPDATE`,
        [eventId]
      );

      if (eventResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Upcoming event not found"
        });
      }

      // Mark expired holds as expired
      await client.query(
        `UPDATE holds
         SET status = 'expired'
         WHERE event_id = $1
           AND status = 'held'
           AND expires_at <= NOW()`,
        [eventId]
      );

      // Calculate confirmed bookings and active holds
      const reservedResult = await client.query(
        `SELECT
           (
             SELECT COALESCE(SUM(seats), 0)
             FROM bookings
             WHERE event_id = $1
               AND status = 'confirmed'
           )
           +
           (
             SELECT COALESCE(SUM(seats), 0)
             FROM holds
             WHERE event_id = $1
               AND status = 'held'
               AND expires_at > NOW()
           ) AS reserved_seats`,
        [eventId]
      );

      const capacity = Number(eventResult.rows[0].capacity);

      const reservedSeats = Number(
        reservedResult.rows[0].reserved_seats
      );

      const availableSeats = capacity - reservedSeats;

      // Check whether enough seats are available
      if (seats > availableSeats) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: `Only ${Math.max(0, availableSeats)} seats are available`
        });
      }

      // Create a temporary hold for 10 minutes
      const holdResult = await client.query(
        `INSERT INTO holds
           (user_id, event_id, seats, status, expires_at)
         VALUES
           ($1, $2, $3, 'held', NOW() + INTERVAL '10 minutes')
         RETURNING id, user_id, event_id, seats, status,
                   expires_at, created_at`,
        [
          req.session.user.id,
          eventId,
          seats
        ]
      );

      // Commit transaction
      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(201).json({
        success: true,
        message: "Seats held successfully for 10 minutes",
        hold: holdResult.rows[0]
      });

    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK");
      }

      console.error("Create seat hold error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to hold seats"
      });

    } finally {
      if (client) {
        client.release();
      }
    }
  }
);


// =====================================
// ATTENDEE - VIEW EVENT DETAILS
// =====================================

router.get(
  "/:id",
  requireAuth,
  authorizeRoles("attendee"),
  async (req, res) => {
    try {
      const eventId = req.params.id;

      if (!/^[1-9]\d*$/.test(eventId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid event ID"
        });
      }

      const result = await pool.query(
        `SELECT
           id,
           title,
           description,
           venue,
           event_date,
           capacity,
           created_at
         FROM events
         WHERE id = $1
           AND event_date >= NOW()`,
        [eventId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Upcoming event not found"
        });
      }

      return res.status(200).json({
        success: true,
        event: result.rows[0]
      });

    } catch (error) {
      console.error("Fetch event details error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch event details"
      });
    }
  }
);


// =====================================
// ORGANIZER - CREATE EVENT
// =====================================

router.post(
  "/",
  requireAuth,
  authorizeRoles("organizer"),
  async (req, res) => {
    try {
      const { title, description, venue, eventDate, capacity } = req.body;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof venue !== "string" ||
        !venue.trim() ||
        !eventDate ||
        !Number.isInteger(capacity) ||
        capacity <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid title, venue, event date, and positive integer capacity"
        });
      }

      const parsedEventDate = new Date(eventDate);

      if (Number.isNaN(parsedEventDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid event date"
        });
      }

      const result = await pool.query(
        `INSERT INTO events
          (organizer_id, title, description, venue, event_date, capacity)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, organizer_id, title, description, venue, event_date, capacity, created_at`,
        [
          req.session.user.id,
          title.trim(),
          typeof description === "string" ? description.trim() : null,
          venue.trim(),
          parsedEventDate,
          capacity
        ]
      );

      return res.status(201).json({
        success: true,
        message: "Event created successfully",
        event: result.rows[0]
      });

    } catch (error) {
      console.error("Create event error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to create event"
      });
    }
  }
);


// =====================================
// ORGANIZER - GET OWN EVENTS
// =====================================

router.get(
  "/",
  requireAuth,
  authorizeRoles("organizer"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT id, organizer_id, title, description, venue,
                event_date, capacity, created_at
         FROM events
         WHERE organizer_id = $1
         ORDER BY created_at DESC`,
        [req.session.user.id]
      );

      return res.status(200).json({
        success: true,
        count: result.rows.length,
        events: result.rows
      });

    } catch (error) {
      console.error("Fetch events error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch events"
      });
    }
  }
);


// =====================================
// ORGANIZER - UPDATE EVENT
// =====================================

router.put(
  "/:id",
  requireAuth,
  authorizeRoles("organizer"),
  async (req, res) => {
    const eventId = req.params.id;
    const { title, description, venue, eventDate, capacity } = req.body;

    if (!/^[1-9]\d*$/.test(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof venue !== "string" ||
      !venue.trim() ||
      !eventDate ||
      !Number.isInteger(capacity) ||
      capacity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid event details"
      });
    }

    const parsedEventDate = new Date(eventDate);

    if (Number.isNaN(parsedEventDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid event date"
      });
    }

    let client;

    try {
      client = await pool.connect();

      await client.query("BEGIN");

      const eventResult = await client.query(
        `SELECT id
         FROM events
         WHERE id = $1 AND organizer_id = $2
         FOR UPDATE`,
        [eventId, req.session.user.id]
      );

      if (eventResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Event not found or you do not have permission to update it"
        });
      }

      const reservedResult = await client.query(
        `SELECT
          (
            SELECT COALESCE(SUM(seats), 0)
            FROM bookings
            WHERE event_id = $1 AND status = 'confirmed'
          )
          +
          (
            SELECT COALESCE(SUM(seats), 0)
            FROM holds
            WHERE event_id = $1
              AND status = 'held'
              AND expires_at > NOW()
          ) AS reserved_seats`,
        [eventId]
      );

      const reservedSeats = Number(
        reservedResult.rows[0].reserved_seats
      );

      if (capacity < reservedSeats) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: `Capacity cannot be less than ${reservedSeats} already reserved seats`
        });
      }

      const result = await client.query(
        `UPDATE events
         SET title = $1,
             description = $2,
             venue = $3,
             event_date = $4,
             capacity = $5
         WHERE id = $6 AND organizer_id = $7
         RETURNING id, organizer_id, title, description, venue,
                   event_date, capacity, created_at`,
        [
          title.trim(),
          typeof description === "string" ? description.trim() : null,
          venue.trim(),
          parsedEventDate,
          capacity,
          eventId,
          req.session.user.id
        ]
      );

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: "Event updated successfully",
        event: result.rows[0]
      });

    } catch (error) {
      if (client) {
        await client.query("ROLLBACK");
      }

      console.error("Update event error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to update event"
      });

    } finally {
      if (client) {
        client.release();
      }
    }
  }
);


// =====================================
// ORGANIZER - DELETE EVENT
// =====================================

router.delete(
  "/:id",
  requireAuth,
  authorizeRoles("organizer"),
  async (req, res) => {
    try {
      const eventId = req.params.id;

      if (!/^[1-9]\d*$/.test(eventId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid event ID"
        });
      }

      const result = await pool.query(
        `DELETE FROM events
         WHERE id = $1 AND organizer_id = $2
         RETURNING id, title`,
        [eventId, req.session.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Event not found or you do not have permission to delete it"
        });
      }

      return res.status(200).json({
        success: true,
        message: "Event deleted successfully",
        event: result.rows[0]
      });

    } catch (error) {
      console.error("Delete event error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to delete event"
      });
    }
  }
);

export default router;
