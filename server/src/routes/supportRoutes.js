
import express from "express";
import pool from "../db.js";

import {
  requireAuth,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// =====================================
// GET PLATFORM SUPPORT CONTACT
// =====================================

router.get(
  "/contact",
  requireAuth,
  authorizeRoles("attendee", "organizer"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT full_name, email
         FROM users
         WHERE role = 'admin'
         ORDER BY id ASC
         LIMIT 1`
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Administrator support contact is unavailable."
        });
      }

      const admin = result.rows[0];

      return res.status(200).json({
        success: true,
        supportContact: {
          name: admin.full_name,
          email: admin.email
        }
      });

    } catch (error) {
      console.error("Support contact error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to load support contact details."
      });
    }
  }
);

export default router;
