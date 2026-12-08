
import express from "express";
import fs from "fs/promises";
import path from "path";

import pool from "../db.js";
import {
  requireAuth,
  authorizeRoles
} from "../middleware/authMiddleware.js";
import uploadEventImage from "../middleware/uploadMiddleware.js";

const router = express.Router();

// =====================================
// SEAT LABEL GENERATOR
// =====================================

// Generates labels such as A1, A2 ... Z1, AA1, AB1.
function getRowLabel(index) {
  let label = "";
  let number = index + 1;

  while (number > 0) {
    const remainder = (number - 1) % 26;
    label = String.fromCharCode(65 + remainder) + label;
    number = Math.floor((number - 1) / 26);
  }

  return label;
}

function generateSeatLabels(capacity) {
  const labels = [];

  for (let index = 0; index < capacity; index++) {
    const row = getRowLabel(Math.floor(index / 10));
    const seatNumber = (index % 10) + 1;

    labels.push(`${row}${seatNumber}`);
  }

  return labels;
}

// =====================================
// IMAGE UPLOAD ERROR HANDLING
// =====================================

const uploadSingleImage = (req, res, next) => {
  uploadEventImage.single("image")(req, res, (error) => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          success: false,
          message: "Image size must not exceed 5 MB"
        });
      }

      if (error.code === "LIMIT_FILE_COUNT") {
        return res.status(400).json({
          success: false,
          message: "Only one image can be uploaded"
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message || "Image upload failed"
      });
    }

    next();
  });
};

// =====================================
// IMAGE FILE CLEANUP
// =====================================

const deleteUploadedFile = async (imageUrl) => {
  if (!imageUrl) return;

  const filename = path.basename(imageUrl);
  const filePath = path.join(
    process.cwd(),
    "uploads",
    filename
  );

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Image cleanup error:", error.message);
    }
  }
};

// =====================================
// EXPIRE OLD HOLDS AND RELEASE THEIR SEATS
// =====================================

