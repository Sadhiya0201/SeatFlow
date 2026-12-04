
/**
 * SeatFlow - Authentication Middleware
 *
 * Checks whether a user is logged in and
 * controls access based on the user's role.
 */

// =====================================
// AUTHENTICATION MIDDLEWARE
// =====================================

export const requireAuth = (req, res, next) => {
  // Check whether a valid user session exists
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      success: false,
      message: "Please log in to access this resource"
    });
  }

  // User is authenticated
  next();
};


// =====================================
// ROLE-BASED AUTHORIZATION MIDDLEWARE
// =====================================

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {

    // Check whether the user is logged in
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        message: "Please log in first"
      });
    }

    // Get the authenticated user's role from the session
    const userRole = req.session.user.role;

    // Check whether the user's role is permitted
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource"
      });
    }

    // User has the required role
    next();
  };
};
