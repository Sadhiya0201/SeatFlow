
import pool from "../db.js";

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

export const requireAuth = async (req, res, next) => {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        message: "Please log in to access this resource"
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

    // Refresh session details from the database.
    req.session.user = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role
    };

    next();

  } catch (error) {
    console.error("Authentication middleware error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication verification failed"
    });
  }
};


// =====================================
// ROLE-BASED AUTHORIZATION
// =====================================

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        message: "Please log in first"
      });
    }

    if (!allowedRoles.includes(req.session.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource"
      });
    }

    next();
  };
};