async function expireEventHolds(client, eventId) {
  await client.query(
    `UPDATE holds
     SET status = 'expired'
     WHERE event_id = $1
       AND status = 'held'
       AND expires_at <= NOW()`,
    [eventId]
  );

  await client.query(
    `DELETE FROM hold_seats hs
     USING holds h
     WHERE hs.hold_id = h.id
       AND h.event_id = $1
       AND h.status = 'expired'`,
    [eventId]
  );
}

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
           booking_mode,
           image_url,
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

      const client = await pool.connect();

      try {
        await expireEventHolds(client, eventId);
      } finally {
        client.release();
      }

      const result = await pool.query(
        `SELECT
           e.id,
           e.title,
           e.capacity,
           e.booking_mode,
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
          bookingMode: event.booking_mode,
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
// ATTENDEE - VIEW INDIVIDUAL SEAT MAP
// =====================================

router.get(
  "/:id/seats",
  requireAuth,
  authorizeRoles("attendee"),
  async (req, res) => {
    const eventId = req.params.id;

    if (!/^[1-9]\d*$/.test(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    let client;

    try {
      client = await pool.connect();

      await expireEventHolds(client, eventId);

      const eventResult = await client.query(
        `SELECT
           id,
           title,
           capacity,
           booking_mode,
           event_date
         FROM events
         WHERE id = $1
           AND event_date >= NOW()`,
        [eventId]
      );

      if (eventResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Upcoming event not found"
        });
      }

      const event = eventResult.rows[0];

      if (event.booking_mode !== "reserved") {
        return res.status(400).json({
          success: false,
          message: "This event uses General Admission, not Reserved Seating"
        });
      }

      const seatResult = await client.query(
        `SELECT
           hs.seat_label,
           h.status AS hold_status,
           h.expires_at
         FROM hold_seats hs
         JOIN holds h ON h.id = hs.hold_id
         WHERE hs.event_id = $1
           AND (
             h.status = 'confirmed'
             OR (
               h.status = 'held'
               AND h.expires_at > NOW()
             )
           )`,
        [eventId]
      );

      const occupiedSeats = new Map();

      for (const row of seatResult.rows) {
        occupiedSeats.set(
          row.seat_label,
          row.hold_status === "confirmed" ? "booked" : "held"
        );
      }

      const seats = generateSeatLabels(Number(event.capacity)).map(
        (seatLabel) => ({
          seatLabel,
          status: occupiedSeats.get(seatLabel) || "available"
        })
      );

      return res.status(200).json({
        success: true,
        event: {
          id: event.id,
          title: event.title,
          capacity: Number(event.capacity),
          bookingMode: event.booking_mode
        },
        seats,
        summary: {
          total: seats.length,
          available: seats.filter(
            (seat) => seat.status === "available"
          ).length,
          held: seats.filter(
            (seat) => seat.status === "held"
          ).length,
          booked: seats.filter(
            (seat) => seat.status === "booked"
          ).length
        }
      });

    } catch (error) {
      console.error("Fetch seat map error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch seat map"
      });

    } finally {
      if (client) client.release();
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
    const { seats, seatLabels } = req.body;

    if (!/^[1-9]\d*$/.test(eventId)) {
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

      const eventResult = await client.query(
        `SELECT id, capacity, booking_mode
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

      const event = eventResult.rows[0];
      let requestedSeats;

      if (event.booking_mode === "reserved") {
        if (
          !Array.isArray(seatLabels) ||
          seatLabels.length === 0 ||
          !seatLabels.every(
            (label) => typeof label === "string"
          )
        ) {
          await client.query("ROLLBACK");
          transactionStarted = false;

          return res.status(400).json({
            success: false,
            message: "Select at least one valid seat"
          });
        }

        if (new Set(seatLabels).size !== seatLabels.length) {
          await client.query("ROLLBACK");
          transactionStarted = false;

          return res.status(400).json({
            success: false,
            message: "Duplicate seat selections are not allowed"
          });
        }

        const validLabels = new Set(
          generateSeatLabels(Number(event.capacity))
        );

        if (!seatLabels.every((label) => validLabels.has(label))) {
          await client.query("ROLLBACK");
          transactionStarted = false;

          return res.status(400).json({
            success: false,
            message: "One or more selected seats are invalid"
          });
        }

        requestedSeats = seatLabels.length;

      } else {
        if (
          !Number.isInteger(seats) ||
          seats <= 0
        ) {
          await client.query("ROLLBACK");
          transactionStarted = false;

          return res.status(400).json({
            success: false,
            message: "Seats must be a positive integer"
          });
        }

        if (seatLabels !== undefined) {
          await client.query("ROLLBACK");
          transactionStarted = false;

          return res.status(400).json({
            success: false,
            message: "Individual seat labels are not used for General Admission"
          });
        }

        requestedSeats = seats;
      }

      await expireEventHolds(client, eventId);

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

      const capacity = Number(event.capacity);
      const reservedSeats = Number(
        reservedResult.rows[0].reserved_seats
      );

      const availableSeats = capacity - reservedSeats;

      if (requestedSeats > availableSeats) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: `Only ${Math.max(0, availableSeats)} seats are available`
        });
      }

      if (event.booking_mode === "reserved") {
        const occupiedResult = await client.query(
          `SELECT hs.seat_label
           FROM hold_seats hs
           JOIN holds h ON h.id = hs.hold_id
           WHERE hs.event_id = $1
             AND hs.seat_label = ANY($2::varchar[])
             AND (
               h.status = 'confirmed'
               OR (
                 h.status = 'held'
                 AND h.expires_at > NOW()
               )
             )`,
          [eventId, seatLabels]
        );

        if (occupiedResult.rows.length > 0) {
          const occupiedLabels = occupiedResult.rows.map(
            (row) => row.seat_label
          );

          await client.query("ROLLBACK");
          transactionStarted = false;

          return res.status(409).json({
            success: false,
            message: "Some selected seats are no longer available",
            unavailableSeats: occupiedLabels
          });
        }
      }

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
          requestedSeats
        ]
      );

      const hold = holdResult.rows[0];

      if (event.booking_mode === "reserved") {
        for (const seatLabel of seatLabels) {
          await client.query(
            `INSERT INTO hold_seats
               (hold_id, event_id, seat_label)
             VALUES ($1, $2, $3)`,
            [hold.id, eventId, seatLabel]
          );
        }
      }

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(201).json({
        success: true,
        message: "Seats held successfully for 10 minutes",
        hold: {
          ...hold,
          seatLabels: event.booking_mode === "reserved"
            ? seatLabels
            : []
        }
      });

    } catch (error) {
      if (client && transactionStarted) {
        await client.query("ROLLBACK");
        transactionStarted = false;
      }

      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "One or more selected seats have already been reserved. Please refresh the seat map."
        });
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
           booking_mode,
           image_url,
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
  uploadSingleImage,
  async (req, res) => {
    let uploadedImage = null;

    try {
      const {
        title,
        description,
        venue,
        eventDate,
        capacity,
        bookingMode
      } = req.body;

      uploadedImage = req.file
        ? `/uploads/${req.file.filename}`
        : null;

      const selectedBookingMode = bookingMode || "general";

      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof venue !== "string" ||
        !venue.trim() ||
        !eventDate ||
        !Number.isInteger(Number(capacity)) ||
        Number(capacity) <= 0 ||
        String(capacity).trim() === "" ||
        !["general", "reserved"].includes(selectedBookingMode)
      ) {
        await deleteUploadedFile(uploadedImage);

        return res.status(400).json({
          success: false,
          message: "Please provide valid event details and booking mode"
        });
      }

      const parsedEventDate = new Date(eventDate);

      if (
        Number.isNaN(parsedEventDate.getTime()) ||
        parsedEventDate <= new Date()
      ) {
        await deleteUploadedFile(uploadedImage);

        return res.status(400).json({
          success: false,
          message: "Please provide a valid future event date"
        });
      }

      const result = await pool.query(
        `INSERT INTO events
          (
            organizer_id,
            title,
            description,
            venue,
            event_date,
            capacity,
            booking_mode,
            image_url
          )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING
           id,
           organizer_id,
           title,
           description,
           venue,
           event_date,
           capacity,
           booking_mode,
           image_url,
           created_at`,
        [
          req.session.user.id,
          title.trim(),
          typeof description === "string"
            ? description.trim()
            : null,
          venue.trim(),
          parsedEventDate,
          Number(capacity),
          selectedBookingMode,
          uploadedImage
        ]
      );

      return res.status(201).json({
        success: true,
        message: "Event created successfully",
        event: result.rows[0]
      });

    } catch (error) {
      await deleteUploadedFile(uploadedImage);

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
        `SELECT
           id,
           organizer_id,
           title,
           description,
           venue,
           event_date,
           capacity,
           booking_mode,
           image_url,
           created_at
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
  uploadSingleImage,
  async (req, res) => {
    const eventId = req.params.id;

    let client;
    let transactionStarted = false;

    let uploadedImage = req.file
      ? `/uploads/${req.file.filename}`
      : null;

    if (!/^[1-9]\d*$/.test(eventId)) {
      await deleteUploadedFile(uploadedImage);

      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    const {
      title,
      description,
      venue,
      eventDate,
      capacity,
      bookingMode
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof venue !== "string" ||
      !venue.trim() ||
      !eventDate ||
      !Number.isInteger(Number(capacity)) ||
      Number(capacity) <= 0 ||
      String(capacity).trim() === "" ||
      (
        bookingMode !== undefined &&
        !["general", "reserved"].includes(bookingMode)
      )
    ) {
      await deleteUploadedFile(uploadedImage);

      return res.status(400).json({
        success: false,
        message: "Please provide valid event details"
      });
    }

    const parsedEventDate = new Date(eventDate);

    if (
      Number.isNaN(parsedEventDate.getTime()) ||
      parsedEventDate <= new Date()
    ) {
      await deleteUploadedFile(uploadedImage);

      return res.status(400).json({
        success: false,
        message: "Please provide a valid future event date"
      });
    }

    try {
      client = await pool.connect();

      await client.query("BEGIN");
      transactionStarted = true;

      const eventResult = await client.query(
        `SELECT id, image_url, booking_mode, capacity
         FROM events
         WHERE id = $1
           AND organizer_id = $2
         FOR UPDATE`,
        [eventId, req.session.user.id]
      );

      if (eventResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        await deleteUploadedFile(uploadedImage);

        return res.status(404).json({
          success: false,
          message: "Event not found or you do not have permission to update it"
        });
      }

      const existingEvent = eventResult.rows[0];
      const oldImage = existingEvent.image_url;
      const selectedBookingMode =
        bookingMode || existingEvent.booking_mode;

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

      const reservedSeats = Number(
        reservedResult.rows[0].reserved_seats
      );

      if (Number(capacity) < reservedSeats) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        await deleteUploadedFile(uploadedImage);

        return res.status(400).json({
          success: false,
          message: `Capacity cannot be less than ${reservedSeats} already reserved seats`
        });
      }

      if (
        selectedBookingMode !== existingEvent.booking_mode ||
        (
          selectedBookingMode === "reserved" &&
          Number(capacity) !== Number(existingEvent.capacity)
        )
      ) {
        const historyResult = await client.query(
          `SELECT EXISTS (
             SELECT 1 FROM bookings WHERE event_id = $1
           ) OR EXISTS (
             SELECT 1 FROM holds WHERE event_id = $1
           ) AS has_booking_history`,
          [eventId]
        );

        if (historyResult.rows[0].has_booking_history) {
          await client.query("ROLLBACK");
          transactionStarted = false;

          await deleteUploadedFile(uploadedImage);

          return res.status(400).json({
            success: false,
            message: "Booking mode and reserved seating capacity cannot be changed after reservations have been created"
          });
        }
      }

      const result = await client.query(
        `UPDATE events
         SET title = $1,
             description = $2,
             venue = $3,
             event_date = $4,
             capacity = $5,
             booking_mode = $6,
             image_url = COALESCE($7, image_url)
         WHERE id = $8
           AND organizer_id = $9
         RETURNING
           id,
           organizer_id,
           title,
           description,
           venue,
           event_date,
           capacity,
           booking_mode,
           image_url,
           created_at`,
        [
          title.trim(),
          typeof description === "string"
            ? description.trim()
            : null,
          venue.trim(),
          parsedEventDate,
          Number(capacity),
          selectedBookingMode,
          uploadedImage,
          eventId,
          req.session.user.id
        ]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      if (uploadedImage && oldImage) {
        await deleteUploadedFile(oldImage);
      }

      return res.status(200).json({
        success: true,
        message: "Event updated successfully",
        event: result.rows[0]
      });

    } catch (error) {
      if (client && transactionStarted) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Rollback error:", rollbackError.message);
        }
      }

      await deleteUploadedFile(uploadedImage);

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
         WHERE id = $1
           AND organizer_id = $2
         RETURNING id, title, image_url`,
        [eventId, req.session.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Event not found or you do not have permission to delete it"
        });
      }

      await deleteUploadedFile(result.rows[0].image_url);

      return res.status(200).json({
        success: true,
        message: "Event deleted successfully",
        event: {
          id: result.rows[0].id,
          title: result.rows[0].title
        }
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
